-- CRM A.T AI · correção de permissões. Cole no SQL Editor e toque em Run.
-- permissões da API (projetos novos do Supabase não liberam sozinhos)
grant usage on schema public to anon, authenticated;
grant select on public.docs to anon, authenticated;
grant insert, update, delete on public.docs to authenticated;
grant select on public.members to authenticated;
