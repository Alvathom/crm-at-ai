-- CRM A.T AI · KEG Melo · instalação completa (estrutura + dados iniciais). Cole tudo no SQL Editor e toque em Run.
-- CRM A.T AI · banco de dados (Supabase)
-- Cole tudo no SQL Editor do Supabase e toque em Run. Pode rodar de novo sem problema.

create table if not exists public.members (
  uid uuid primary key references auth.users(id) on delete cascade,
  tenant text not null,
  papel text not null default 'corretor' check (papel in ('master','corretor')),
  ativo boolean not null default true,
  criado timestamptz not null default now()
);

create table if not exists public.docs (
  tenant text not null,
  col text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (tenant, col, id)
);
create index if not exists docs_tenant_col on public.docs(tenant, col);

alter table public.members enable row level security;
alter table public.docs enable row level security;

-- quem está logado e ativo neste cliente (tenant)
create or replace function public.crm_is_member(t text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from members m where m.uid = auth.uid() and m.tenant = t and m.ativo)
$$;
create or replace function public.crm_is_master(t text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from members m where m.uid = auth.uid() and m.tenant = t and m.ativo and m.papel = 'master')
$$;

-- o cliente já tem master? (tela de primeiro acesso)
create or replace function public.crm_has_master(t text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from members where tenant = t and papel = 'master')
$$;
grant execute on function public.crm_has_master(text) to anon, authenticated;

