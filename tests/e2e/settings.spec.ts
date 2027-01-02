import { expect, signIn, test } from "./helpers";

const NEW_PASSWORD = "Settings-Changed-91";
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("settings: name, avatar, password and sign out everywhere", async ({ page, confirmedAccount }) => {
  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);
  await page.getByRole("button", { name: "Settings", exact: true }).click();

  const name = page.getByLabel("Display name");
  await expect(name).toBeEnabled();
  await name.fill("Desk Tester");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Name saved.")).toBeVisible();

  const avatar = page.getByLabel("Avatar (PNG");
  await avatar.setInputFiles({ name: "a.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Avatar saved.")).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue("Desk Tester");
  await expect(page.getByRole("img", { name: "Your avatar" })).toBeVisible();

  await page.getByLabel("Current password", { exact: true }).fill(confirmedAccount.password);
  await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Repeat new password", { exact: true }).fill(NEW_PASSWORD);
  await page.waitForFunction(() => Boolean(window.turnstile));
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Change password", exact: true }).click();
  await expect(page.getByText("Password changed.")).toBeVisible();

  await page.getByRole("button", { name: "Sign out everywhere", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in/);
  await signIn(page, { ...confirmedAccount, password: NEW_PASSWORD });
  await expect(page).toHaveURL(/\/desk$/);
});
