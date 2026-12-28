-- 0004: simplify documents policies so INSERT ... RETURNING can see the new row.
--
-- The old SELECT policy used can_read_document(), which re-reads public.documents
-- from inside a helper. On INSERT ... RETURNING that helper may not see the new
-- row, so the returning select failed with the same 42501 as the insert.
-- The new SELECT policy checks owner_id directly and reads shares through a
-- helper that does not re-read documents.

create or replace function public.has_share(doc uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.document_shares
    where document_id = doc and user_id = auth.uid()
  );
$$;

revoke execute on function public.has_share(uuid) from public, anon;
grant execute on function public.has_share(uuid) to authenticated;

do $$
declare p record;
begin
  for p in select policyname from pg_policies
           where schemaname = 'public' and tablename = 'documents'
  loop
    execute format('drop policy %I on public.documents', p.policyname);
  end loop;
end $$;

create policy docs_select on public.documents for select to authenticated
  using (owner_id = auth.uid() or public.has_share(id));

create policy docs_insert on public.documents for insert to authenticated
  with check (owner_id = auth.uid());

create policy docs_update on public.documents for update to authenticated
  using (owner_id = auth.uid() or public.has_share(id))
  with check (owner_id = auth.uid() or public.has_share(id));

create policy docs_delete on public.documents for delete to authenticated
  using (owner_id = auth.uid());