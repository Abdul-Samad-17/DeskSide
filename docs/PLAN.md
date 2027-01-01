# DeskSide: Phase 1 (Foundation)

**Goal:** anyone can sign up, gets a private desk and a browser-encrypted vault, and no user can reach another's data.
**Base:** `main` at `35a5e18`. **Branch:** `feat/foundation`.
**Files to copy into `docs/`:** this plan and the `reference/` folder.
**Builder:** Codex desktop app, GPT-6 Luna.

## 1. Rules for Codex
The rules are in `AGENTS.md` (from `AGENTS_ADDITION.md`). In short: one step per turn, run the check, show real output, commit, stop.

## 2. Locked decisions
| Area | Decision |
|---|---|
| Sign-in | Email + password with emailed code verification; Google |
| Password reset | Emailed 6-digit code |
| Password | Minimum 10 characters |
| Bot protection | Cloudflare Turnstile on sign-up, sign-in, reset, code requests |
| Server auth | `@supabase/ssr`, cookies, `getClaims()`; never trust `getSession()` on server |
| Data access | User's own session, so row-level security (RLS) always applies |
| Secret key | Used only for account deletion and tests; one `server-only` file |
| Profile data | `records` table: `type` + `data` (jsonb), validated by zod |
| Ownership | `owners` table (id = user id). Teams later extend `can_access()` |
| Vault | Encrypted in browser; vault password + recovery key |
| AI | `records.ai_access` exists, default false, no UI yet. Vault has no server-side AI access |
| Old data | None real. Old tables are dropped |
| Environments | Current Supabase project = dev (`hnqvxzfdobpehssatqyl`), even though the CLI labels it `production`. A new prod project at launch. No Docker needed |
| UI | Keep the current room art; redesign is Phase 2 |

## 3. Stack
Next.js 16.5.2 (checked: 0 audit findings with React 19.2.4; recheck), TypeScript, Tailwind 4, `@supabase/ssr`, `@supabase/supabase-js`, `zod`, `hash-wasm` 4.12.0 (Argon2id), `server-only`, `vitest`, `@playwright/test`, Supabase CLI.
**Remove:** `bcryptjs`, `@types/bcryptjs`, `jose`, `dotenv` (tests may use `process.loadEnvFile`).

## 4. Structure
```
app/(marketing)/ landing, privacy, terms
app/(auth)/      sign-up, sign-in, verify, reset
app/(app)/       desk, vault, settings
features/{auth,records,files,vault,account,onboarding}/  UI + logic + schema per feature
lib/supabase/{browser,server,proxy,admin}.ts
supabase/migrations/
tests/{unit,rls,e2e}/
```
Rules: UI never queries the database directly; it calls its feature's functions. A new data type = one zod schema, one form, one hotspot, one migration for the type check. The future 3D room replaces UI only.

