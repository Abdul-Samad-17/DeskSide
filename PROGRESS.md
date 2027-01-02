# Phase 1 Progress

## S0.1 — Prepare

- Branch: `feat/foundation`, based on `35a5e18`.
- Changes: added `docs/PLAN.md`, copied the four reference files to `docs/reference/`, moved both `vault-docs*` trees to `docs/archive/`, deleted the five listed scripts, and appended `AGENTS_ADDITION.md` to `AGENTS.md` before removing it.
- Check: `git grep -nE "admin(123)|vault(123)"` returned no matches (exit 1).
- Reference copy verification: all four SHA-256 comparisons matched.
- Git whitespace check: `git diff --cached --check` passed.
## S0.2 — Upgrade Next.js

- Updated `next` and `eslint-config-next` to `16.5.2` (installed versions verified with `npm ls`).
- Added `experimental.turbopackPluginRuntimeStrategy: "workerThreads"` because Turbopack child processes failed to connect over loopback (`EACCES 127.0.0.1`) in this environment.
- Excluded `docs/` from TypeScript input because the copied crypto reference files require `vitest` and `hash-wasm`, which are planned for later steps.
- Check: `npm.cmd run build` passed; Turbopack compiled, TypeScript passed, and 18 static pages generated.
- Audit: `npm.cmd audit --omit=dev` returned exit 1 with 2 high findings: `nanoid <3.3.18` (GHSA-2v37-7h3g-55p8) and `source-map-js 1.0.0–1.2.1` (GHSA-68fv-2mgg-jv7q).
- Whitespace check: `git diff --check` passed.
## S0.3 — Tests and CI

- Added Vitest `5.1.2`, Playwright Test `1.66.1`, and updated the existing `@types/node` package to `22.20.8` to meet Vitest's Node 22 peer requirement. Added `typecheck`, `test`, `test:rls`, and `test:e2e` scripts plus a Vitest config that includes `tests/` and future `features/` tests.
- Added two unit tests for the memory-game deck and mismatch behavior.
- Fixed the six `react-hooks/set-state-in-effect` errors by initializing the random deck after hydration with `requestAnimationFrame` and applying fetched data only from async response callbacks; no lint rules were disabled.
- Added `.github/workflows/ci.yml` for lint, typecheck, unit tests, and build, with dummy public environment values.
- `npm ci --no-audit --fetch-retries=0 --fetch-timeout=30000`: passed; added 409 packages.
- `npm run lint`: passed with 0 errors and 2 existing unused-variable warnings (`isDesktop` in `DeskShell.tsx`, `Image` in `RoomScene.tsx`).
- `npm run typecheck`: passed.
- `npm test`: passed; 1 file, 2 tests.
- `npm run build`: the sandboxed run first hit transient `EPERM` under `.next`; rerun with file access passed, TypeScript passed, and 18 static pages generated.
- `git diff --check`: passed. Hosted GitHub Actions have not run because the branch has not been pushed.

## S1.1 — Database (STOP B passed)

- Initialized Supabase CLI files and prepared `20261229105425_drop_legacy_tables.sql` with `DROP TABLE ... RESTRICT`.
- Dev project ref is `hnqvxzfdobpehssatqyl`; the CLI labels the project `production`, but Abdul confirmed this ref is dev.
- Before the user-run drop, row counts were: `personal_info` 1; `professional_info` 0; `game_accounts` 0; `social_links` 0; `vault_items` 0.
- Abdul ran the `001` migration repair and pushed the drop migration. Abdul confirmed the old tables are gone. `npx supabase migration list --linked` then showed local and remote versions `001` and `20261229105425` matching.
- STOP B passed. The drop itself was pushed by Abdul, not by Codex.

## S1.2 — Schema migration

