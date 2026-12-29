-- DeskSide phase 1 schema (reference, tested by Claude)
create table public.owners (
  id uuid primary key references auth.users(id) on delete cascade,
  kind text not null default 'person' check (kind in ('person')),
  display_name text not null default '',
  avatar_path text,
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);
create function public.can_access(o uuid) returns boolean
  language sql stable set search_path = '' as $$ select o = (select auth.uid()) $$;

create table public.records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
  type text not null check (type in ('personal','professional','gaming','social')),
  title text not null check (char_length(title) between 1 and 120),
  data jsonb not null default '{}' check (pg_column_size(data) < 16384),
  ai_access boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.records (owner_id, type);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
  path text not null unique,
  name text not null check (char_length(name) <= 200),
  mime text not null,
  size_bytes bigint not null check (size_bytes between 1 and 5242880),
  created_at timestamptz not null default now(),
  check (split_part(path,'/',1) = owner_id::text)
);
create table public.vault_keyrings (
  owner_id uuid primary key default auth.uid() references public.owners(id) on delete cascade,
  version int not null default 1,
  kdf jsonb not null,
  pw_salt text not null, pw_iv text not null, pw_wrapped_key text not null,
  rk_salt text not null, rk_iv text not null, rk_wrapped_key text not null,
  updated_at timestamptz not null default now()
);
create table public.vault_items (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.owners(id) on delete cascade,
  version int not null default 1,
  key_iv text not null, wrapped_item_key text not null,
  iv text not null, ciphertext text not null check (char_length(ciphertext) < 100000),
  file_path text check (file_path is null or split_part(file_path,'/',1) = owner_id::text),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.vault_items (owner_id);

create function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin insert into public.owners (id) values (new.id); return new; end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger t before update on public.records for each row execute function public.touch();
create trigger t before update on public.vault_keyrings for each row execute function public.touch();
create trigger t before update on public.vault_items for each row execute function public.touch();

alter table public.owners enable row level security;
alter table public.records enable row level security;
alter table public.files enable row level security;
alter table public.vault_keyrings enable row level security;
alter table public.vault_items enable row level security;

revoke all on public.owners, public.records, public.files, public.vault_keyrings, public.vault_items from anon, authenticated;
grant select on public.owners to authenticated;
grant update (display_name, avatar_path, onboarded_at) on public.owners to authenticated;
grant select, insert, update, delete on public.records, public.files, public.vault_items to authenticated;
grant select, insert, update on public.vault_keyrings to authenticated; -- delete only through wipe_vault()

create policy own_select on public.owners for select to authenticated using (public.can_access(id));
create policy own_update on public.owners for update to authenticated using (public.can_access(id)) with check (public.can_access(id));
create policy own_all on public.records for all to authenticated using (public.can_access(owner_id)) with check (public.can_access(owner_id));
create policy own_all on public.files for all to authenticated using (public.can_access(owner_id)) with check (public.can_access(owner_id));
create policy own_all on public.vault_keyrings for all to authenticated using (public.can_access(owner_id)) with check (public.can_access(owner_id));
create policy own_all on public.vault_items for all to authenticated using (public.can_access(owner_id)) with check (public.can_access(owner_id));

-- Wipe vault: only within 5 minutes of an email-code verification
create function public.wipe_vault() returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]'::jsonb)) e
    where e->>'method' = 'otp' and (e->>'timestamp')::bigint > extract(epoch from now()) - 300
  ) then raise exception 'recent email code required'; end if;
  delete from public.vault_items where owner_id = auth.uid();
  delete from public.vault_keyrings where owner_id = auth.uid();
end $$;
revoke execute on function public.wipe_vault() from public, anon;
grant execute on function public.wipe_vault() to authenticated;

-- Backfill owners for auth users that existed before this schema migration.
INSERT INTO public.owners (id)
SELECT id FROM auth.users
ON CONFLICT (id) DO NOTHING;
