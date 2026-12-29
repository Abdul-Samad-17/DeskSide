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

## S1.1 — Database (STOP B)

- Ran `supabase init`; it created `supabase/config.jsonc`, `supabase/README.md`, and `supabase/.gitignore`.
- The repository's Supabase URL matches the project named `DeskSide`; the plan identifies the current project as dev.
- `supabase link` could not complete because the CLI has no saved access token. It requires `supabase login`.
- Attempted `supabase migration list --remote=hnqvxzfdobpehssatqyl`; the CLI could not connect because this network does not support the project's IPv6 database endpoint. The connected Supabase migration listing returned no recorded migrations.
- Read-only database checks found all five legacy tables, the `update_updated_at_column()` function, and all five update triggers. RLS is enabled on each table. Row counts: `personal_info` 1; `professional_info` 0; `game_accounts` 0; `social_links` 0; `vault_items` 0. No foreign keys reference or are owned by these tables.
- Added `supabase/migrations/20261229105425_drop_legacy_tables.sql` with `DROP TABLE ... RESTRICT`. No database repair or push was run.
- `git diff --check` passed. Awaiting STOP B review and the migration-history repair decision.