- Added `supabase/migrations/20261229111524_create_phase1_schema_and_backfill_owners.sql`. Its prefix is byte-for-byte identical to `docs/reference/schema.sql` (`schema_prefix_exact=True`, reference 5538 bytes); it appends an idempotent `owners` insert for existing `auth.users`.
- `npx supabase migration list --linked`: local and remote `001` and `20261229105425` matched.
- `npx supabase db push --linked --dry-run`: exit 0; CLI reported `DRY RUN: migrations will *not* be pushed` and listed only `20261229111524_create_phase1_schema_and_backfill_owners.sql`.
- No database SQL was applied by Codex. `git diff --check` passed.
- Abdul subsequently pushed the S1.2 migration and verified all five new tables have RLS enabled with no anonymous read access.

## S1.3 — Storage

- Created `supabase/migrations/20261229162226_create_private_storage_buckets_and_policies.sql` as an exact copy of `docs/reference/storage.sql`; SHA-256 comparison passed.
- Added migration `20261229163119_enforce_storage_file_count_limit.sql`: a `SECURITY DEFINER` `BEFORE INSERT` trigger on `storage.objects`, restricted to the two private buckets. It takes a transaction advisory lock keyed by bucket and first path folder, counts existing objects, and rejects inserts at 20. Function execution is revoked from `PUBLIC`, `anon`, and `authenticated`.
- Added migration `20261229164143_drop_storage_update_policy.sql` containing `DROP POLICY ds_update ON storage.objects;`; the two earlier S1.3 migration files were not edited.
- Updated `docs/PLAN.md`: files are never moved or overwritten; the app uploads to a new random name with upsert off, then deletes the old file.
- Added `tests/rls/storageLimit.test.ts`. For both buckets it seeds 19 objects, fires two simultaneous uploads, expects one success and a total of 20, then checks a further upload is rejected. It also expects cross-bucket moves and upsert overwrites to fail, verifies the original file remains, and passes the requested dummy CAPTCHA token at sign-in. The test creates and removes its own user and files, and refuses to run unless `ALLOW_DB_TESTS=dev`. `test:rls` uses a separate Vitest config so default unit runs do not contact the database.
- `npm run typecheck`: passed. `git diff --check`: passed. The RLS test was not run.
- `npx supabase db push --linked --dry-run`: exit 0; CLI reported `DRY RUN: migrations will *not* be pushed` and listed migrations `20261229162226_create_private_storage_buckets_and_policies.sql`, `20261229163119_enforce_storage_file_count_limit.sql`, and `20261229164143_drop_storage_update_policy.sql`.
- No SQL was pushed or applied by Codex. The dry-run does not validate execution of the trigger DDL; Supabase's roles guide permits triggers on `storage.objects`.
- Abdul reports S1.3 passed: all three storage migrations are applied, the three storage RLS tests pass, and the bigint type fix was committed as `914005d`.

## S1.4 — RLS isolation (STOP R1)

- Added `tests/rls/isolation.test.ts`. It creates users A and B through the admin API, signs in with the requested dummy CAPTCHA token, seeds A's owner, record, file metadata, keyring, vault item, and one object in each private bucket, then cleans up both users and their Storage objects.
- Checks B and anonymous access against all five tables and both buckets. Each denied B or anonymous attempt is followed by an admin-client check that A's rows and bucket objects still match the expected state. B's table inserts must fail with PostgreSQL permission code `42501`.
- Checks A can read and update their own rows and can upload a new random Storage name before deleting the old object. Checks B cannot update, delete, or download A's bucket objects; checks direct keyring deletion fails.
- Checks `wipe_vault` fails after password sign-in. For the positive case, obtains an OTP with admin `generateLink`, verifies it with `verifyOtp` and the dummy CAPTCHA token, asserts the access token's `amr` includes `otp`, then checks the wipe removed A's vault rows.
- `npm.cmd run typecheck`: passed. The RLS suite was not run by Codex.
- STOP R1 passed (Abdul).

## S2.1 — Supabase SSR clients and route protection

