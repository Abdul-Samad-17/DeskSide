# 09 — Build Roadmap & Sequence

Build in this order. Each phase should be fully working (even if ugly) before
moving to the next — this mirrors how real teams sequence work: infrastructure
→ data → auth → UI shell → real features → the tricky/fun stuff → polish.

## Phase 0 — Repo scaffold + environment setup
- Create the Next.js (App Router, TypeScript, Tailwind) project.
- Set up the folder structure from `03-architecture-and-folder-structure.md`.
- Create Supabase project; get URL + anon key + service role key.
- Set up `.env.local`, `.env.example`, `.gitignore` exactly as specified.
- Push initial empty scaffold to a private GitHub repo.
- Connect the repo to Vercel (deploy the empty scaffold once, just to prove
  the pipeline works end-to-end before building features).

## Phase 1 — Database schema live on Supabase
- Write the SQL migrations for all tables in `04-database-design.md`.
- Enable RLS on every table (even if policies are permissive for now, given
  server-side-only access via the service role key).
- Verify you can insert/read a test row from a local script.

## Phase 2 — Auth/password gate + vault gate, end-to-end
- Build `/api/auth/login`, `/api/auth/logout`, session cookie handling.
- Build `/api/vault/unlock`, vault token cookie handling.
- Build the `middleware.ts` protection for `/desk/**`.
- Build bare-bones (unstyled) `/unlock` and `/desk/vault` pages just to prove
  the full password → cookie → protected-page flow works.
- Add rate limiting to both password endpoints.
- **Do this before any visual design work** — get the real security working
  first, since everything else sits on top of it.

## Phase 3 — Desk UI shell (static, no real data yet)
- Bring in the Stitch-generated (or hand-built) desk illustration.
- Build the desk scene layout, drawer/laptop/shelf/corkboard/safe as static
  clickable regions per `06-frontend-design-spec.md`.
- Get responsive behavior working (desktop spatial scene → mobile card list).
- No real data yet — placeholder/dummy content is fine here.

## Phase 4 — Drawers wired to real data (CRUD)
- Build the CRUD API routes (`/api/personal`, `/api/professional`,
  `/api/gaming`, `/api/social`) per `05-api-and-routing.md`.
- Wire each drawer's UI to real Supabase data.
- Build the file upload flow (CV + profile photo) via Supabase Storage
  signed URLs.
- Build the copy-to-clipboard interaction on every field.
- At the end of this phase, the app is **fully usable for non-sensitive
  data** — this is a meaningful milestone worth pausing at and actually using
  for a few days before continuing.

## Phase 5 — Memory-game gate + hidden bypass
- Build the memory-matching game with the random-swap-on-mismatch mechanic
  exactly as specified in `07-security-and-vault.md`.
- Build the hidden click-pattern bypass component.
- Wire the win condition to redirect to `/unlock`.
- Test: confirm a normal playthrough behaves as expected, confirm the bypass
  works reliably within its timing window, confirm it does NOT trigger
  accidentally during normal random clicking.

## Phase 6 — Vault (CNIC etc.) with field-level encryption
- Implement `lib/encryption.ts` (AES-256-GCM helpers).
- Build `/api/vault/get` and `/api/vault/update` with server-side
  encrypt/decrypt.
- Build the `/desk/vault/unlocked` UI.
- Test thoroughly: confirm plaintext vault values never appear in server
  logs, network responses outside the authenticated flow, or the database
  directly (spot-check the raw Postgres row and confirm it's ciphertext).

## Phase 7 — Polish, mobile responsiveness, deploy
- Full pass on animations/motion per `06-frontend-design-spec.md`.
- Full mobile responsiveness pass (test on an actual phone, not just
  browser dev tools resize).
- Accessibility pass (contrast, aria-labels, keyboard nav).
- Set all production environment variables in Vercel's dashboard.
- Final deploy, then bookmark the shortcut URL on both phone and PC.
- Back up both passwords and the encryption key somewhere durable and
  offline, per `07-security-and-vault.md`.

## After v1 ships — ideas parking lot (not scheduled yet)
- Browser extension for true cross-site autofill (the "half-filled LinkedIn
  form" problem, solved more directly than copy-paste).
- Multi-user support, if ever opened up beyond personal use.
- Additional "fun" mechanics for the desk (revisit the theme brainstorm from
  earlier in this project's planning conversation if you want more).
- Full 3D conversion of the room scene (e.g. via Spline/Three.js), replacing
  the 2D panoramic image + CSS camera-pan approach from
  `06-frontend-design-spec.md` with a true 3D walkable/orbitable scene. Keep
  hotspot logic coordinate-based (not baked into the 2D image) now so this
  migration is a rendering-layer swap later, not a full interaction rewrite.
- Wiring up the currently-reserved bed/nightstand/wall-frame areas (e.g. a
  family member's info behind a wall photo, a day/night visual variant).
