# 03 — Architecture & Folder Structure

## 1. High-level architecture

```
┌─────────────────────────────┐
│         Browser              │  (phone or PC — same responsive UI)
└──────────────┬───────────────┘
               │ HTTPS
┌──────────────▼───────────────┐
│   Next.js App (Vercel)        │
│  - Pages (App Router)         │
│  - API routes (/app/api/*)    │
│  - Server-side encryption     │
│    utility for vault fields   │
└──────┬─────────────┬──────────┘
       │              │
┌──────▼──────┐ ┌─────▼──────────┐
│ Supabase DB  │ │ Supabase       │
│ (Postgres)   │ │ Storage        │
│ - drawers    │ │ - CV file      │
│ - vault      │ │ - profile photo│
│   (encrypted)│ │                │
└──────────────┘ └────────────────┘
```

All sensitive-field encryption/decryption happens **server-side only**
(inside Next.js API routes / Server Actions) — the encryption key is never
sent to or used in the browser.

## 2. Repository folder structure

```
personal-vault-app/
├── .env.local                  # local secrets, NEVER committed (see below)
├── .env.example                # template showing required var names, no values
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── README.md
│
├── app/                         # Next.js App Router
│   ├── layout.tsx               # root layout, fonts, global providers
│   ├── globals.css
│   ├── page.tsx                 # the memory-game gate (public entry point)
│   ├── unlock/
│   │   └── page.tsx             # password entry screen (after game win / shortcut / bypass)
│   ├── desk/
│   │   ├── layout.tsx           # authenticated shell (checks session cookie)
│   │   ├── page.tsx             # the desk scene itself
│   │   ├── personal/page.tsx    # personal drawer detail view
│   │   ├── professional/page.tsx# laptop / professional detail view
│   │   ├── gaming/page.tsx      # game shelf detail view
│   │   ├── social/page.tsx      # corkboard detail view
│   │   └── vault/
│   │       ├── page.tsx         # vault password entry
│   │       └── unlocked/page.tsx# vault contents (CNIC etc.), only after 2nd password
│   │
│   └── api/
│       ├── auth/
│       │   ├── login/route.ts       # verify main password, set session cookie
│       │   └── logout/route.ts
│       ├── vault/
│       │   ├── unlock/route.ts      # verify vault password, set short-lived vault token
│       │   ├── get/route.ts         # returns decrypted vault fields (server-side decrypt)
│       │   └── update/route.ts      # encrypts and stores new vault values
│       ├── personal/route.ts        # CRUD for personal drawer
│       ├── professional/route.ts    # CRUD for professional/laptop fields, file upload URLs
│       ├── gaming/route.ts          # CRUD for game entries
│       └── social/route.ts          # CRUD for social links
│
├── components/
│   ├── desk/
│   │   ├── DeskScene.tsx
│   │   ├── Drawer.tsx
│   │   ├── Laptop.tsx
│   │   ├── GameShelf.tsx
│   │   ├── Corkboard.tsx
│   │   └── Safe.tsx
│   ├── memory-game/
│   │   ├── MemoryGame.tsx
│   │   ├── Card.tsx
│   │   └── HiddenBypass.tsx        # the disguised click-pattern component
│   ├── ui/                          # small reusable primitives (Button, CopyField, Modal, etc.)
│   └── forms/                       # field input forms per drawer
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                # browser client
│   │   └── server.ts                # server-only client (service role key, never exposed)
│   ├── encryption.ts                 # AES-256-GCM encrypt/decrypt helpers, server-only
│   ├── session.ts                     # cookie/session helpers
│   ├── memoryGameLogic.ts             # card shuffle + random-swap-on-mismatch logic
│   └── validators.ts                  # input validation (zod schemas recommended)
│
├── types/
│   └── database.ts                   # generated/handwritten Supabase types
│
├── public/
│   └── images/                        # desk illustration assets, icons
│
└── supabase/
    ├── migrations/                    # SQL migration files (schema changes over time)
    └── seed.sql                       # optional local seed data for dev
```

## 3. Environment variables (`.env.local` — never committed)

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=            # server-only, NEVER expose to browser

# Auth / password gate
MAIN_PASSWORD_HASH=                    # bcrypt hash of the main site password
VAULT_PASSWORD_HASH=                   # bcrypt hash of the stronger vault password
SESSION_SECRET=                        # random secret for signing session cookies

# Encryption
VAULT_ENCRYPTION_KEY=                  # 32-byte key (base64), used for AES-256-GCM on vault fields

# App
NEXT_PUBLIC_SITE_URL=
```

`.env.example` should list the same variable **names** with empty/placeholder
values, and IS committed — this is what makes the project reproducible on a
new machine without leaking secrets.

## 4. `.gitignore` (baseline for this stack)

```
# dependencies
/node_modules

# next.js
/.next/
/out/

# production
/build

# env files — never commit real secrets
.env
.env.local
.env.*.local

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts

# misc
.DS_Store
*.log
```

## 5. Config & secrets management rules

- Real secrets live **only** in: (a) `.env.local` on your own machine, never
  committed, and (b) Vercel's Environment Variables dashboard for production.
- `SUPABASE_SERVICE_ROLE_KEY` and `VAULT_ENCRYPTION_KEY` must only ever be
  read inside server-side code (`app/api/**/route.ts`, `lib/supabase/server.ts`,
  `lib/encryption.ts`) — never in a component marked with `"use client"`, and
  never in anything prefixed `NEXT_PUBLIC_`.
- Rotate `SESSION_SECRET` if you ever suspect a session cookie leaked; this
  invalidates all existing sessions.
- Back up `VAULT_ENCRYPTION_KEY` somewhere offline (e.g. a password manager or
  written down securely) — if it's lost, the vault's encrypted contents
  become permanently unreadable, since there is no recovery flow by design.

## 6. Temp / scratch folder convention

For any one-off scripts (data migration, testing encryption, etc.), use a
top-level `scripts/` folder, and keep it out of the production build:

```
scripts/                # one-off/admin scripts, not part of the deployed app
```

Add `scripts/` to `.vercelignore` (create this file if it doesn't exist) so
these never get bundled into the deployment.
