-- Ilha Wars: libera os jogadores logados para ler e gravar a tabela do jogo.
-- As regras (RLS) continuam decidindo o que cada um pode ver e mudar. Pode rodar mais de uma vez.
revoke truncate, references, trigger on public.docs from anon, authenticated;
grant select, insert, update, delete on public.docs to authenticated;

-- a tabela de administradores fica fechada para os jogadores
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- impede trocar o tipo ou o dono de um registro para fingir ser outra coisa
drop policy if exists docs_alterar_seguro on public.docs;
create policy docs_alterar_seguro on public.docs as restrictive for update to authenticated using (true) with check (
  starts_with(path, coll || '/') and (
    (coll = 'villages' and path = 'villages/' || auth.uid()::text and owner = auth.uid())
    or (coll like 'data/users/%' and path like 'data/users/' || auth.uid()::text || '/%' and owner = auth.uid())
    or coll = 'clans'
    or (coll = 'config' and public.is_admin())
  )
);
drop policy if exists docs_criar_seguro on public.docs;
create policy docs_criar_seguro on public.docs as restrictive for insert to authenticated
  with check (starts_with(path, coll || '/'));
