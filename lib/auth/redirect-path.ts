const DEFAULT_POST_AUTH_PATH = "/desk";
const REDIRECT_CHECK_ORIGIN = "https://deskside.invalid";

export function getSafeNextPath(
  next: string | null | undefined,
): string {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.includes("\\")
  ) {
    return DEFAULT_POST_AUTH_PATH;
  }

  try {
    const target = new URL(next, REDIRECT_CHECK_ORIGIN);
    if (
      target.origin !== REDIRECT_CHECK_ORIGIN ||
      target.pathname.startsWith("//")
    ) {
      return DEFAULT_POST_AUTH_PATH;
    }

    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return DEFAULT_POST_AUTH_PATH;
  }
}
