# 04 — Database Design (Supabase / Postgres)

## Design principles

1. Every table includes a `user_id` column from day one, even though v1 only
   ever has one user — this makes a future multi-user migration additive
   rather than a rewrite.
2. Vault-sensitive fields are stored as `bytea` (encrypted binary), never as
   plain `text`, and are only ever decrypted server-side, on demand.
3. Row Level Security (RLS) is enabled on every table even in single-user mode
   — good habit, and required groundwork if this ever becomes multi-user.
4. Timestamps (`created_at`, `updated_at`) on every table for basic auditing.

## Tables

### `personal_info`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | default `gen_random_uuid()` |
| user_id | uuid | FK-ready, not enforced yet in single-user mode |
| full_name | text | |
| emails | text[] | supports multiple emails |
| phone_numbers | text[] | supports multiple numbers |
| address | text | optional |
| created_at | timestamptz | default `now()` |
| updated_at | timestamptz | default `now()` |

### `professional_info`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| user_id | uuid | |
| cv_file_url | text | Supabase Storage public/signed URL |
| profile_photo_url | text | Supabase Storage public/signed URL |
| linkedin_url | text | |
| github_url | text | |
| portfolio_url | text | |
| other_links | jsonb | flexible `{ "label": "url" }` map for anything else |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `game_accounts`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| user_id | uuid | |
| game_name | text | e.g. "PUBG Mobile" |
| character_id | text | |
| in_game_name | text | |
| server_region | text | optional |
| notes | text | optional |
| created_at | timestamptz | |
| updated_at | timestamptz | |

One row per game — this is a list/table in the UI, not fixed fields, so
adding a new game later needs no schema change.

### `social_links`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| user_id | uuid | |
| platform | text | e.g. "Instagram", "Facebook", "Snapchat" |
| url_or_handle | text | |
| created_at | timestamptz | |
| updated_at | timestamptz | |

Also a list/table, for the same reason as `game_accounts` — new platforms
don't require schema changes.

### `vault_items` (the sensitive/encrypted table)
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| user_id | uuid | |
| label | text | e.g. "CNIC" — plain text, just a field name |
| encrypted_value | bytea | AES-256-GCM ciphertext, see `lib/encryption.ts` |
| encryption_iv | bytea | initialization vector, unique per row |
| created_at | timestamptz | |
| updated_at | timestamptz | |

Note: `label` is not sensitive (it's just "CNIC", "Passport No.", etc.) so it
stays in plaintext for easy listing in the UI ("you have 2 vault items:
CNIC, Passport"), but `encrypted_value` never touches the database or network
in plaintext form.

### `auth_sessions` (optional, if you want DB-backed sessions instead of pure
signed cookies)
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| session_token_hash | text | hashed, never store raw tokens |
| created_at | timestamptz | |
| expires_at | timestamptz | |

This is optional — signed httpOnly cookies with an expiry (see
`07-security-and-vault.md`) are sufficient for a single-user app and simpler
to maintain. Only add this table if you want the ability to remotely
invalidate a session (e.g. "log out everywhere" button).

## Row Level Security (RLS)

Even in single-user mode, enable RLS on every table and restrict all access
to server-side requests using the **service role key** (which bypasses RLS
by design) — the browser never talks to Supabase directly for any of this
data. This means:

- The `anon` key is not used for reading/writing any of these tables.
- All reads/writes go through your Next.js API routes, which use the service
  role key server-side after checking your own session cookie.
- This sidesteps needing complex RLS policies for now, while still leaving
  the door open to add real per-user RLS policies later if this becomes
  multi-user (at that point, you'd switch to the `anon` key + Supabase Auth
  + real RLS policies keyed on `auth.uid()`).

## Encryption approach for `vault_items`

Supabase's own current guidance steers away from `pgsodium`-based transparent
column encryption for new projects (pending deprecation, high operational
complexity) and notes that Supabase already encrypts all data at rest by
default. For this project:

1. Generate a 32-byte encryption key once, store it only in
   `VAULT_ENCRYPTION_KEY` (env variable, never in the database).
2. On write: encrypt the value server-side with AES-256-GCM, generating a
   fresh random IV per row; store ciphertext + IV in `vault_items`.
3. On read (only after the vault password check passes): decrypt server-side,
   send the plaintext value to the browser over HTTPS for that single
   request/render only — never cache/store it client-side beyond the current
   view.
4. If you ever need to rotate the encryption key, you'll need to decrypt all
   existing rows with the old key and re-encrypt with the new one in a single
   migration script — plan for this by keeping the old key available until
   the rotation script has run successfully.