- Read the installed Next.js 16.5.2 Proxy, authentication, and async cookies guides, and the current Supabase SSR guide. Added `@supabase/ssr` 0.12.7 and `server-only` 0.0.1. Pinned `@supabase/supabase-js` 2.121.0 to satisfy the SSR package's `^2.114.0` peer requirement.
- Added cookie-backed browser and server clients using `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, plus Proxy session refresh and claim checks with `getClaims()`. No Supabase `auth.getSession()` calls are used for server authorization.
- Protected `/desk`, `/desk/vault`, and `/desk/vault/unlocked` in the root `proxy.ts` and again in each server page with `getClaims()`. Split the vault entrance into a guarded server page and its existing client UI.
- Kept the old API behavior for S2.7: its service-role client moved to `lib/supabase/legacy-server.ts`, is marked `server-only`, and the legacy route handlers still use it. Added the new public and server-only variable names to `.env.example`; legacy names remain for S2.7.
- Added S6.0 to the plan and its launch gate: race-safe per-user caps of 200 records, 200 vault items, and 100 file rows, with tests. This step is not implemented.
- `npm.cmd run lint`: passed with 0 errors and 2 existing unused-variable warnings (`isDesktop` and `Image`). `npm.cmd run typecheck`: passed. `npm.cmd test`: passed; 1 file, 2 tests. `npm.cmd run build`: passed; Next 16.5.2 compiled and generated 18 static pages. The build reports the three protected `/desk` routes as dynamic.
- `git diff --check`: passed. npm install reported 12 audit findings (8 moderate, 3 high, 1 critical); no audit remediation was part of S2.1.

## Dependency audit remediation

- Ran `npm audit fix` without `--force`; only `package-lock.json` changed. The approved lockfile includes `minimatch` 11, which satisfies `typescript-estree`'s `^11.0.1` range and is used by lint tooling.
- `npm.cmd audit` and `npm.cmd audit --omit=dev`: both reported 0 vulnerabilities.
- Committed separately as `4113e87 chore: fix dev dependency audit findings`.

## S2.2 — Sign-up and email verification

- Added `/sign-up` with a 10-character minimum password and a Cloudflare Turnstile widget loaded from Cloudflare using `next/script`; no dependency was added. Signup sends its current CAPTCHA token and resets the widget after use.
- Added `/verify` with a six-digit email code form. Resend uses `type: "signup"`, requires a fresh CAPTCHA token, resets the widget after each attempt, and enforces a 60-second cooldown. Signup and resend keep account-status responses out of their messages.
- Successful `verifyOtp` sends the browser to `/desk`. Added `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to `.env.example`.
- `npm.cmd run lint`: passed with 0 errors and 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck`: passed. `npm.cmd test`: passed; 1 file, 2 tests. `npm.cmd run build`: passed; `/sign-up` is static and `/verify` is dynamic. `npm.cmd audit` and `npm.cmd audit --omit=dev`: both reported 0 vulnerabilities.
- The current unit suite does not include auth-flow tests; no real email sign-up was run during these checks.
- Debugged a report of missing codes with dev-project auth logs: signup returned HTTP 422 because the password lacked lowercase, uppercase, and numeric characters; a later resend returned 200 but had no valid pending signup to deliver to. Added client-side validation matching the dev project's password policy so the form stays on `/sign-up` and explains the requirement.
- After that fix, lint, typecheck, unit tests, and production build passed again; lint still reports only the two existing warnings.
- S2.2 review follow-up: signup and resend now inspect Supabase's returned `error`, keep delivery failures on the current page with generic messages, and route known duplicate-account responses through the same neutral verification path. Added the shared `validateAccountPassword` helper and unit coverage; `npm.cmd run lint` passed with 2 existing warnings, `npm.cmd run typecheck` passed, and `npm.cmd test` passed (2 files, 7 tests).

## S2.3 — Sign-in and session sign-out

- Added `/sign-in` with email, password, and Turnstile. Sign-in uses the browser Supabase client; wrong email and password share one message, unconfirmed users go to `/verify`, and successful sign-in goes to `/desk`.
- Added explicit local and global sign-out actions to the desk. They call Supabase with `scope: "local"` and `scope: "global"` respectively, then return to `/sign-in`.
- Protected-route redirects in both Proxy and server page guards now go to `/sign-in`. The memory challenge's completion and bypass navigation also go to `/sign-in`.
- Added an AGENTS.md rule requiring explicit user approval before acting on a CLI dependency-upgrade reminder.
- `npm.cmd run lint`: passed with 0 errors and 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck`: passed. `npm.cmd test`: passed (2 files, 7 tests). `npm.cmd run build`: passed and includes `/sign-in`. `npm.cmd audit` and `npm.cmd audit --omit=dev`: both reported 0 vulnerabilities. `git diff --check`: passed.
- Live account sign-in and multi-session sign-out were not exercised in an automated test; use the manual steps reported with this commit.
- Hydration-warning follow-up: the reported `bis_skin_checked`, `bis_register`, and `__processed_*` attributes are not in the app source and are injected by a browser extension. Also changed `DeskShell` to use a deterministic server/initial-client viewport width before measuring the browser width after mount. `npm.cmd run lint` passed with 2 existing warnings, `npm.cmd run typecheck` passed, `npm.cmd test` passed (2 files, 7 tests), and `npm.cmd run build` passed.

