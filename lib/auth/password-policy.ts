export const ACCOUNT_PASSWORD_REQUIREMENT =
  "Use at least 10 characters, including a lowercase letter, an uppercase letter, and a number.";

export interface AccountPasswordValidation {
  valid: boolean;
  message?: string;
}

export function validateAccountPassword(
  password: string,
): AccountPasswordValidation {
  const valid =
    password.length >= 10 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password);

  return valid
    ? { valid: true }
    : { valid: false, message: ACCOUNT_PASSWORD_REQUIREMENT };
}
