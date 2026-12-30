<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## DeskSide Phase 1 rules (always apply)
The plan is `docs/PLAN.md`. Its decisions are final.

1. Do **one numbered step per turn**. Before it, re-read that step and any section it mentions. After it: run its check, add the real output to `PROGRESS.md`, and commit as `feat(S<step>): ...` using the current step number; report and stop.
2. At a **STOP** line, do nothing further until Abdul says continue.
3. Never claim a check passed without running it. If you could not run it, say so.
4. Never weaken, skip or delete a test, lint rule or type check to make something pass. No `any` or `@ts-ignore` to hide errors.
5. Never edit `docs/reference/`. Copy `schema.sql`, `storage.sql` and `crypto.ts` exactly. If one fails, stop and report the error.
6. Do not invent security code (auth, RLS, storage rules, encryption). If the plan and current official docs do not cover it, stop and ask.
7. Never push to `main`, force-push, rebase shared history, merge, or change Supabase, Vercel, Google or Brevo settings.
8. Never print or commit keys or the contents of `.env.local`.
9. Never run database commands against anything but the dev project. The dev project ref is `hnqvxzfdobpehssatqyl`, even if the CLI labels it `production`. Show destructive SQL and wait.
10. Add no dependency beyond the plan without asking.

Report format: step number, files changed, commands run with output, anything uncertain, next step.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Dependency upgrade approval

Never upgrade Next.js or any dependency based on a CLI reminder without the user's explicit approval.
