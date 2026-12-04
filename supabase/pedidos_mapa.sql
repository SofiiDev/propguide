-- =====================================================================
-- Pedidos de acceso al Mapa de valores (formulario de la landing y del popup
-- de las páginas de mercado). Pegar en Supabase → SQL Editor → Run.
-- Se puede correr más de una vez sin problema.
-- =====================================================================
create table if not exists public.pedidos_mapa (
  id          bigint generated always as identity primary key,
  nombre      text not null,
  email       text not null,
  telefono    text,
  perfil      text,
  barrio      text,
  origen      text,
  created_at  timestamptz not null default now(),
  constraint pedidos_mapa_email_valido check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  constraint pedidos_mapa_campos_cortos check (
    length(nombre) between 2 and 80 and coalesce(length(telefono), 0) <= 30 and coalesce(length(perfil), 0) <= 60
    and coalesce(length(barrio), 0) <= 60 and coalesce(length(origen), 0) <= 60
  )
);

alter table public.pedidos_mapa enable row level security;

drop policy if exists "pedidos_mapa: cualquiera pide"  on public.pedidos_mapa;
drop policy if exists "pedidos_mapa: admin ve"         on public.pedidos_mapa;
drop policy if exists "pedidos_mapa: admin borra"      on public.pedidos_mapa;

-- El público solo puede dejar un pedido; no puede leer ni borrar los de otros.
create policy "pedidos_mapa: cualquiera pide" on public.pedidos_mapa
  for insert to anon, authenticated with check (true);
create policy "pedidos_mapa: admin ve" on public.pedidos_mapa
  for select using (public.es_admin());
create policy "pedidos_mapa: admin borra" on public.pedidos_mapa
  for delete using (public.es_admin());
