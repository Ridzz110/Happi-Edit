-- 0003: temporary diagnostics for document insert failures (drop after fix).

create or replace function public.debug_document_insert()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'auth_uid', auth.uid(),
    'auth_role', auth.role(),
    'current_user', current_user,
    'rls_enabled', (select relrowsecurity from pg_class where oid = 'public.documents'::regclass),
    'policies', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', polname,
        'cmd', polcmd,
        'roles', polroles,
        'permissive', polpermissive,
        'with_check', pg_get_expr(polwithcheck, null),
        'qual', pg_get_expr(polqual, null)
      )), '[]'::jsonb)
      from pg_policies
      where schemaname = 'public' and tablename = 'documents'
    ),
    'triggers', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', tgname,
        'enabled', tgenabled
      )), '[]'::jsonb)
      from pg_trigger
      where tgrelid = 'public.documents'::regclass and not tgisinternal
    ),
    'table_owner', (select tableowner::regrole::text from pg_class where oid = 'public.documents'::regclass)
  );
$$;

revoke all on function public.debug_document_insert() from public, anon;
grant execute on function public.debug_document_insert() to authenticated;