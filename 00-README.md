# Personal Vault App — Project Documentation

**Codename:** The Study Desk
**Owner:** Abdul Samad
**Status:** Planning phase — pre-development

## What this is

A personal, single-owner web app for storing and quick-accessing recurring personal
data (contact info, CV/profile links, gaming IDs, social handles, and a hardened
"vault" for sensitive documents like CNIC). Solves the recurring problem of
re-typing/re-finding the same information across job applications, game
registrations, and social sign-ups — especially the pain of switching between
phone and PC mid-form.

The whole app is skinned as a **study desk** — a laptop, a personal drawer, a
game shelf, a corkboard, and a locked safe — rather than a generic dashboard.

## How to use this documentation set

Read in this order. Each file is self-contained but builds on the ones before it.
This whole folder is meant to be fed to your coding agent (Antigravity) as
project context — point it at this folder before you start building.

| # | File | Covers |
|---|------|--------|
| 01 | `01-product-overview-and-prd.md` | The product itself: goals, users (just you), features, non-goals |
| 02 | `02-tech-stack.md` | Every technology choice and why |
| 03 | `03-architecture-and-folder-structure.md` | Repo layout, configs, env vars, .gitignore |
| 04 | `04-database-design.md` | Tables, schema, relationships, encryption approach |
| 05 | `05-api-and-routing.md` | Every route, every API endpoint, page structure |
| 06 | `06-frontend-design-spec.md` | Desk theme, drawers, fonts, sizing, colors, the memory-game gate |
| 07 | `07-security-and-vault.md` | The full layered security model, spelled out precisely |
| 08 | `08-mcp-and-tool-integrations.md` | Stitch (design), Spline (3D), skills, other MCP tools |
| 09 | `09-build-roadmap-sequence.md` | The actual order to build things in, phase by phase |
| 10 | `10-resources-and-repos.md` | Every GitHub repo / tool referenced, with links and purpose |

## Quick facts to keep in view while building

- **Deployment target:** Vercel (frontend/API) + Supabase (database/storage/auth)
- **Builder tool:** Google Antigravity, using Claude Sonnet/Opus for hard problems
  and Gemini Flash for routine work (see `02-tech-stack.md`)
- **Single-user for now**, designed so it *can* scale to multi-user later without
  a rewrite (see `04-database-design.md`)
- **No conventional login** — a game-gated + password-gated flow instead (see
  `07-security-and-vault.md`) — but this is a UX layer on top of real encryption
  and auth, not a replacement for it

## Status log

Keep this updated as you go — add a line each time a phase in
`09-build-roadmap-sequence.md` is completed.

- [x] Phase 0 — Repo scaffold + environment setup
- [x] Phase 1 — Database schema live on Supabase
- [x] Phase 2 — Auth/password gate + vault gate working end-to-end
- [x] Phase 3 — Desk UI shell (static, no real data yet)
- [x] Phase 4 — Drawers wired to real data (CRUD)
- [ ] Phase 5 — Memory-game gate + hidden bypass
- [ ] Phase 6 — Vault (CNIC etc.) with field-level encryption
- [ ] Phase 7 — Polish, mobile responsiveness, deploy to Vercel
