# 02 — Tech Stack

## Summary table

| Layer | Choice | Why |
|---|---|---|
| Frontend framework | **Next.js 15 (App Router)** | Same-repo frontend + API routes, first-class Vercel support, huge ecosystem |
| Styling | **Tailwind CSS** | Fast iteration, works cleanly with the frontend-design constraints Antigravity/agents expect |
| Language | **TypeScript** | Type safety across frontend, API routes, and database types |
| Database | **Supabase (Postgres)** | Free tier, generous limits, built-in auth, storage, and Row Level Security |
| File storage | **Supabase Storage** | For CV file + profile photo; avoid storing binary blobs in Postgres directly |
| Auth / password gate | **Custom password gate + Supabase for session/cookie handling** | Deliberately not a normal multi-user auth system (see `07-security-and-vault.md`); Supabase still used underneath for secure session cookies |
| Sensitive field encryption | **Application-layer encryption (AES-256-GCM in a server-only utility) before writing to Postgres**, keys never stored in the same place as the data | Supabase's own guidance is that `pgsodium`/Transparent Column Encryption is being phased out and is not recommended for new use; application-layer encryption with a key held only in an environment variable (not in the database) is the simpler, more maintainable pattern for a solo project |
| Hosting (frontend + API) | **Vercel** | Zero-config Next.js deploys, free tier is enough for personal use |
| Hosting (database) | **Supabase Cloud** | Free tier, same reason |
| Coding agent / IDE | **Google Antigravity** | Already set up and familiar; gives free access to Gemini and Claude Sonnet/Opus models in one place |
| Design tool | **Google Stitch** (+ Stitch MCP) | Natural-language UI generation, has an official MCP server with native Antigravity support |
| 3D / animation | **Spline** (+ a community Spline MCP server) | For any 3D flourishes on the desk scene (e.g. a subtle 3D safe or drawer interaction), optional polish layer |
| Version control | **Git + GitHub** | Standard; also required for Vercel's git-based deploys |

## Model usage strategy inside Antigravity

Antigravity's free tier bundles Gemini and Claude models together, but with
tight, sometimes inconsistent rate limits — free-tier Claude/Gemini-Pro-class
models have been reported capped around 20 requests/day on a weekly refresh,
and heavy sessions have caused multi-day lockouts for some users. Manage this
by:

- Default to **Gemini Flash** for routine work: boilerplate components,
  small copy tweaks, simple CRUD wiring, minor bug fixes.
- Reserve **Claude Sonnet/Opus** for the genuinely hard problems: the
  encryption/security layer, the memory-game logic (especially the
  swap-on-mismatch randomization), database schema design, and any tricky
  debugging.
- Keep a fallback path in mind (e.g. Cline + a free Gemini API key) in case
  Antigravity's quota runs out mid-project.

## Why Next.js + Supabase + Vercel specifically

This combination is a widely-used, well-documented stack for solo/indie
projects precisely because it minimizes infrastructure overhead — frontend
and backend live in the same repository, and there's no separate server to
manage or pay for at this scale. Official starter templates exist that wire
Supabase auth directly into a Next.js App Router project with cookie-based
sessions, which is a good base to fork from even though this project's auth
flow is customized (see `07-security-and-vault.md`).

## Explicit non-choices (and why)

- **No separate backend framework (Express/FastAPI/etc.)** — Next.js API
  routes are sufficient for this project's scope; a separate backend adds
  deployment complexity with no real benefit here.
- **No heavyweight ORM required, but Prisma is a reasonable optional addition**
  if the schema grows complex enough that raw Supabase client calls become
  unwieldy. Start with the Supabase JS client directly; introduce Prisma only
  if it starts to feel necessary.
- **No pgsodium / Supabase Vault for the CNIC field** — Supabase's own docs
  now steer new projects away from `pgsodium`-based transparent column
  encryption due to operational complexity and pending deprecation, and
  recommend that regular at-rest encryption (which Supabase already provides
  by default on every project) is enough for most compliance needs. For this
  project's threat model (protecting against casual/incidental exposure of a
  personal CNIC number, not enterprise compliance), a simple server-side
  AES-256-GCM encrypt/decrypt step around the vault fields — using a
  passphrase-derived key that only exists in an environment variable — is
  more appropriate and far easier to reason about and maintain solo.
