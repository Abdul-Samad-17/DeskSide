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