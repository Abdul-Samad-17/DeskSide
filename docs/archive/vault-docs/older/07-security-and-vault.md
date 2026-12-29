# 07 — Security & Vault Model

This is the most important document in this set to get right. Read it fully
before building any of the gate/auth/vault code.

## 1. The layered model, in order

```
1. Entry point:
   a) Bookmarked shortcut  → straight to /unlock  (Abdul's normal path)
   b) Hidden click-pattern on the game page → straight to /unlock  (backup path)
   c) Cold URL visit  → memory game at /  (decoy path for anyone else)

2. /unlock  → real password check → session cookie set → /desk

3. /desk/vault  → SECOND, stronger password check → short-lived vault
   token → /desk/vault/unlocked (CNIC etc., decrypted server-side on read)
```

## 2. Critical mental model: what is real security vs. what is a deterrent

**Be precise about this distinction, because it changes what deserves
engineering effort:**

- The memory game is **not security**. Anything running in the browser
  (the game's logic, its "win" state, even the click-pattern bypass) can in
  principle be inspected by anyone who opens dev tools and reads network
  calls. Its actual job is to make a random visitor shrug and leave,
  assuming they've found a broken/pointless game — it is a **deterrent /
  obscurity layer**, not a lock.
- The **real security** is: (a) the main password check happening
  server-side in `/api/auth/login`, (b) the vault password check happening
  server-side in `/api/vault/unlock`, (c) session cookies being httpOnly +
  secure + signed, and (d) vault data being encrypted at the database layer
  so that even direct database access doesn't reveal plaintext CNIC data.
- Because of this, it is fine — expected, even — that the memory game is
  designed to be effectively unwinnable via the random-swap mechanic. It
  only ever needs to convince a stranger there's nothing here. It must
  never be relied on to stop a determined attacker; the password + encryption
  layers underneath do that job.

## 3. The memory-game gate — exact mechanic

- 12 or 16 cards (6 or 8 pairs), desk-themed images, face down.
- Player flips 2 cards per turn.
- **Match:** both cards are removed from play.
- **Mismatch:** after a short reveal pause, both cards flip back face-down —
  and their underlying images are **reassigned at random among the still-
  hidden cards** before the next turn. (Not just swapped between each other —
  genuinely reshuffled at random across the remaining hidden cards, per
  Abdul's explicit direction, which makes the game not reliably solvable by
  memory or strategy for an outside visitor.)
- A true win state (clearing all pairs) should still be technically possible
  and should redirect to `/unlock` — this keeps the game honest and gives it
  a genuine, if very unlikely, win path, rather than an outright rigged dead
  end.
- No hints, no difficulty settings, no "give up" button — it should look like
  an ordinary (if oddly difficult) memory game to anyone who doesn't already
  know the trick.

## 4. The hidden bypass — exact spec

- A small decorative element (e.g. a stylized dot in the game's title, or a
  flourish character) sits in the page title/header area.
- Clicking it **3–5 times within a 5-second window** triggers an immediate
  redirect to `/unlock`, skipping the game.
- **No visual feedback at all** on intermediate clicks (no highlight, no
  counter, no animation) — a snooper idly clicking around should have
  nothing to notice.
- The click counter **resets** if too much time passes between clicks (e.g.
  more than ~1.5s between any two clicks in the sequence), so it can't be
  triggered accidentally by slow, incidental clicking over time.
- Implement this as a small, self-contained client component
  (`HiddenBypass.tsx`) with its own internal timer state — do not wire it to
  any global analytics/logging that might record the click pattern
  elsewhere.

## 5. Passwords

- **Main password:** stored only as a bcrypt hash in `MAIN_PASSWORD_HASH`
  (env variable). Never stored in the database. Never logged.
- **Vault password:** stored only as a bcrypt hash in `VAULT_PASSWORD_HASH`
  (env variable), separate from the main password. Should be meaningfully
  longer/different in kind from the main password (e.g. a multi-word
  passphrase vs. a shorter password) specifically so muscle memory doesn't
  cause cross-contamination between the two.
- Both checks happen server-side in their respective API routes
  (`/api/auth/login`, `/api/vault/unlock`) using `bcrypt.compare()`. The
  plaintext password is never compared client-side.
- **No password recovery flow exists, by design** (no email-based reset,
  since there's no email/account system). This means: back up both
  passwords somewhere durable and offline (e.g. a password manager, or
  written down securely) before relying on this app for real use. Losing
  the vault password with no backup means the encrypted vault contents are
  permanently unreadable (see below).

## 6. Session & vault-token handling

- **Session cookie** (`session`): httpOnly, `Secure`, `SameSite=Lax`, signed
  with `SESSION_SECRET`, reasonably long-lived (e.g. 30 days) since this is
  a personal daily-use app on trusted devices.
- **Vault token** (`vaultToken`): httpOnly, `Secure`, signed separately,
  **short-lived** (e.g. 10 minutes) — re-entering the vault password is
  expected periodically; this limits the exposure window if a device is
  left logged in and unattended.
- Neither cookie should ever be readable from client-side JavaScript
  (`httpOnly: true` enforces this).

## 7. Rate limiting & brute-force protection

- Apply attempt limits to both `/api/auth/login` and `/api/vault/unlock`
  (e.g. 5 attempts per 15 minutes per IP, using a simple counter — either
  in-memory for a single Vercel instance or, more reliably, a small Supabase
  table keyed by IP + timestamp).
- Return the same generic error message on any failure ("Incorrect
  password") — never reveal which password field was wrong or whether the
  account/session "exists," since there's only one identity in this system
  and revealing more than necessary just aids guessing.

## 8. Encryption of vault data (recap — full detail in `04-database-design.md`)

- AES-256-GCM, server-side only, key held in `VAULT_ENCRYPTION_KEY` (env
  variable, never in the database, never sent to the browser).
- A fresh random IV per row.
- Decrypted values are sent to the browser only in direct response to an
  authenticated, vault-token-verified request, and only for that render —
  never cached in localStorage/sessionStorage, never logged.
- This is the layer that actually protects the CNIC data even if, say, the
  Supabase project itself were ever compromised or misconfigured — the
  attacker would get ciphertext, not the CNIC number, without also having
  `VAULT_ENCRYPTION_KEY`.

## 9. Things to explicitly avoid

- Do not rely on the memory game's difficulty as your actual security
  boundary — it is a UX/deterrent layer only, as covered above.
- Do not store either password, or the encryption key, in the Postgres
  database itself, in a committed file, or in client-side code.
- Do not log plaintext vault values anywhere (server logs, error messages,
  analytics).
- Do not skip rate limiting on the two password endpoints just because
  "no one else knows this site exists" — treat it as a real gate regardless.