**Env:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_SITE_URL`.

## 5. Vault specification
`reference/crypto.ts` implements the key and item design, with tests in `reference/crypto.test.ts`. Copy it; do not rewrite it.
- Random 32-byte **vault key**. It is stored only in wrapped (encrypted) form, twice.
- **Password copy:** Argon2id (64 MiB, 3 iterations, parallelism 1, 16-byte salt, NFKC password) → AES-256-GCM key.
- **Recovery copy:** recovery key is 32 random bytes, shown once as grouped Base32 with a checksum; HKDF-SHA-256 (own salt, info `deskside/recovery/v1`) → AES-256-GCM key.
- **Items:** each has its own random 32-byte item key, wrapped by the vault key. Payload `{label, fields, notes, fileName, mime}` is one encrypted JSON. Nothing sensitive in plain columns.
- Fresh 12-byte IV for every encryption. Additional data binds context: `vk:pw:{uid}:v1`, `vk:rk:{uid}:v1`, `ik:{uid}:{itemId}:v1`, `item:{uid}:{itemId}:v1`, `file:{uid}:{itemId}:v1`.
- Binary stored as base64. `kdf` column records parameters so they can be raised later.
- Keys live in memory only, as non-extractable `CryptoKey` where possible. Never storage, cookies, logs or URLs. Lock after 10 idle minutes, on sign-out and on reload.
- Vault password: minimum 12 characters; tell users not to reuse the login password.
- **Change password:** rewrap the vault key only. **Forgot:** recovery key → new password → new recovery key.
- **Both lost:** email code → `wipe_vault()`, after removing the user's vault files.
- **Sign-up of vault:** user must re-type part of the recovery key before it is saved.

**Claim we may make:** "Vault contents are encrypted in your browser; we never receive your vault password or recovery key."
**Limits to write in the threat model:** tampered or injected JavaScript could capture keys; a weak password can be guessed offline if the database leaks; profile data is not end-to-end encrypted.

## 6. Steps

### S0 Prepare
- **0.1** Branch; copy docs; move `vault-docs*` to `docs/archive/`; delete `scripts/fix-hashes.mjs`, `set-clean-env.js`, `test-bcrypt.js`, `generate-keys.mjs`, `test-db-connection.mjs`. Check: `git grep -nE "admin(123)|vault(123)"` returns nothing outside `docs/archive` (remove it there too).
- **0.2** Upgrade Next and `eslint-config-next`; `npm audit --omit=dev`. Check: build passes; report findings.
- **0.3** Add vitest, scripts `typecheck`, `test`, `test:rls`, `test:e2e`; GitHub Actions running lint, typecheck, unit, build (dummy public env values). Fix the 6 existing lint errors. Check: CI green.
- **STOP A:** Abdul completes section 7.

### S1 Database
- **1.1** `supabase init`, `link` to dev. Migration 1 drops `personal_info, professional_info, game_accounts, social_links, vault_items`. **STOP B:** show the SQL and row counts; wait.
- **1.2** Migration 2 = an exact copy of `reference/schema.sql`. Backfill `owners` for existing auth users. `db push`.
- **1.3** Migration 3 = an exact copy of `reference/storage.sql`: private buckets `user-files` and `vault-files` (5 MB; `user-files`: pdf, png, jpeg, webp; `vault-files`: application/octet-stream). Migration 4 limits each user to 20 files per bucket. Migration 5 drops `ds_update` on `storage.objects`. Files are never moved or overwritten: the app uploads to a new random name with upsert off, then deletes the old one.
- **1.4** `tests/rls`: create two users with the admin API; repeat for every table and both buckets: B cannot select, insert as A, update, delete or download A's data; anonymous gets nothing; direct keyring delete fails; `wipe_vault` fails without a fresh code. Delete test users afterwards. Refuse to run unless `ALLOW_DB_TESTS=dev`. Check: all pass.
- **STOP R1:** Claude reviews migrations and RLS tests.

### S2 Authentication
- Account passwords must be at least 10 characters and include a lowercase letter, an uppercase letter, and a number, matching the Supabase project password setting. Use one shared validation helper in sign-up (2.2), password reset (2.4), and change password (5.1).
- **2.1** Supabase clients and `proxy.ts` session refresh. Protect `(app)` routes there **and** in each server page.
- **2.2** Sign-up with Turnstile → 6-digit code page → desk. Resend with cooldown.
- **2.3** Sign-in; sign-out (this device) and sign-out everywhere.
- **2.4** Reset: request → `verifyOtp` type `recovery` → new password → sign out other sessions.
- **2.5** Google OAuth with `/auth/callback`; allow only relative `next` redirects.
- **2.6** Errors never reveal whether an email is registered. Keyboard and screen-reader labels on all forms.
- **2.7** Remove the old password gate, `lib/session.ts`, `lib/rate-limit.ts`, old auth routes and old env vars.
- **2.8** Playwright: sign-up, sign-in, reset, redirect when signed out. Get codes with admin `generateLink` (dev only); use Turnstile test keys.
- **STOP C:** Abdul tries all flows with a real email and Google; Claude reviews the auth code.

### S3 Profile data
- **3.1** zod schemas per record type (keep today's fields); create/read/update/delete functions using the user session; size and URL validation (`http`/`https` only).
- **3.2** Rebuild the four forms on `records`; keep copy buttons. Delete old API routes.
- **3.2 follow-up** Home redirects to `/desk`. Keep the memory game components and tests for the optional privacy screen in 5.5, with no route displaying the game yet.
- **3.3** Loading, empty, error and confirm-delete states. No fake placeholder data.
- **3.3a** All four record types support up to 50 custom fields with a label, value and text or link kind. Links must use HTTP or HTTPS. Keep the 16 KB record data limit. Future record types must also support custom fields.
- **3.3a follow-up** Allow removing individual fixed and custom field values without deleting the record. Keep the record title required and the save controls clear of scrolling content.
- **3.4** CV and photo: upload to `user-files`, save a `files` row, view with 60-second signed URLs; check type and size on client, bucket and table; random file names; delete removes both.
- **STOP D:** two accounts side by side; neither sees the other.

### S4 Vault
- Vault items must support custom fields as part of their encrypted payload.
- Use the shared `PasswordField` for future vault password inputs, with visibility hidden by default.
- **4.1** Copy `reference/crypto.ts` and `crypto.test.ts` to `features/vault/`. Run them unchanged. Save keyring `version` and `kdf` with the other columns.
- **STOP R2:** show the test output.
- **4.2** Setup flow with recovery key (copy, download, confirm).
- **4.3** Unlock, lock, idle lock. Run Argon2id in a Web Worker.
- **4.4** Item create/read/update/delete, masked values, copy with clipboard clear after 30 s where the browser allows.
- **4.5** Encrypted file attachments (encrypt before upload, decrypt after download).
- **4.6** Change password, recovery, wipe. Wipe: `signInWithOtp` (`shouldCreateUser:false`) → `verifyOtp` → remove storage objects → `rpc('wipe_vault')`. **Verify on dev that the token's `amr` shows `otp`**; if not, stop.
- **4.7** Test: capture network requests and database rows during an e2e run; the known secret, password and recovery key appear in none.
- **STOP E:** Claude reviews the vault code before anything else.

### S5 Account and onboarding
- **5.1** Settings: display name, avatar, change password, sign out everywhere.
- **5.2** Export profile data as JSON; vault export only while unlocked, with a plaintext warning.
- **5.3** Delete account: fresh email code (check `amr` on server) → remove storage → `auth.admin.deleteUser`. Test that no rows or files remain.
- **STOP R3:** Claude reviews account deletion and export.
- **5.4** First run: name → photo (fills the wall frame) → first record → optional vault. Skippable; set `onboarded_at`.
- **5.5** Optional per-device "privacy screen" toggle that shows the memory game before the desk. It is cosmetic; label it so. Remove the hidden bypass and `?calibrate=1` tool.

### S6 Hardening
- Follow-ups from STOP C. Redirect signed-in users away from auth pages, keep the email out of the `/verify` URL, and handle abandoned password reset sessions.
- Remove the Turnstile widget on unmount with `turnstile.remove`. Test Google sign-in on a phone after deployment.
- **6.0** Enforce race-safe per-user limits of 200 `records`, 200 `vault_items`, and 100 `files` rows. Add tests, including concurrent inserts near each limit.
- **6.1** Headers: CSP with nonce (allow Supabase, Turnstile, `'wasm-unsafe-eval'`), `frame-ancestors 'none'`, HSTS, `nosniff`, strict referrer. No third-party analytics on vault pages. Check: no CSP errors in any flow.
- **6.2** Privacy and terms pages in plain language: what is stored, where, deletion, contact. Mark as drafts for Abdul to review.
- **6.3** `docs/THREAT_MODEL.md`, `docs/ARCHITECTURE.md`, real README with setup, screenshots and AI-assistance disclosure.
- **6.4** Mobile (360 px) and keyboard pass; compress room images (now up to about 950 KB each).
- **6.5** Full run: lint, typecheck, unit, RLS, e2e, build, audit. Report real output.
- **STOP F:** Claude verifies the branch; fixes; pull request.

## 7. Abdul's setup (STOP A)
1. **Brevo:** free account, verify a sender address, create an SMTP key. Enter it in Supabase → Authentication → Emails → SMTP. Without this, mail reaches only your own team and templates stay locked.
2. **Templates:** "Confirm signup", "Magic link" and "Reset password" show `{{ .Token }}` instead of a link. OTP length 6, expiry 10 minutes.
3. **Auth settings:** email confirmation on, minimum password 10, secure email change on, Site URL and redirect `http://localhost:3000/**`.
4. **Turnstile:** create a widget; secret goes into Supabase → Attack Protection, site key into `.env.local`.
5. **Google:** OAuth client in Google Cloud Console; callback URL is shown in Supabase → Providers → Google.
6. Put the env variables from section 4 in `.env.local`.

## 8. Launch gate (before the public link accepts sign-ups)
- [ ] All tests pass; Claude's review is done.
- [ ] Race-safe per-user limits of 200 records, 200 vault items, and 100 file rows are enforced and tested.
- [ ] Separate prod Supabase project; migrations applied; SMTP, Turnstile, Google configured.
- [ ] Own domain for email and site (strongly advised).
- [ ] Privacy and terms reviewed; contact address works.
- [ ] Know the free-plan limits: inactive projects pause; storage and email are capped.
- [ ] Database backup routine decided.

## 9. Not in Phase 1
3D room, redesign, AI bot, audit log for AI access, sharing and linked profiles, teams, search, passkeys, two-factor login (good Phase 1.5).

## 10. Done means
Two strangers can sign up and use every Phase 1 feature; cross-user tests pass; no vault plaintext or secret leaves the browser; account deletion leaves nothing behind.
