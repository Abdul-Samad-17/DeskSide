import { admin, DUMMY_CAPTCHA, expect, interceptAuth, newAccount, publicClient, signIn, test } from "./helpers";

const tokenReady = (page: import("@playwright/test").Page) =>
  page.waitForFunction(() => Boolean(window.turnstile)).then(() => page.waitForTimeout(500));

test("signed-out visitors are sent to sign-in", async ({ page }) => {
  for (const path of ["/desk", "/desk/vault"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/sign-in$/);
  }
});

test("sign-up with an email code reaches the desk", async ({ page, track }) => {
  const account = newAccount();
  let code = "";
  await interceptAuth(page, "signup", async () => {
    const { data, error } = await admin.auth.admin.generateLink({ type: "signup", ...account });
    if (error) throw new Error(error.message);
    track(data.user.id);
    code = data.properties.email_otp;
  });

  await page.goto("/sign-up");
  await page.getByLabel("Email address").fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await tokenReady(page);
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(page).toHaveURL(/\/verify\?/);
  await page.getByLabel("Six-digit code").fill(code);
  await page.getByRole("button", { name: "Verify and open DeskSide" }).click();
  await expect(page).toHaveURL(/\/desk$/);
});

test("a wrong password is refused with a general message", async ({ page, confirmedAccount }) => {
  await signIn(page, { ...confirmedAccount, password: "Wrong-password-123" });
  await expect(page.getByText("Email or password is incorrect")).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("an unconfirmed account is sent to verification", async ({ page, track }) => {
  const account = newAccount();
  const { data, error } = await admin.auth.admin.generateLink({ type: "signup", ...account });
  if (error) throw new Error(error.message);
  track(data.user.id);
  await signIn(page, account);
  await expect(page).toHaveURL(/\/verify\?/);
});

test("sign in, then sign out on this device", async ({ page, confirmedAccount }) => {
  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);
  await page.getByRole("button", { name: "Sign out on this device" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/desk");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("sign out everywhere ends other sessions", async ({ page, confirmedAccount }) => {
  const other = publicClient();
  const { error } = await other.auth.signInWithPassword({
    ...confirmedAccount,
    options: { captchaToken: DUMMY_CAPTCHA },
  });
  expect(error).toBeNull();

  await signIn(page, confirmedAccount);
  await expect(page).toHaveURL(/\/desk$/);
  await page.getByRole("button", { name: /everywhere/i }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  const refreshed = await other.auth.refreshSession();
  expect(refreshed.error).not.toBeNull();
});

test("password reset replaces the old password", async ({ page, confirmedAccount }) => {
  const newPassword = newAccount().password;
  let code = "";
  await interceptAuth(page, "recover", async () => {
    const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email: confirmedAccount.email });
    if (error) throw new Error(error.message);
    code = data.properties.email_otp;
  });

  await page.goto("/reset");
  await page.getByLabel("Email address").fill(confirmedAccount.email);
  await tokenReady(page);
  await page.getByRole("button", { name: "Send reset code" }).click(); await expect(page.getByRole("heading", { name: "Enter your reset code" })).toBeVisible();
  await page.getByLabel("Six-digit code").fill(code);
  await page.getByRole("button", { name: "Verify code" }).click();
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByLabel("Confirm new password").fill(newPassword);
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page).toHaveURL(/\/desk$/);

  const attempt = (password: string) =>
    publicClient().auth.signInWithPassword({
      email: confirmedAccount.email,
      password,
      options: { captchaToken: DUMMY_CAPTCHA },
    });
  expect((await attempt(confirmedAccount.password)).error?.code).toBe("invalid_credentials");
  expect((await attempt(newPassword)).error).toBeNull();
});
