import { admin, expect, interceptAuth, signIn, test } from "./helpers";

async function userId(email: string) {
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  return data.users.find((user) => user.email === email)?.id;
}

const VAULT_PASSWORD = "a long vault passphrase 42";

test("vault setup, lock and unlock keep secrets in the browser", async ({ page, confirmedAccount }) => {
  const sent: string[] = [];
  page.on("request", (request) => sent.push(`${request.url()} ${request.postData() ?? ""}`));

  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);
  await page.goto("/desk/vault");

  await page.getByLabel("Vault password", { exact: true }).fill(VAULT_PASSWORD);
  await page.getByLabel("Confirm vault password").fill(VAULT_PASSWORD);
  await page.getByRole("button", { name: "Create vault" }).click();
  const recoveryKey = (await page.locator("p.font-mono").innerText()).trim();

  await page.getByLabel("Type the last 5 characters to confirm").fill("wrong");
  await page.getByRole("button", { name: "I saved it, finish setup" }).click();
  await expect(page.getByText("does not match")).toBeVisible();
  await page.getByLabel("Type the last 5 characters to confirm").fill(recoveryKey.split("-").at(-1)!);
  await page.getByRole("button", { name: "I saved it, finish setup" }).click();
  await expect(page.getByText("Your vault is unlocked")).toBeVisible();

  await page.getByRole("button", { name: "Lock now" }).click();
  await page.getByLabel("Vault password", { exact: true }).fill("not the vault password");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("That vault password is not correct")).toBeVisible();

  // A reload must come back locked.
  await page.reload();
  await page.getByLabel("Vault password", { exact: true }).fill(VAULT_PASSWORD);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("Your vault is unlocked")).toBeVisible();

  const traffic = sent.join("\n");
  expect(traffic).toContain("vault_keyrings");
  for (const secret of [VAULT_PASSWORD, recoveryKey, recoveryKey.replaceAll("-", "")]) {
    expect(traffic.includes(secret)).toBe(false);
  }
});

test("vault items are stored encrypted and can be edited and deleted", async ({ page, confirmedAccount }) => {
  const SECRET = "SECRET-CNIC-77812";
  const TITLE = "Private-Title-Q7";
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.postData() ?? ""));

  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);
  await page.goto("/desk/vault");
  await page.getByLabel("Vault password", { exact: true }).fill(VAULT_PASSWORD);
  await page.getByLabel("Confirm vault password").fill(VAULT_PASSWORD);
  await page.getByRole("button", { name: "Create vault" }).click();
  const recoveryKey = (await page.locator("p.font-mono").innerText()).trim();
  await page.getByLabel("Type the last 5 characters to confirm").fill(recoveryKey.split("-").at(-1)!);
  await page.getByRole("button", { name: "I saved it, finish setup" }).click();

  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByLabel("Title").fill(TITLE);
  await page.getByLabel("Field 1 name").fill("Number");
  await page.getByLabel("Field 1 value").fill(SECRET);
  await page.getByRole("button", { name: "Add field" }).click();
  await page.getByLabel("Field 2 name").fill("Website");
  await page.getByLabel("Field 2 value").fill("https://example.com/private");
  await page.getByLabel("Field 2 type").selectOption("link");
  await page.getByRole("button", { name: "Save item" }).click();

  await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();
  await expect(page.getByText(SECRET)).toHaveCount(0); // hidden until asked for

  const rows = await admin.from("vault_items").select("*").eq("owner_id", (await userId(confirmedAccount.email))!);
  expect(rows.data).toHaveLength(1);
  const stored = JSON.stringify(rows.data) + sent.join("\n");
  for (const plain of [SECRET, TITLE, "example.com/private", VAULT_PASSWORD, recoveryKey]) {
    expect(stored.includes(plain)).toBe(false);
  }

  await page.reload();
  await page.getByLabel("Vault password", { exact: true }).fill(VAULT_PASSWORD);
  await page.getByRole("button", { name: "Unlock" }).click();
  await page.getByRole("button", { name: "Show Number" }).click();
  await expect(page.getByText(SECRET)).toBeVisible();

  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Title").fill("Renamed item");
  await page.getByRole("button", { name: "Save item" }).click();
  await expect(page.getByRole("heading", { name: "Renamed item" })).toBeVisible();

  await page.getByRole("button", { name: "Delete field Website" }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByRole("button", { name: "Delete field Website" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete field Number" })).toBeVisible();

  await page.getByRole("button", { name: "Delete item" }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByText("Nothing in your vault yet.")).toBeVisible();
});

test("attachments are stored encrypted and removed with their item", async ({ page, confirmedAccount }) => {
  const MARKER = "PLAINTEXT-MARKER-5521";
  const contents = Buffer.from(`%PDF-1.4\n${MARKER}\n`);

  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);
  await page.goto("/desk/vault");
  await page.getByLabel("Vault password", { exact: true }).fill(VAULT_PASSWORD);
  await page.getByLabel("Confirm vault password").fill(VAULT_PASSWORD);
  await page.getByRole("button", { name: "Create vault" }).click();
  const recoveryKey = (await page.locator("p.font-mono").innerText()).trim();
  await page.getByLabel("Type the last 5 characters to confirm").fill(recoveryKey.split("-").at(-1)!);
  await page.getByRole("button", { name: "I saved it, finish setup" }).click();

  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByLabel("Title").fill("Scan");
  await page.getByRole("button", { name: "Remove field 1" }).click();
  await page.getByLabel("Attachment (PDF or image").setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: contents });
  await page.getByRole("button", { name: "Save item" }).click();
  await expect(page.getByText("scan.pdf")).toBeVisible();

  const owner = (await userId(confirmedAccount.email))!;
  const stored = async () => (await admin.storage.from("vault-files").list(owner)).data ?? [];
  const objects = await stored();
  expect(objects).toHaveLength(1);
  const object = await admin.storage.from("vault-files").download(`${owner}/${objects[0].name}`);
  expect(Buffer.from(await object.data!.arrayBuffer()).includes(MARKER)).toBe(false);

  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Title").fill("Scan renamed");
  await page.getByRole("button", { name: "Save item" }).click();
  await expect(page.getByRole("heading", { name: "Scan renamed" })).toBeVisible();
  expect(await stored()).toHaveLength(1);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download" }).click(),
  ]);
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk as Buffer);
  expect(Buffer.concat(chunks).equals(contents)).toBe(true);

  await page.getByRole("button", { name: "Delete item" }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByText("Nothing in your vault yet.")).toBeVisible();
  expect(await stored()).toHaveLength(0);
});

