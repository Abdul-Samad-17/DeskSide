import { expect, signIn, test } from "./helpers";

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
