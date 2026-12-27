-- CRM A.T AI · módulo WhatsApp (rode DEPOIS do schema.sql). Pode rodar de novo sem problema.
-- Só o servidor grava mensagens. A equipe logada apenas lê; o público não vê nada.

create table if not exists public.wa_canais (
  phone_number_id text primary key,
  tenant text not null,
  nome text not null default '',
  ativo boolean not null default true
);
create table if not exists public.wa_mensagens (
  id bigint generated always as identity primary key,
  tenant text not null,
  wamid text not null unique,
  chave text not null,                         -- DDD + 8 últimos dígitos
  tel text not null,                           -- número como o WhatsApp informa
  nome text not null default '',
  dir text not null check (dir in ('in','out')),
  tipo text not null default 'text',
  texto text not null default '',
  status text not null default '',
  erro text not null default '',
  por uuid,
  em timestamptz not null default now()
);
create index if not exists wa_msg_conv on public.wa_mensagens(tenant, chave, em desc);
create table if not exists public.wa_status_pend (wamid text primary key, status text not null, erro text not null default '', em timestamptz not null default now());

alter table public.wa_canais enable row level security;
alter table public.wa_mensagens enable row level security;
alter table public.wa_status_pend enable row level security;
revoke all on public.wa_canais, public.wa_mensagens, public.wa_status_pend from anon, authenticated;
grant select on public.wa_mensagens to authenticated;
grant all on public.wa_canais, public.wa_mensagens, public.wa_status_pend to service_role;
drop policy if exists wa_msg_read on public.wa_mensagens;
create policy wa_msg_read on public.wa_mensagens for select to authenticated using (crm_is_member(tenant));

-- No Brasil o WhatsApp às vezes informa o celular sem o 9. DDD + 8 últimos dígitos resolve.
create or replace function public.wa_chave(t text) returns text language sql immutable set search_path = '' as $$
  select case when length(d) between 10 and 11 then left(d,2)||right(d,8) else d end from
  (select case when length(x) in (12,13) and left(x,2)='55' then substr(x,3) else x end d
     from (select regexp_replace(coalesce(t,''),'\D','','g') x) a) b
$$;
create or replace function public.wa_ordem(s text) returns int language sql immutable set search_path = '' as $$
  select case s when 'enviada' then 1 when 'entregue' then 2 when 'lida' then 3 when 'falhou' then 4 else 0 end
$$;

-- Recebe UMA mensagem. Mensagem + lead são gravados juntos: ou entra tudo, ou nada (e a Meta reenvia).
create or replace function public.wa_receber(p_canal text, p_msg jsonb, p_col text, p_novo jsonb, p_up jsonb, p_cod text, p_auto boolean) returns text
language plpgsql security definer set search_path = public as $$
declare v_t text; v_ch text := wa_chave(p_msg->>'tel'); v_tel2 text := wa_chave(p_novo->>'tel'); v_id text; v_d jsonb; v_imv text; v_n int; v_up jsonb := p_up;
begin
  select tenant into v_t from wa_canais where phone_number_id = p_canal and ativo;
  if v_t is null then return 'sem_canal'; end if;
  if p_col not in ('leads','captacoes') then raise exception 'coleção inválida'; end if;
  perform pg_advisory_xact_lock(hashtext(v_t||v_ch));
  insert into wa_mensagens(tenant,wamid,chave,tel,nome,dir,tipo,texto,em)
    values (v_t,p_msg->>'wamid',v_ch,p_msg->>'tel',coalesce(p_msg->>'nome',''),'in',p_msg->>'tipo',coalesce(p_msg->>'texto',''),(p_msg->>'em')::timestamptz)
    on conflict (wamid) do nothing;
  get diagnostics v_n = row_count;
  if v_n = 0 then return 'repetida'; end if;

  if p_cod <> '' then select id into v_imv from docs where tenant=v_t and col='imoveis' and upper(data->>'cod')=upper(p_cod) limit 1; end if;
  if p_col = 'captacoes' then
    insert into docs(tenant,col,id,data) values (v_t,'captacoes',replace(gen_random_uuid()::text,'-',''),p_novo);
    return 'captacao';
  end if;
  select id,data into v_id,v_d from docs where tenant=v_t and col='leads'
    and (wa_chave(data->>'tel') in (v_ch,v_tel2) or wa_chave(data->>'wa') = v_ch) order by created_at limit 1 for update;
  if v_id is null then
    insert into docs(tenant,col,id,data) values (v_t,'leads',replace(gen_random_uuid()::text,'-',''),
      p_novo || jsonb_build_object('imv',coalesce(v_imv,'')));
    return 'lead_novo';
  end if;
  if p_auto then   -- mensagem comum de quem já é lead: só marca a hora (e o pedido de parar ofertas, se houver)
    update docs set data = v_d || v_up || jsonb_build_object('wa',p_msg->>'tel'), updated_at=now() where tenant=v_t and col='leads' and id=v_id;
    return 'lead_visto';
  end if;
  if v_up->>'status' = 'visita' and coalesce(v_d->>'status','novo') not in ('novo','contato','perdido') then v_up := v_up - 'status'; end if;
  if v_imv is not null then v_up := v_up || jsonb_build_object('imv',v_imv); end if;
  if coalesce(v_d->>'bairro','') <> '' then v_up := v_up - 'bairro'; end if;
  update docs set updated_at=now(), data = v_d || (v_up - 'hist' - 'obs') || jsonb_build_object(
      'wa', p_msg->>'tel',
      'hist', coalesce(v_d->'hist','[]'::jsonb) || coalesce(v_up->'hist','[]'::jsonb),
      'obs', left(concat_ws(E'\n', nullif(v_d->>'obs',''), nullif(v_up->>'obs','')),1500))
    where tenant=v_t and col='leads' and id=v_id;
  return 'lead_atualizado';
