import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { expect, signIn, test } from "./helpers";

async function download(page: Page, button: string) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: button, exact: true }).click(),
  ]);
  return readFile(await file.path(), "utf8");
}

test("profile export has no vault data; vault export needs an unlocked vault", async ({ page, confirmedAccount }) => {
  const password = "export-test vault passphrase 7";
  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);
  await page.goto("/desk/vault");
  await page.getByLabel("Vault password", { exact: true }).fill(password);
  await page.getByLabel("Confirm vault password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create vault" }).click();
  const key = (await page.locator("p.font-mono").innerText()).trim();
  await page.getByLabel("Type the last 5 characters to confirm").fill(key.split("-").at(-1)!);
  await page.getByRole("button", { name: "I saved it, finish setup" }).click();
  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByLabel("Title").fill("Export-Item-Q5");
  await page.getByRole("button", { name: "Remove field 1" }).click();
  await page.getByRole("button", { name: "Save item" }).click();

  await page.getByRole("button", { name: "Export vault" }).click();
  await expect(page.getByText("not encrypted")).toBeVisible();
  expect(await download(page, "Download unencrypted file")).toContain("Export-Item-Q5");
  await page.getByRole("button", { name: "Lock now" }).click();
  await expect(page.getByRole("button", { name: "Export vault" })).toHaveCount(0);

  await page.goto("/desk/settings");
  const profile = await download(page, "Export profile data");
  expect(JSON.parse(profile)).toHaveProperty("records");
  expect(profile).not.toContain("Export-Item-Q5");
});
