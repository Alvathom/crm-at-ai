-- CRM A.T AI · fase 2 (agentes de IA). Cole no SQL Editor e toque em Run.
create table if not exists public.ai_uso (
  uid uuid not null, dia date not null default current_date, n int not null default 0,
  primary key (uid, dia)
);
alter table public.ai_uso enable row level security;

-- conta cada pedido à IA; -1 = não é da equipe, -2 = passou do limite do dia
create or replace function public.crm_ai_tick(t text) returns int
language plpgsql security definer set search_path = public as $$
declare c int;
begin
  if not crm_is_member(t) then return -1; end if;
  insert into ai_uso(uid, dia, n) values (auth.uid(), current_date, 1)
    on conflict (uid, dia) do update set n = ai_uso.n + 1 returning n into c;
  if c > 300 then return -2; end if;
  return c;
end $$;
grant execute on function public.crm_ai_tick(text) to authenticated;
