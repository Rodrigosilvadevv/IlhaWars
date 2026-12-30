-- Ilha Wars: excluir conta e denúncias. Cole no Supabase > SQL Editor do projeto do jogo e clique em Run.
-- Pode rodar mais de uma vez sem problema.

-- 1) Excluir a própria conta (exigido pela Apple e pelo Google)
create or replace function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid();
begin
  if eu is null then raise exception 'sem login'; end if;
  -- sai dos clãs; os clãs que eram seus passam para outro membro ou somem se ficarem vazios
  update public.docs set data = jsonb_set(data, '{members}', (data->'members') - eu::text)
   where coll = 'clans' and data->'members' ? eu::text;
  update public.docs set owner = (data->'members'->>0)::uuid, data = jsonb_set(data, '{owner}', data->'members'->0)
   where coll = 'clans' and data->>'owner' = eu::text and jsonb_array_length(data->'members') > 0
     and exists (select 1 from auth.users u where u.id::text = data->'members'->>0);
  delete from public.docs where (owner = eu and coll <> 'denuncias')
     or (coll in ('dm','gifts') and (data->>'from' = eu::text or data->>'to' = eu::text));
  delete from auth.users where id = eu;
end $$;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

-- 2) Denúncias: qualquer jogador envia, só quem enviou e o administrador leem
drop policy if exists docs_denuncia_criar on public.docs;
create policy docs_denuncia_criar on public.docs for insert to authenticated
  with check (coll = 'denuncias' and owner = auth.uid() and data->>'de' = auth.uid()::text);
drop policy if exists docs_denuncia_ler on public.docs;
create policy docs_denuncia_ler on public.docs as restrictive for select to authenticated
  using (coll <> 'denuncias' or owner = auth.uid() or public.is_admin());
