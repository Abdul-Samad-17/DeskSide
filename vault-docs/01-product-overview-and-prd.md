# 01 — Product Overview & PRD (Product Requirements Document)

## 1. Problem statement

Abdul regularly needs to supply the same pieces of personal information across
many different platforms and contexts:

- **Job/registration applications:** name, email(s), phone number, CNIC, CV file,
  profile photo, LinkedIn URL, GitHub URL, portfolio links.
- **Gaming:** PUBG Mobile character ID, in-game name, and similar IDs for other
  games.
- **Social:** Instagram, Facebook, Snapchat, and other profile URLs.

The specific pain point: switching between mobile and PC mid-task (e.g. filling
a LinkedIn job application on mobile, needing to leave the form to fetch a URL,
and sometimes losing form progress entirely).

## 2. Goal

A single, cross-device, always-available personal data app that:

1. Stores all of the above in clearly organized categories.
2. Lets Abdul copy any single field instantly (one tap/click).
3. Is fun to open and use daily — not a boring form-filled dashboard.
4. Keeps sensitive data (CNIC, etc.) meaningfully more protected than the rest.
5. Is accessible from any device, anywhere, via a normal URL.

## 3. Users

- **v1: Single user (Abdul only).** No multi-account system, no signup flow.
- **v2 (future, optional):** Could evolve into a multi-user product where
  anyone can create their own vault. Not in scope now, but the data model
  (see `04-database-design.md`) is deliberately designed to make that migration
  straightforward later (e.g. every table already has a `user_id` column, even
  though today it only ever holds one value).

## 4. Core features (v1 scope)

### 4.1 Categories / "drawers" of data
- **Personal drawer:** full name, email(s), phone number(s), address (optional).
- **Laptop (professional):** CV file, profile photo, LinkedIn URL, GitHub URL,
  portfolio URL, other professional links.
- **Game shelf:** per-game entries — game name, character/player ID, in-game
  name, server/region (optional), notes.
- **Corkboard (social):** Instagram, Facebook, Snapchat, and other social
  profile URLs.
- **Safe (vault):** CNIC number, and any other document/number Abdul deems
  sensitive enough to separate out.

### 4.2 Quick-copy
Every field has a one-click/tap "copy" action. This is the single most
important interaction in the app — it's the whole reason the app exists.

### 4.3 Cross-device access
Standard responsive web app; works identically on mobile browser and desktop
browser, backed by one shared database — no separate "mobile app" needed.

### 4.4 The desk theme
The homepage is illustrated as a study desk scene. See
`06-frontend-design-spec.md` for full detail. This is a hard requirement, not
a "nice to have" — the whole point is that it should feel like a place, not a
form.

### 4.5 Layered access/security
See `07-security-and-vault.md` for the full spec. In summary:
- A memory-matching game acts as a decoy/front door for random visitors
  (intentionally very hard/unwinnable).
- A hidden click-pattern bypass, and a bookmarked shortcut, skip the game for
  Abdul.
- A real password is the actual gate into the site.
- A second, stronger password gates the vault (CNIC, etc.) specifically.
- Sensitive fields are encrypted at the database layer, not just
  password-gated at the UI layer.

## 5. Non-goals (explicitly out of scope for v1)

- Multi-user accounts / signup flow.
- Payments or subscriptions.
- Browser extension or native mobile app (v1 is a responsive web app only).
- Automatic form-autofill into third-party sites (e.g. auto-filling LinkedIn's
  own form fields) — v1 solves the problem via fast copy-paste, not
  cross-site automation. (This could be a v2 idea, e.g. a companion browser
  extension, but is not part of this build.)
- Team/sharing features.

## 6. Success criteria

- Abdul can open the site on any device and copy any single field to
  clipboard in under 5 seconds from a cold start (bookmark → password →
  desk → field → copy).
- CNIC and other vault contents are never visible without the second
  password, and are stored encrypted in the database.
- A random visitor who finds the URL cannot get further than the memory
  game without knowing the hidden bypass.

## 7. Fun / delight requirements (also functional requirements, not optional polish)

- The homepage must look and feel like an illustrated study desk, not a
  generic dashboard.
- The "gate" must be a real, playable memory-matching game with the
  swap-on-mismatch twist (see `07-security-and-vault.md` for exact mechanic).
- Interactions (opening a drawer, flipping a card, unlocking the safe) should
  have small, satisfying animations — this is a personal project meant to be
  enjoyable to use, not just functional.