## S2.4 — Email-code password reset

- Added `/reset` with request, six-digit recovery-code verification, new-password, and other-session sign-out stages. Reset requests and resends use `resetPasswordForEmail` with a fresh Turnstile token and a 60-second resend cooldown. Request responses use the same neutral message for all account statuses.
- Recovery codes use `verifyOtp` with `type: "recovery"`. New passwords use the shared account password policy and a confirmation field. `weak_password` and `same_password` have clear messages. If `updateUser` fails after code verification, the form stays on the password stage so the user can retry without another code. After a successful password update, it calls `signOut({ scope: "others" })`; a sign-out failure can be retried without submitting the password again.
- Added “Forgot password?” to `/sign-in`. Only `invalid_credentials` displays “Email or password is incorrect”; other sign-in errors use a general message.
- `npm.cmd run lint`: passed with 0 errors and 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck`: passed. `npm.cmd test`: passed (2 files, 7 tests). `npm.cmd run build`: passed; `/reset` is static. `npm.cmd audit` and `npm.cmd audit --omit=dev`: both reported 0 vulnerabilities. `git diff --check`: passed (Git noted its normal LF-to-CRLF conversion for `SignInForm.tsx`).
- Live reset email delivery, recovery-code verification, password change, and cross-session sign-out were not exercised; use the manual steps reported with this commit.
- S2.4 review fix: a returned `captcha_failed` on the initial request stays on the email step; on resend it stays on the code step. Both show the same security-check message. All other reset-request responses remain neutral. `npm.cmd run lint` passed with the same 2 existing warnings, `npm.cmd run typecheck` passed, and `git diff --check` passed.

## S2.5 — Google OAuth

- Added “Continue with Google” to `/sign-in` and `/sign-up` using the `@supabase/ssr` browser client and `signInWithOAuth`. The callback route exchanges the PKCE code using the server client and redirects to the validated same-site `next` path, defaulting to `/desk`.
- Added a generic sign-in message for cancelled or failed OAuth flows. Provider error details are not displayed. Added `getSafeNextPath` unit coverage for valid local paths, protocol-relative paths, backslashes, full URLs, and missing values.
- `npm.cmd run lint`: passed with 0 errors and 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck`: passed. `npm.cmd test`: passed (3 files, 18 tests). `npm.cmd run build`: passed; `/auth/callback` and `/sign-in` are dynamic routes. `npm.cmd audit` and `npm.cmd audit --omit=dev`: both reported 0 vulnerabilities. `git diff --check`: passed.
- The first build attempt hit a Windows `EPERM` while creating a `.next` directory; retrying with the workspace write permission passed. Google provider login/cancellation were not exercised live and require the Google provider and redirect allowlist to be configured.
- S2.5 review fix: `getSafeNextPath` now rejects normalized pathnames beginning with `//`; added the three dot-segment redirect cases. A thrown reset request now stays on the email step and shows its connection error. `npm.cmd run lint` passed with the same 2 existing warnings, `npm.cmd run typecheck` passed, `npm.cmd test` passed (3 files, 21 tests), and `git diff --check` passed.

## S2.6 — Auth privacy and accessibility review

