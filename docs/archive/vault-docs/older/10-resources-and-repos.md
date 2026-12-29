# 10 — Resources & Repositories

All links below were verified via web search during project planning. Skim
this whole list before starting Phase 0 — some of these (spec-driven-dev
templates especially) are worth adopting wholesale rather than reinventing.

## A. Spec-driven development / project documentation templates

These give your coding agent a structured "contract" to build against,
instead of vague prompting — worth using as the actual working method for
this project, not just a reference.

- **github/spec-kit** — https://github.com/github/spec-kit
  GitHub's own open-source toolkit for spec-driven development. Works with
  GitHub Copilot, Claude Code, and Gemini CLI. Crossed 115,000 GitHub stars
  within about four months of its early-2026 launch. Core idea: specs become
  living, executable artifacts (spec.md → plan → tasks) rather than static
  docs that go stale. Strongly recommended as the format to mirror for how
  you evolve this `vault-docs/` folder as the project grows.

- **htekdev/spec-driven-dev-template** —
  https://github.com/htekdev/spec-driven-dev-template
  A lightweight template repo built around one rule: update `PRD.md` before
  any code change. Includes a ready-to-use comprehensive PRD template
  (product overview, personas, feature requirements table) — good reference
  for keeping `01-product-overview-and-prd.md` current as the project evolves.

- **BMAD-METHOD (bmad-code-org/BMAD-METHOD)** —
  https://github.com/bmad-code-org/bmad-method
  A more heavyweight, multi-agent framework (Analyst → PM → Architect →
  Scrum Master → Dev agents) for planning + building. Possibly more process
  than a solo project needs, but its planning-doc templates (PRD, Architecture
  doc, UX spec) are high quality references if you want to go deeper than
  this docs set.

## B. Antigravity Agent Skills libraries

Install a **small, hand-picked subset** from one of these — do not bulk
install thousands of skills (see the warning in
`08-mcp-and-tool-integrations.md`).

- **VoltAgent/awesome-agent-skills** —
  https://github.com/VoltAgent/awesome-agent-skills
  Official vendor-maintained skill hub (13,000+ stars) — skills published by
  the same teams that build the underlying tools. Higher quality bar than
  community aggregators.

- **rmyndharis/antigravity-skills** —
  https://github.com/rmyndharis/antigravity-skills
  300+ skills specifically ported to the Antigravity Skill format, covering
  software development, security, and operations — includes things like
  `backend-architect` and `security-auditor` persona-based skills, relevant
  to Phase 2 and Phase 6 of this project.

- **sickn33/agentic-awesome-skills** —
  https://github.com/sickn33/agentic-awesome-skills
  Large community-run catalog (1,900+ skills) with a CLI installer that
  supports targeted install by category/tag (`--category`, `--tags`) — use
  the targeted-install flags specifically, not `--all`.

## C. Design: Google Stitch

- **Stitch (the tool itself):** https://stitch.withgoogle.com
- **Stitch MCP setup docs (official):** referenced via Google's official
  Stitch MCP documentation — set this up once per Antigravity install.
- **google-labs-code/stitch-skills** —
  https://github.com/google-labs-code/stitch-skills
  Official Agent Skills library specifically for working with Stitch designs
  — includes skills to convert Stitch screens into React components with
  design-token consistency, and to sync Stitch project updates into a
  running codebase.
- **Codelab: Design-to-Code with Antigravity and Stitch MCP** —
  https://codelabs.developers.google.com/design-to-code-with-antigravity-stitch
  Step-by-step official walkthrough of the exact workflow described in
  `08-mcp-and-tool-integrations.md`.

## D. 3D: Spline (optional polish layer)

- **aydinfer/spline-mcp-server** —
  https://github.com/aydinfer/spline-mcp-server
  Actively documented; generates React/Next.js/vanilla-JS integration code
  for scenes built in Spline's own editor. Note: scene-manipulation tools
  are largely non-functional since Spline has no public REST API — treat
  this as a **code-generation helper**, not a scene-building agent.
- **lesleslie/spline-mcp** — https://github.com/lesleslie/spline-mcp
  Alternative implementation with React/Next.js/vanilla generators and asset
  management (download/cache/validate `.splinecode` files).

## E. Stack references (Next.js + Supabase + Vercel)

- **Vercel's official Supabase + Next.js App Router starter** —
  https://vercel.com/templates/next.js/supabase
  Cookie-based auth via `supabase-ssr`, TypeScript + Tailwind pre-wired. Good
  base to fork from for Phase 0, even though this project's auth is
  customized on top (see `07-security-and-vault.md`) rather than using
  Supabase's full multi-user auth system directly.
- **Next.js 2026 scalable project structure reference** — covers the
  App Router directory conventions this project's folder structure (in
  `03-architecture-and-folder-structure.md`) is based on.

## F. Encryption reference (for the vault, Phase 6)

- **Supabase Vault docs** — https://supabase.com/docs/guides/database/vault
  Official docs; also explicitly notes that `pgsodium`-based transparent
  column encryption is **not recommended for new projects** and is pending
  deprecation — this is why this project uses application-layer AES-256-GCM
  encryption instead (see `02-tech-stack.md` and `04-database-design.md` for
  the reasoning).
- **Supabase: Data Encryption (at-rest/in-transit defaults)** —
  confirms Supabase encrypts all data at rest and enforces TLS in transit by
  default, with no configuration needed — this is the baseline your
  application-layer encryption sits on top of, not a replacement for it.

## G. How to keep this resources list useful going forward

Whenever you adopt one of these tools/repos for real, add a line here noting:
**which repo, which commit/version you started from, and the date** — so if
something breaks after an upstream update, you have a record of what
"working" looked like before.
git remote set-url origin https://github.com/Abdul-Samad-17/FlyRank-Internship.git
