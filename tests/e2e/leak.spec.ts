import { admin, expect, signIn, test } from "./helpers";

// S4.7: nothing the vault protects may reach the network, the database, storage or browser storage.
const PASSWORD = "first leak-test passphrase 61";
const CHANGED = "second leak-test passphrase 62";
const RECOVERED = "third leak-test passphrase 63";
const TITLE = "Leak-Title-Z4";
const VALUE = "LEAK-VALUE-90317";
const NOTES = "Leak-Notes-K8";
const FILE_NAME = "leak-name-m2.pdf";
const MARKER = "LEAK-FILE-MARKER-4471";

test("no secret, password or recovery key leaves the browser", async ({ page, confirmedAccount }) => {
  const seen: string[] = [];
  page.on("request", (request) => {
    const body = request.postDataBuffer()?.toString("utf8") ?? "";
    seen.push(`${request.url()} ${JSON.stringify(request.headers())} ${body}`);
  });
  page.on("console", (message) => seen.push(message.text()));

  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const field = (name: string) => page.getByLabel(name, { exact: true });
  const saveKey = async (submit: string) => {
    const key = (await page.locator("p.font-mono").innerText()).trim();
    await field("Type the last 5 characters to confirm").fill(key.split("-").at(-1)!);
    await button(submit).click();
    await expect(button("Change vault password")).toBeVisible();
    return key;
  };
  const setNew = async (label: string, proof: string, password: string) => {
    await field(label).fill(proof);
    await field("New vault password").fill(password);
    await field("Repeat new password").fill(password);
    await button("Continue").click();
  };

  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);
  await page.goto("/desk/vault");
  await field("Vault password").fill(PASSWORD);
  await field("Confirm vault password").fill(PASSWORD);
  await button("Create vault").click();
  const firstKey = await saveKey("I saved it, finish setup");

  await button("Add item").click();
  await field("Title").fill(TITLE);
  await field("Field 1 name").fill("Number");
  await field("Field 1 value").fill(VALUE);
  await page.getByLabel("Notes").fill(NOTES);
  await page.getByLabel("Attachment (PDF or image").setInputFiles({
    name: FILE_NAME,
    mimeType: "application/pdf",
    buffer: Buffer.from(`%PDF-1.4\n${MARKER}\n`),
  });
  await button("Save item").click();
  await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();

  await button("Change vault password").click();
  await setNew("Current vault password", PASSWORD, CHANGED);
  const secondKey = await saveKey("I saved it, change password");
  await button("Lock now").click();
  await button("Use recovery key").click();
  await setNew("Recovery key", secondKey, RECOVERED);
  const thirdKey = await saveKey("I saved it, change password");
  await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();

  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const owner = list.users.find((user) => user.email === confirmedAccount.email)!.id;
  const stored: string[] = [];
  for (const table of ["vault_keyrings", "vault_items", "records", "files"]) {
    const { data, error } = await admin.from(table).select("*").eq("owner_id", owner);
    expect(error).toBeNull();
    if (table.startsWith("vault_")) expect(data).toHaveLength(1);
    stored.push(JSON.stringify(data));
  }
  const bucket = admin.storage.from("vault-files");
  const objects = (await bucket.list(owner)).data ?? [];
  expect(objects).toHaveLength(1);
  for (const object of objects) {
    const file = await bucket.download(`${owner}/${object.name}`);
    stored.push(object.name, Buffer.from(await file.data!.arrayBuffer()).toString("utf8"));
  }
  stored.push(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie])));

  const everything = [...seen, ...stored].join("\n");
  // Proves the capture saw the vault traffic, so an empty capture cannot pass.
  expect(seen.join("\n")).toContain("vault_keyrings");
  expect(seen.join("\n")).toContain("vault_items");

  const keys = [firstKey, secondKey, thirdKey].flatMap((key) => [key, key.replaceAll("-", "")]);
  for (const secret of [PASSWORD, CHANGED, RECOVERED, TITLE, VALUE, NOTES, FILE_NAME, MARKER, ...keys]) {
    for (const form of [secret, encodeURIComponent(secret), Buffer.from(secret).toString("base64")]) {
      expect(everything.includes(form), `leaked: ${secret.slice(0, 12)}`).toBe(false);
    }
  }
});
