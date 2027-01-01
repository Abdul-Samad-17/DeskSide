export const CLIPBOARD_CLEAR_MS = 30_000;

let timer: number | undefined;

async function clear() {
  try {
    await navigator.clipboard.writeText("");
  } catch {
    // Browsers refuse while the tab is not focused: try once more when it is.
    window.addEventListener("focus", () => void navigator.clipboard.writeText("").catch(() => {}), { once: true });
  }
}

/** Copies a secret and empties the clipboard 30 seconds later, where the browser allows it. */
export async function copySecret(value: string) {
  await navigator.clipboard.writeText(value);
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    timer = undefined;
    void clear();
  }, CLIPBOARD_CLEAR_MS);
}

/** Call when the vault locks, so a copied secret does not outlive it. */
export function clearCopiedSecret() {
  if (timer === undefined) return;
  window.clearTimeout(timer);
  timer = undefined;
  void clear();
}
