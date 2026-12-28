-- Happy Edit: initial schema.
-- Run this before creating any auth users: the profiles trigger fires on
-- auth.users insert, and documents.owner_id / document_shares.user_id depend on it.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  title text not null default 'Untitled'
    check (char_length(title) between 1 and 200),
  content jsonb not null default '{"type": "doc", "content": []}'::jsonb,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now()
);

create index documents_owner_id_idx on public.documents (owner_id);
create index documents_updated_at_idx on public.documents (updated_at desc);

create table public.document_shares (
  document_id uuid not null
    references public.documents (id) on delete cascade,
  user_id uuid not null
    references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (document_id, user_id)
);

create index document_shares_user_id_idx on public.document_shares (user_id);

-- SECURITY DEFINER helpers keep RLS policies from reading each other's tables,
-- which is what causes infinite recursion. The definer (table owner) bypasses RLS.
create function public.is_document_owner(p_document_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.documents d
    where d.id = p_document_id
      and d.owner_id = auth.uid()
  );
$$;

create function public.can_read_document(p_document_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.documents d
    where d.id = p_document_id
      and (
        d.owner_id = auth.uid()
        or exists (
          select 1
          from public.document_shares s
          where s.document_id = d.id
            and s.user_id = auth.uid()
        )
      )
  );
$$;

create function public.share_document(p_document_id uuid, p_email text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select p.id into v_user_id
  from public.profiles p
  where lower(p.email) = lower(trim(p_email))
  limit 1;

  if v_user_id is null then
    raise exception 'No account found for that email';
  end if;

  if not exists (
    select 1
    from public.documents d
    where d.id = p_document_id
      and d.owner_id = auth.uid()
  ) then
    raise exception 'You do not own this document';
  end if;

  insert into public.document_shares (document_id, user_id)
  values (p_document_id, v_user_id)
  on conflict (document_id, user_id) do nothing;

  return v_user_id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_shares enable row level security;

-- Demo tradeoff: any signed-in user can read any profile (needed to resolve
-- emails to accounts for sharing). Recorded in ARCHITECTURE.md.
create policy "profiles readable by signed-in users"
  on public.profiles
  for select
  to authenticated
  using (true);

create policy "read accessible documents"
  on public.documents
  for select
  to authenticated
  using (public.can_read_document(id));

create policy "create own documents"
  on public.documents
  for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "update accessible documents"
  on public.documents
  for update
  to authenticated
  using (public.can_read_document(id))
  with check (public.can_read_document(id));

create policy "owners delete documents"
  on public.documents
  for delete
  to authenticated
  using (owner_id = auth.uid());

create policy "recipients and owners read shares"
  on public.document_shares
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_document_owner(document_id)
  );

create policy "owners delete shares"
  on public.document_shares
  for delete
  to authenticated
  using (public.is_document_owner(document_id));

-- No insert policy on document_shares: shares are created only by
-- share_document(), which verifies ownership.

revoke all on table public.profiles, public.documents, public.document_shares
  from anon, authenticated;

grant select on public.profiles to authenticated;

grant select, insert, delete on public.documents to authenticated;
grant update (title, content, version, updated_at) on public.documents to authenticated;

grant select, delete on public.document_shares to authenticated;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.is_document_owner(uuid) from public, anon;
revoke all on function public.can_read_document(uuid) from public, anon;
revoke all on function public.share_document(uuid, text) from public, anon;

grant execute on function public.is_document_owner(uuid) to authenticated;
grant execute on function public.can_read_document(uuid) to authenticated;
grant execute on function public.share_document(uuid, text) to authenticated;