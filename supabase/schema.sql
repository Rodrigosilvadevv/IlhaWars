-- Reinos de Ferro — banco de dados (cole no Supabase > SQL Editor e clique em Run)
create table if not exists public.docs (
  path text primary key,
  coll text not null,
  data jsonb not null default '{}'::jsonb,
  owner uuid not null default auth.uid(),
  updated_at timestamptz not null default now()
);
create index if not exists docs_coll_idx on public.docs (coll);
create index if not exists docs_data_gin on public.docs using gin (data);

create table if not exists public.admins (user_id uuid primary key);
-- Depois de abrir o jogo uma vez, rode: insert into public.admins values ('SEU-UUID');

alter table public.docs enable row level security;
alter table public.docs replica identity full;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

-- LEITURA
drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select to authenticated using (
  case
    when coll like 'data/users/%' then path like 'data/users/' || auth.uid()::text || '/%'
    when coll = 'dm' then data->>'from' = auth.uid()::text or data->>'to' = auth.uid()::text
    when coll = 'gifts' then data->>'from' = auth.uid()::text or data->>'to' = auth.uid()::text
    else true
  end
);

-- CRIAR
drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert to authenticated with check (
  owner = auth.uid() and (
    (coll = 'villages' and path = 'villages/' || auth.uid()::text)
    or (coll like 'data/users/%' and path like 'data/users/' || auth.uid()::text || '/%')
    or (coll in ('raids','chat','clanchat') )
    or (coll in ('dm','gifts') and data->>'from' = auth.uid()::text)
    or (coll = 'clans' and data->>'owner' = auth.uid()::text)
    or (coll = 'config' and public.is_admin())
  )
);

-- ALTERAR
drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update to authenticated using (
  (coll = 'villages' and path = 'villages/' || auth.uid()::text)
  or (coll like 'data/users/%' and path like 'data/users/' || auth.uid()::text || '/%')
  or (coll = 'clans' and data->'members' ? auth.uid()::text)
  or (coll = 'clans' and public.is_admin())
  or (coll = 'config' and public.is_admin())
) with check (true);

-- APAGAR
drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete to authenticated using (
  owner = auth.uid() or public.is_admin()
);

-- Realtime
do $$ begin
  begin alter publication supabase_realtime add table public.docs; exception when duplicate_object then null; end;
end $$;

-- Storage para banners de eventos (leitura pública, envio só de admins)
insert into storage.buckets (id, name, public) values ('banners','banners', true) on conflict (id) do nothing;
drop policy if exists banners_read on storage.objects;
create policy banners_read on storage.objects for select using (bucket_id = 'banners');
drop policy if exists banners_write on storage.objects;
create policy banners_write on storage.objects for insert to authenticated with check (bucket_id = 'banners' and public.is_admin());