- Reviewed `/sign-up`, `/verify`, `/sign-in`, `/reset`, `/auth/callback`, and the still-present `/unlock` gate. User-facing email and provider errors stay generic; no raw provider error text is shown. Sign-up and reset responses keep their existing neutral account-status wording.
- Added a named group to the Turnstile mount, connected the reset password policy hint to its input, and exposed busy states on auth forms. Reset stage changes now focus the next step's first control; a failed sign-out retry focuses its retry button. The legacy `/unlock` gate now announces errors and no longer moves initial focus past its heading. Existing explicit form labels and sequential tab order were checked in source.
- `npm.cmd run lint`: passed with 0 errors and 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck`: passed. `npm.cmd test`: passed (3 files, 21 tests). `npm.cmd run build`: passed; `/auth/callback` and `/sign-in` are dynamic routes. `npm.cmd audit` and `npm.cmd audit --omit=dev`: both reported 0 vulnerabilities. `git diff --check`: passed.

## S2.7 — Remove the old password system (prepared by Claude)
- Removed the shared-password login, its session, rate limiter, server-side vault encryption, legacy admin client, old data and vault API routes, hidden bypass, and the old vault screens.
- Desk forms and the vault page show a "being rebuilt" state until S3 and S4. The earlier form UI is in Git history at a348282.
- Removed bcryptjs, @types/bcryptjs, jose and dotenv.

## S2.8 — End-to-end sign-in tests (prepared by Claude)
- Seven Playwright tests in tests/e2e: signed-out redirect, sign-up with code, wrong password, unconfirmed account, local sign-out, sign-out everywhere, password reset.
- They use admin-generated codes and never send email. Run manually against dev with ALLOW_DB_TESTS=dev; not part of CI.
- Passed against a local stand-in for Supabase; run against the dev project before STOP C.

- STOP C passed (Abdul). The three follow-ups are recorded under S6 in `docs/PLAN.md`.

## S3.1 — Profile schemas (partial)

- Added Zod and schemas for personal, professional, gaming and social records using the field names from `a348282`. Added title and UTF-8 data size limits, HTTP and HTTPS URL validation, and social handle support. No sample personal data was added.
- Added schema tests for record types, extra fields, title and data limits, and URL formats. The requested database create, read, update and delete functions remain unimplemented, so S3.1 is incomplete.
- `npm.cmd run lint` passed with 0 errors and 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck` passed. `npm.cmd test` passed with 4 files and 26 tests. `npm.cmd run build` passed. Both npm audits reported 0 vulnerabilities. `git diff --check` passed.