test("password change, recovery and wipe", async ({ page, confirmedAccount }) => {
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.postData() ?? ""));
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const field = (name: string) => page.getByLabel(name, { exact: true });
  const newKey = async (submit: string) => {
    const key = (await page.locator("p.font-mono").innerText()).trim();
    await field("Type the last 5 characters to confirm").fill(key.split("-").at(-1)!);
    await button(submit).click();
    // Only shown once the save has finished and the panel has closed.
    await expect(button("Change vault password")).toBeVisible();
    return key;
  };
  const setNew = async (label: string, proof: string, password: string) => {
    await field(label).fill(proof);
    await field("New vault password").fill(password);
    await field("Repeat new password").fill(password);
    await button("Continue").click();
  };
  const second = "second vault passphrase 43";
  const third = "third vault passphrase 44";

  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);
  await page.goto("/desk/vault");
  await field("Vault password").fill(VAULT_PASSWORD);
  await field("Confirm vault password").fill(VAULT_PASSWORD);
  await button("Create vault").click();
  const firstKey = await newKey("I saved it, finish setup");
  await button("Add item").click();
  await field("Title").fill("Survivor");
  await button("Remove field 1").click();
  await button("Save item").click();

  await button("Change vault password").click();
  await setNew("Current vault password", VAULT_PASSWORD, second);
  const secondKey = await newKey("I saved it, change password");
  await button("Lock now").click();
  await field("Vault password").fill(VAULT_PASSWORD);
  await button("Unlock").click();
  await expect(page.getByText("That vault password is not correct")).toBeVisible();

  await button("Use recovery key").click();
  await setNew("Recovery key", firstKey, third); // the old key no longer works
  await expect(page.getByText("That recovery key is not correct")).toBeVisible();
  await setNew("Recovery key", secondKey, third);
  const thirdKey = await newKey("I saved it, change password");
  await expect(page.getByRole("heading", { name: "Survivor" })).toBeVisible();
  const traffic = sent.join("\n");
  for (const secret of [VAULT_PASSWORD, second, third, firstKey, secondKey, thirdKey]) {
    expect(traffic.includes(secret)).toBe(false);
  }

  let code = "";
  await interceptAuth(page, "otp", async () => {
    const { data } = await admin.auth.admin.generateLink({ type: "magiclink", email: confirmedAccount.email });
    code = data.properties!.email_otp;
  });
  await button("Lock now").click();
  await button("Lost both?").click();
  await page.waitForTimeout(500);
  await button("Email me a code").click();
  // The box appears only after the code has been generated.
  await expect(field("Email code")).toBeVisible();
  await field("Email code").fill(code);
  await field("Type WIPE to confirm").fill("WIPE");
  await button("Delete everything in my vault").click();
  await expect(button("Create vault")).toBeVisible();
  const owner = (await userId(confirmedAccount.email))!;
  for (const table of ["vault_items", "vault_keyrings"]) {
    const { data } = await admin.from(table).select("owner_id").eq("owner_id", owner);
    expect(data).toHaveLength(0);
  }
});
