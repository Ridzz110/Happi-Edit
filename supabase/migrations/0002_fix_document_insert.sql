-- 0002: make document creation unambiguously owned by the session user.
--
-- The insert policy and the owner_id default are re-asserted, and a BEFORE
-- INSERT trigger forces owner_id = auth.uid() so the row can never disagree
-- with the session even if the table default is wrong or a client sends a
-- different owner.

alter table public.documents
  alter column owner_id set default auth.uid();

drop policy if exists "create own documents" on public.documents;
create policy "create own documents"
  on public.documents
  for insert
  to authenticated
  with check (owner_id = auth.uid());

create function public.set_document_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.owner_id := auth.uid();
  return new;
end;
$$;

drop trigger if exists set_document_owner on public.documents;
create trigger set_document_owner
  before insert on public.documents
  for each row execute function public.set_document_owner();