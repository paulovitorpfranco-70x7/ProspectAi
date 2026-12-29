-- ProspectAI — fecha o acesso anônimo aos leads
--
-- Antes: a policy "mvp_open_access" liberava leitura, alteração e exclusão a
-- qualquer pessoa com a chave pública do site.
-- Depois: só quem fez login, e só nos leads que são seus.
--
-- Pré-requisitos (nesta ordem):
--   1. Criar o seu usuário em Authentication > Users e desligar novos cadastros.
--   2. Publicar a versão do site que tem a tela de login.
-- A migration roda inteira ou não roda: qualquer erro desfaz tudo.

begin;

-- ── Dono de cada lead ──────────────────────────────────────────────────────

-- Leads antigos não têm dono. Eles passam para o único usuário do projeto; com
-- nenhum ou mais de um, a migration para, em vez de adivinhar.
do $$
declare
  v_users integer;
begin
  if exists (select 1 from public.leads where created_by is null) then
    select count(*) into v_users from auth.users;

    if v_users <> 1 then
      raise exception 'Existem leads sem dono e % usuários no projeto. Crie só o seu usuário antes de rodar.', v_users;
    end if;

    -- O gatilho de updated_at marcaria todos os leads como alterados agora
    alter table public.leads disable trigger leads_touch_updated_at;
    update public.leads set created_by = (select id from auth.users) where created_by is null;
    alter table public.leads enable trigger leads_touch_updated_at;
  end if;
end;
$$;

alter table public.leads
  alter column created_by set default auth.uid(),
  alter column created_by set not null,
  add constraint leads_created_by_fkey foreign key (created_by) references auth.users (id);

create index leads_created_by_idx on public.leads (created_by);

-- A duplicata passa a valer por dono: o erro não revela o lead de outra pessoa
drop index public.leads_phone_city_unique;
create unique index leads_phone_city_unique
  on public.leads (created_by, phone_digits, city_normalized)
  where phone_digits is not null;

-- ── Regras de acesso ───────────────────────────────────────────────────────

drop policy "mvp_open_access" on public.leads;
drop policy "mvp_open_access" on public.lead_outreach_events;

create policy "leads_owner" on public.leads
  for all to authenticated
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));

create policy "lead_outreach_events_owner" on public.lead_outreach_events
  for all to authenticated
  using (exists (
    select 1 from public.leads
    where leads.id = lead_outreach_events.lead_id
      and leads.created_by = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.leads
    where leads.id = lead_outreach_events.lead_id
      and leads.created_by = (select auth.uid())
  ));

-- ── Permissões ─────────────────────────────────────────────────────────────

revoke all on public.leads, public.lead_outreach_events from anon;

revoke execute on function public.registrar_envio_outreach(uuid, text, text, text, timestamptz) from anon;
revoke execute on function public.desfazer_ultimo_envio_outreach(uuid, uuid) from anon;

-- Se sobrar outra policy aberta nestas tabelas, criada fora das migrations, para tudo
do $$
declare
  v_extra text;
begin
  select string_agg(tablename || '.' || policyname, ', ') into v_extra
  from pg_policies
  where schemaname = 'public'
    and tablename in ('leads', 'lead_outreach_events')
    and policyname not in ('leads_owner', 'lead_outreach_events_owner');

  if v_extra is not null then
    raise exception 'Há outras policies nestas tabelas: %. Revise antes de continuar.', v_extra;
  end if;
end;
$$;

commit;