-- primeiro acesso: quem acabou de criar a conta vira master, só se o cliente ainda não tem master
create or replace function public.crm_claim_master(t text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists(select 1 from members where tenant = t and papel = 'master') then return false; end if;
  insert into members(uid, tenant, papel) values (auth.uid(), t, 'master')
    on conflict (uid) do update set tenant = excluded.tenant, papel = 'master', ativo = true;
  return true;
end $$;
grant execute on function public.crm_claim_master(text) to authenticated;

-- master cadastra corretor (a conta é criada antes pelo próprio app)
create or replace function public.crm_add_member(t text, u uuid, p text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not crm_is_master(t) then raise exception 'Somente o master cadastra corretores'; end if;
  if (select count(*) from members where tenant = t and papel = 'corretor' and ativo) >= 6 and p = 'corretor' then
    raise exception 'Limite de 6 corretores atingido'; end if;
  insert into members(uid, tenant, papel) values (u, t, coalesce(p,'corretor'))
    on conflict (uid) do update set tenant = excluded.tenant, papel = excluded.papel, ativo = true;
  return true;
end $$;
grant execute on function public.crm_add_member(text, uuid, text) to authenticated;

-- master suspende, reativa ou remove o acesso
create or replace function public.crm_set_active(t text, u uuid, a boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not crm_is_master(t) then raise exception 'Somente o master'; end if;
  update members set ativo = a where uid = u and tenant = t and papel <> 'master';
  return true;
end $$;
grant execute on function public.crm_set_active(text, uuid, boolean) to authenticated;

drop policy if exists members_read on public.members;
create policy members_read on public.members for select using (crm_is_member(tenant));

-- documentos: imóveis e perfis são públicos (vitrine do site); o resto só para a equipe
drop policy if exists docs_public_read on public.docs;
create policy docs_public_read on public.docs for select using (col in ('imoveis','perfis') or crm_is_member(tenant));
drop policy if exists docs_write on public.docs;
create policy docs_write on public.docs for insert with check (crm_is_member(tenant));
drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update using (crm_is_member(tenant)) with check (crm_is_member(tenant));
drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete using (crm_is_member(tenant));

-- permissões da API (projetos novos do Supabase não liberam sozinhos)
grant usage on schema public to anon, authenticated;
grant select on public.docs to anon, authenticated;
grant insert, update, delete on public.docs to authenticated;
grant select on public.members to authenticated;

-- atualizações em tempo real
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when others then null; end $$;

-- fotos e documentos (vídeos: use link do YouTube/Instagram)
insert into storage.buckets (id, name, public, file_size_limit)
  values ('media', 'media', true, 20971520) on conflict (id) do nothing;
drop policy if exists media_read on storage.objects;
create policy media_read on storage.objects for select using (bucket_id = 'media');
drop policy if exists media_write on storage.objects;
create policy media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and crm_is_member(split_part(name, '/', 1)));
drop policy if exists media_delete on storage.objects;
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and crm_is_member(split_part(name, '/', 1)));

-- documentos dos clientes (RG, holerite...): bucket PRIVADO, só a equipe abre
insert into storage.buckets (id, name, public, file_size_limit)
  values ('privado', 'privado', false, 20971520) on conflict (id) do nothing;
drop policy if exists priv_read on storage.objects;
create policy priv_read on storage.objects for select to authenticated
  using (bucket_id = 'privado' and crm_is_member(split_part(name, '/', 1)));
drop policy if exists priv_write on storage.objects;
create policy priv_write on storage.objects for insert to authenticated
  with check (bucket_id = 'privado' and crm_is_member(split_part(name, '/', 1)));
drop policy if exists priv_delete on storage.objects;
create policy priv_delete on storage.objects for delete to authenticated
  using (bucket_id = 'privado' and crm_is_member(split_part(name, '/', 1)));

-- KEG Melo · dados iniciais (imóveis e perfil do Pimenta). Rode depois do schema.sql.
insert into public.docs(tenant,col,id,data) values ('keg-melo','imoveis','residencial-guaruja','{"amen": ["3 dormitórios", "Aceita carro na negociação", "Piscina adulto e infantil", "Quadra poliesportiva", "Playground", "Brinquedoteca", "Salão de festas", "Salão de jogos", "Churrasqueira", "Portaria e segurança 24 horas"], "area": "", "b": "", "bairro": "Conceição", "cid": "Osasco", "cod": "KG-102", "criado": "2026-12-06T11:04:00Z", "desc": "Oportunidade imperdível! Procurando um apartamento para sua família? Apartamento com planta de 3 dormitórios, ideal para quem busca conforto, praticidade e qualidade de vida.\n\nCondomínio com lazer para toda a família:\n• Piscina adulto e infantil\n• Quadra poliesportiva\n• Playground\n• Brinquedoteca\n• Salão de festas\n• Salão de jogos\n• Churrasqueira\n• Portaria e segurança 24 horas\n\nLocalizado na Rua Pernambucana, bairro Conceição, em Osasco. Aceita carro na negociação.\n\nNão perca essa oportunidade de conquistar seu imóvel próprio! Entre em contato e agende sua visita.", "fin": "Venda", "fotos": ["videos/residencial-guaruja.jpg"], "mc": false, "preco": 330000, "q": "3", "resp": "", "sit": "Disponível", "tipo": "Apartamento", "tit": "Residencial Guarujá – 3 dormitórios", "v": "", "video": "videos/residencial-guaruja.mp4", "vis": "2026-12-06"}'::jsonb) on conflict do nothing;
insert into public.docs(tenant,col,id,data) values ('keg-melo','imoveis','solar-violetas','{"amen": ["Varanda", "Piscinas adulto e infantil", "Academia", "Quadra poliesportiva", "Salão de festas", "Churrasqueira", "Salão de jogos", "Brinquedoteca", "Playground", "Coworking", "Espaço pet", "Deck molhado e solário", "Portaria com controle de acesso"], "area": "37", "b": "1", "bairro": "Santa Maria", "cid": "Osasco", "cod": "KG-101", "criado": "2026-12-06T11:05:00Z", "desc": "Excelente oportunidade! Apartamento com 37 m², planta bem distribuída, varanda e ambientes planejados para proporcionar conforto e praticidade.\n\nCaracterísticas do imóvel:\n• 2 dormitórios\n• Sala de estar\n• Cozinha\n• Banheiro\n• Varanda\n• 1 vaga de garagem\n\nCondomínio com lazer completo:\n• Piscinas adulto e infantil\n• Academia\n• Quadra poliesportiva\n• Salão de festas\n• Churrasqueira\n• Salão de jogos\n• Brinquedoteca\n• Playground\n• Coworking\n• Espaço pet\n• Deck molhado e solário\n• Portaria com controle de acesso\n\nLocalizado no bairro Santa Maria, em Osasco. Entre em contato e agende sua visita!", "fin": "Venda", "fotos": ["videos/solar-violetas.jpg"], "mc": true, "preco": 270000, "q": "2", "resp": "", "sit": "Disponível", "tipo": "Apartamento", "tit": "Solar das Violetas – 2 dormitórios com varanda", "v": "1", "video": "videos/solar-violetas.mp4", "vis": "2026-12-06"}'::jsonb) on conflict do nothing;
insert into public.docs(tenant,col,id,data) values ('keg-melo','perfis','pimenta','{"anos": "6", "bio": "Sou o Pimenta, corretor da equipe KEG Melo. Há 6 anos trabalho com negociação de imóveis, com foco em alto padrão na região de Alphaville, Osasco e região.\nConheço de perto os condomínios e bairros onde atuo e acompanho cada cliente com atenção, da primeira visita até a assinatura do contrato.", "creci": "247853", "esp": "Alto padrão", "foto": "fotos/pimenta.jpg", "foto2": "fotos/pimenta2.jpg", "mail": "", "nome": "Pimenta", "reg": "Alphaville, Osasco e região", "tel": "(11) 93001-8066", "tit": "Corretor de Imóveis"}'::jsonb) on conflict do nothing;
