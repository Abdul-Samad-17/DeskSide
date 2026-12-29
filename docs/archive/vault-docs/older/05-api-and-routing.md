# 05 — API & Routing Specification

## Page routes (App Router)

| Route | Purpose | Access requirement |
|---|---|---|
| `/` | The memory-game gate (public landing) | None — public |
| `/unlock` | Main password entry screen | Reached after winning the game, using the shortcut, or the hidden bypass |
| `/desk` | The desk scene (hub) | Valid session cookie |
| `/desk/personal` | Personal drawer detail | Valid session cookie |
| `/desk/professional` | Laptop / professional detail | Valid session cookie |
| `/desk/gaming` | Game shelf detail | Valid session cookie |
| `/desk/social` | Corkboard detail | Valid session cookie |
| `/desk/vault` | Vault password entry | Valid session cookie (site-level), but NOT vault-level yet |
| `/desk/vault/unlocked` | Vault contents | Valid session cookie AND valid short-lived vault token |

## API routes

### Auth
- `POST /api/auth/login`
  - Body: `{ password: string }`
  - Verifies against `MAIN_PASSWORD_HASH` (bcrypt compare).
  - On success: sets an httpOnly, secure, signed session cookie (e.g.
    `session`), redirects to `/desk`.
  - On failure: generic error, no hint about what's wrong (don't say
    "wrong password" vs "no such user" — there's only one password, so just
    say "incorrect").
  - Rate-limit this endpoint (see `07-security-and-vault.md`) to slow down
    brute-force attempts.

- `POST /api/auth/logout`
  - Clears the session cookie.

### Vault
- `POST /api/vault/unlock`
  - Body: `{ vaultPassword: string }`
  - Requires an existing valid site session.
  - Verifies against `VAULT_PASSWORD_HASH`.
  - On success: sets a **short-lived** (e.g. 10-minute) separate vault token
    cookie, distinct from the main session cookie.
  - On failure: generic error.

- `GET /api/vault/get`
  - Requires valid site session AND valid vault token.
  - Server decrypts each `vault_items` row on the fly, returns plaintext
    values in the response body (over HTTPS) for this render only.

- `POST /api/vault/update`
  - Requires valid site session AND valid vault token.
  - Body: `{ label: string, value: string }`
  - Encrypts `value` server-side, upserts into `vault_items`.

### Drawers (all follow the same CRUD shape)
- `GET /api/personal` / `POST /api/personal` / `PUT /api/personal`
- `GET /api/professional` / `POST /api/professional` / `PUT /api/professional`
  - Also needs a file upload step: request a signed upload URL from Supabase
    Storage, upload directly from the browser to Storage, then save the
    resulting URL via `PUT /api/professional`.
- `GET /api/gaming` / `POST /api/gaming` / `PUT /api/gaming` / `DELETE /api/gaming/:id`
- `GET /api/social` / `POST /api/social` / `PUT /api/social` / `DELETE /api/social/:id`

All of these require a valid site session cookie (checked via a shared
middleware/helper — see below) but **not** the vault token, since none of
this data is vault-level sensitive.

## Shared request-handling pattern

Every API route should follow this shape (pseudocode):

```ts
export async function POST(req: Request) {
  const session = await getSession(req);       // reads + verifies cookie
  if (!session) return new Response("Unauthorized", { status: 401 });

  // for vault routes only:
  const vaultToken = await getVaultToken(req);
  if (!vaultToken) return new Response("Vault locked", { status: 403 });

  const body = await req.json();
  const parsed = mySchema.safeParse(body);      // zod validation
  if (!parsed.success) return new Response("Bad request", { status: 400 });

  // ... do the actual work using the server-side Supabase client ...

  return Response.json({ ok: true });
}
```

## Middleware

Use Next.js middleware (`middleware.ts` at the project root) to protect the
entire `/desk/**` route group in one place, rather than repeating the check
in every page:

```ts
export const config = { matcher: ["/desk/:path*"] };
```

This redirects to `/unlock` if there's no valid session cookie, before the
page even renders.

## Rate limiting

Apply basic rate limiting to `/api/auth/login` and `/api/vault/unlock`
specifically (e.g. max 5 attempts per IP per 15 minutes) using a simple
in-memory or Supabase-table-backed counter — this is your main defense
against brute-force password guessing, since the memory-game gate is
explicitly not real security (see `07-security-and-vault.md`).
