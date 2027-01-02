import { admin, expect, interceptAuth, publicClient, signIn, test, DUMMY_CAPTCHA } from "./helpers";

test("deleting an account needs a fresh code and leaves nothing behind", async ({ page, confirmedAccount }) => {
  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);

  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const id = list.users.find((user) => user.email === confirmedAccount.email)!.id;
  const objects = [
    ["user-files", `${id}/cv/seed.pdf`, "application/pdf"],
    ["user-files", `${id}/avatar/seed.png`, "image/png"],
    ["vault-files", `${id}/seed.bin`, "application/octet-stream"],
  ];
  for (const [bucket, path, contentType] of objects) {
    const { error } = await admin.storage.from(bucket).upload(path, Buffer.from("seed"), { contentType });
    expect(error).toBeNull();
  }
  const record = await admin.from("records").insert({ owner_id: id, type: "social", title: "Seed" });
  expect(record.error).toBeNull();
  const keyring = await admin.from("vault_keyrings").insert({
    owner_id: id, kdf: {}, pw_salt: "a", pw_iv: "a", pw_wrapped_key: "a", rk_salt: "a", rk_iv: "a", rk_wrapped_key: "a",
  });
  expect(keyring.error).toBeNull();

  // A password session is not enough, and a request from another site is refused.
  const origin = new URL(page.url()).origin;
  const stale = await page.request.post("/api/account/delete", { headers: { origin } });
  expect(stale.status()).toBe(403);
  const foreign = await page.request.post("/api/account/delete", { headers: { origin: "https://example.com" } });
  expect(foreign.status()).toBe(403);
  expect((await admin.auth.admin.getUserById(id)).error).toBeNull();

  let code = "";
  await interceptAuth(page, "otp", async () => {
    const { data } = await admin.auth.admin.generateLink({ type: "magiclink", email: confirmedAccount.email });
    code = data.properties!.email_otp;
  });
  await page.goto("/desk/settings");
  await page.getByRole("button", { name: "Delete my account…" }).click();
  await page.waitForFunction(() => Boolean(window.turnstile));
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByLabel("Email code")).toBeVisible();
  await page.getByLabel("Email code").fill(code);
  await page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await page.getByRole("button", { name: "Permanently delete my account" }).click();
  await expect(page).toHaveURL(/\/sign-in/);

  expect((await admin.auth.admin.getUserById(id)).data.user).toBeNull();
  for (const [table, column] of [["owners", "id"], ["records", "owner_id"], ["files", "owner_id"],
    ["vault_keyrings", "owner_id"], ["vault_items", "owner_id"]]) {
    const { data, error } = await admin.from(table).select(column).eq(column, id);
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  }
  for (const [bucket, path] of objects) {
    const folder = path.slice(0, path.lastIndexOf("/"));
    expect((await admin.storage.from(bucket).list(folder)).data).toHaveLength(0);
  }
  const again = await publicClient().auth.signInWithPassword({
    ...confirmedAccount,
    options: { captchaToken: DUMMY_CAPTCHA },
  });
  expect(again.error).not.toBeNull();
});