## S3.1 — completed by Claude
- Added features/records/repository.ts (create, list, update, delete through the signed-in user's client) and actions.ts (server actions for the UI).
- Removed cv_file_url and profile_photo_url from professional records; files are handled in S3.4.
- Added repository unit tests and tests/rls/records.test.ts (two users, dev project).

## S3.2 — Profile record forms

- Rebuilt the Personal, Professional, Gaming and Social drawers with a shared form using the existing record actions. Each supports add, edit, copy and confirmed deletion. Invalid rows can be deleted without displaying their contents.
- Added loading, empty and error states with a retry for failed loads. Links are clickable only for HTTP and HTTPS. Professional records show the three links from S3.1. CV and photo uploads remain for S3.4.
- `npm.cmd run lint` passed with 0 errors and 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck` passed. `npm.cmd test` passed with 5 files and 28 tests. `npm.cmd run build` passed. Both npm audits reported 0 vulnerabilities. `git diff --check` passed.
- The live drawer interactions were not exercised against the dev project during this step.

- S3.2 passed review (Abdul).

## S3.2 follow-up — Home redirect

- `/` now redirects to `/desk`. The memory game is no longer displayed on a route. Its components, logic and tests remain for S5.5.
- `npm.cmd run lint` passed with 0 errors and 2 existing warnings. `npm.cmd run typecheck` passed. `npm.cmd test` passed (5 files, 28 tests). `npm.cmd run build` passed. Both npm audits reported 0 vulnerabilities. `git diff --check` passed.

## S3.3a — Custom fields

- Added up to 50 custom fields to all four record schemas, with labels, text or HTTP/HTTPS links, and the existing 16 KB data limit. Older records default to an empty list.
- The forms can add, edit, remove and copy custom fields. Link fields open only HTTP/HTTPS URLs. The form uses the modal's scrolling area and keeps save and cancel available at the bottom.
- Recorded the custom-field requirement for future record types and encrypted vault items in `docs/PLAN.md`. No migration was added.
- `npm.cmd run lint` passed with 0 errors and 2 existing warnings. `npm.cmd run typecheck` passed. `npm.cmd test` passed with 5 files and 30 tests. `npm.cmd run build` passed. Both npm audits reported 0 vulnerabilities. `git diff --check` passed.
- Phone scrolling and live record editing were not exercised in a browser during these checks.

## S3.3a follow-up — Individual field removal

- Added confirmed removal for individual fixed and custom field values in all four record types. Removing a field preserves the record and its other values. The record title remains required and can be edited.
- Social records can now keep an empty URL or handle after that value is removed. Save and Cancel now sit in the form's normal scrolling layout, keeping content clear of the controls.
- `npm.cmd run lint` passed with 0 errors and the 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck` and `npm.cmd run build` passed. `git diff --check` passed with Git's usual line-ending notices.
- Live field removal and phone scrolling were not exercised in a browser.

## S3.3a follow-up — Password visibility control

- Added a shared password field with a labelled show/hide button. Sign-in, sign-up and both reset password fields use it. Future vault password fields should use the same control.
- `npm.cmd run lint` passed with 0 errors and the 2 existing warnings. `npm.cmd run typecheck` and `git diff --check` passed.

## S3.3a follow-up — Touch button feedback

- Added a visible pressed state to enabled buttons across the app.
- `npm.cmd run lint` passed with 0 errors and the 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck`, `npm.cmd run build` and `git diff --check` passed.
- Touch feedback was not checked on a physical device.

- S3.3a and the phone fixes passed review and were pushed (Abdul).

## Auth form and LAN fixes (prepared by Claude)
- Auth forms use method="post" and keep submit disabled until hydrated, so fields cannot end up in a URL.
- DEV_ALLOWED_ORIGIN allows another device to load the dev server.
- /auth/callback redirects with relative paths, staying on the visitor's host.

## S3.4 — Professional CV and photo files

- Added browser uploads for PDF CVs and PNG, JPEG or WebP photos, with a 5 MB limit, generated paths and upsert off. File information is saved in `files`; a failed save attempts to remove the uploaded object.
- Added a file list, 60-second viewing links, confirmed deletion of the object and row, retry for failed row deletion, and a clear 20-file limit message. No migrations were changed.
- `npm.cmd run lint` passed with 0 errors and the 2 existing warnings (`isDesktop`, `Image`). `npm.cmd run typecheck` and `npm.cmd run build` passed. `npm.cmd test -- tests/unit/professionalFiles.test.ts` passed (1 file, 5 tests). `git diff --check` passed.
- Live upload, viewing, cleanup and deletion against the dev project were not exercised. The full test suite and dependency audits were not run.
- STOP D passed (Abdul).

## S4.2 and S4.3 — Vault setup and unlock (prepared by Claude)
- Setup creates the keys in a Web Worker, shows the recovery key once and saves the keyring only after the user re-types its last group.
- Unlock, lock button, and auto-lock after 10 idle minutes, on sign-out and on leaving the page. The key is held in memory only.
- Items (S4.4) and change, recovery and wipe (S4.6) are not built yet.

## S4.4 — Vault items (prepared by Claude)
- Items with title, notes and up to 50 text or link fields, encrypted in the browser with a fresh item key on every save.
- Values hidden until shown; copy clears the clipboard after 30 seconds where the browser allows; per-field and per-item delete with confirmation.
- Damaged items are listed so they can be deleted. File attachments are S4.5.

## S4.5 — Vault attachments (prepared by Claude)
- One PDF or image per item, up to 5 MB, encrypted in the browser before upload; name and type are inside the encrypted payload.
- A save re-encrypts the file under a new random name and removes the old one. At most 19 attachments, leaving one slot for re-saves.
- S6 note: the CSP must allow blob: images for previews.