end $$;

-- Situação da mensagem enviada. Só anda para frente: "lida" não volta para "entregue".
create or replace function public.wa_status(p_canal text, p_wamid text, p_status text, p_erro text) returns text
language plpgsql security definer set search_path = public as $$
declare v_t text; v_n int;
begin
  select tenant into v_t from wa_canais where phone_number_id=p_canal and ativo;
  if v_t is null then return 'sem_canal'; end if;
  update wa_mensagens set status=p_status, erro=coalesce(p_erro,'') where wamid=p_wamid and tenant=v_t and dir='out' and wa_ordem(p_status)>wa_ordem(status);
  get diagnostics v_n = row_count;
  if v_n = 0 and not exists(select 1 from wa_mensagens where wamid=p_wamid) then
    insert into wa_status_pend(wamid,status,erro) values (p_wamid,p_status,coalesce(p_erro,''))
      on conflict (wamid) do update set status=excluded.status, erro=excluded.erro where wa_ordem(excluded.status)>wa_ordem(wa_status_pend.status);
    delete from wa_status_pend where em < now() - interval '1 day';
    return 'aguardando';
  end if;
  return 'ok';
end $$;

-- Pode responder? Confere equipe, janela de 24h da Meta e limite diário. Roda com o login da pessoa.
create or replace function public.wa_pode_enviar(t text, p_chave text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_em timestamptz; v_tel text; v_c text;
begin
  if not crm_is_member(t) then return jsonb_build_object('erro','Sem acesso ao CRM','cod',403); end if;
  select em,tel into v_em,v_tel from wa_mensagens where tenant=t and chave=p_chave and dir='in' order by em desc limit 1;
  if v_em is null then return jsonb_build_object('erro','Este cliente ainda não mandou mensagem.','cod',409); end if;
  if v_em < now() - interval '24 hours' then return jsonb_build_object('erro','Passaram 24 horas da última mensagem do cliente. A Meta só libera resposta livre dentro desse prazo.','cod',409); end if;
  if (select count(*) from wa_mensagens where tenant=t and dir='out' and em > now() - interval '1 day') >= 500 then
    return jsonb_build_object('erro','Limite de 500 mensagens por dia atingido.','cod',429); end if;
  select phone_number_id into v_c from wa_canais where tenant=t and ativo limit 1;
  if v_c is null then return jsonb_build_object('erro','Número de WhatsApp não configurado.','cod',409); end if;
  return jsonb_build_object('canal',v_c,'tel',v_tel);
end $$;

create or replace function public.wa_enviada(p_canal text, p_wamid text, p_tel text, p_texto text, p_por uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_t text; v_s text; v_e text;
begin
  select tenant into v_t from wa_canais where phone_number_id=p_canal;
  delete from wa_status_pend where wamid=p_wamid returning status,erro into v_s,v_e;
  insert into wa_mensagens(tenant,wamid,chave,tel,dir,texto,status,erro,por)
    values (v_t,p_wamid,wa_chave(p_tel),p_tel,'out',p_texto,coalesce(v_s,'enviada'),coalesce(v_e,''),p_por) on conflict (wamid) do nothing;
  update docs set updated_at=now(), data = data || jsonb_build_object('prim',to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
    || case when data->>'status'='novo' then '{"status":"contato"}'::jsonb else '{}'::jsonb end
    where tenant=v_t and col='leads' and coalesce(data->>'prim','')='' and (wa_chave(data->>'wa')=wa_chave(p_tel) or wa_chave(data->>'tel')=wa_chave(p_tel));
end $$;

-- LGPD: o master apaga a conversa inteira quando o cliente pedir.
create or replace function public.wa_apagar(t text, p_chave text) returns int
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  if not crm_is_master(t) then raise exception 'Somente o master'; end if;
  delete from wa_mensagens where tenant=t and chave=p_chave; get diagnostics v_n = row_count; return v_n;
end $$;

revoke execute on function public.wa_receber(text,jsonb,text,jsonb,jsonb,text,boolean), public.wa_status(text,text,text,text),
  public.wa_enviada(text,text,text,text,uuid), public.wa_pode_enviar(text,text), public.wa_apagar(text,text) from public, anon, authenticated;
grant execute on function public.wa_receber(text,jsonb,text,jsonb,jsonb,text,boolean), public.wa_status(text,text,text,text), public.wa_enviada(text,text,text,text,uuid) to service_role;
grant execute on function public.wa_pode_enviar(text,text), public.wa_apagar(text,text) to authenticated;

do $$ begin alter publication supabase_realtime add table public.wa_mensagens; exception when others then null; end $$;

-- Depois de criar o número na Meta, rode trocando os valores:
-- insert into public.wa_canais(phone_number_id,tenant,nome) values ('ID_DO_NUMERO','keg-melo','Número de teste');
