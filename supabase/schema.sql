-- =====================================================================
--  GALERÍA DE PROPIEDADES — esquema de Supabase
--  Pegá todo este archivo en Supabase → SQL Editor → New query → Run.
--  Se puede volver a ejecutar sin romper nada.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Administradores: solo los emails de esta tabla pueden editar.
--    ⚠️ Cambiá el email de abajo por el tuyo antes de ejecutar.
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  email text primary key
);

insert into public.admins (email) values ('TU_EMAIL@ejemplo.com')
on conflict do nothing;

-- ¿El usuario que hace la consulta es administrador?
create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------------------------------------------------------------------
-- 2) Propiedades
--    Cada propiedad se guarda completa en "data" (jsonb), así podés
--    sumar campos desde el panel sin tocar la base.
-- ---------------------------------------------------------------------
create table if not exists public.propiedades (
  codigo      text primary key,
  publicada   boolean not null default true,
  orden       integer not null default 0,
  data        jsonb   not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists propiedades_publicada_idx on public.propiedades (publicada);

-- ---------------------------------------------------------------------
-- 3) Configuración: tu perfil y los textos de la galería (una sola fila)
-- ---------------------------------------------------------------------
create table if not exists public.config (
  id          integer primary key default 1 check (id = 1),
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

insert into public.config (id, data) values (1, '{}'::jsonb)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 4) Permisos (Row Level Security)
--    · Cualquiera puede VER las propiedades publicadas y la configuración.
--    · Solo un administrador puede ver las ocultas, crear, editar y borrar.
-- ---------------------------------------------------------------------
alter table public.admins      enable row level security;
alter table public.propiedades enable row level security;
alter table public.config      enable row level security;

drop policy if exists "admins: solo admin lee"        on public.admins;
drop policy if exists "propiedades: publico ve publicadas" on public.propiedades;
drop policy if exists "propiedades: admin ve todo"    on public.propiedades;
drop policy if exists "propiedades: admin crea"       on public.propiedades;
drop policy if exists "propiedades: admin edita"      on public.propiedades;
drop policy if exists "propiedades: admin borra"      on public.propiedades;
drop policy if exists "config: publico lee"           on public.config;
drop policy if exists "config: admin crea"            on public.config;
drop policy if exists "config: admin edita"           on public.config;

create policy "admins: solo admin lee" on public.admins
  for select using (public.es_admin());

create policy "propiedades: publico ve publicadas" on public.propiedades
  for select using (publicada = true);
create policy "propiedades: admin ve todo" on public.propiedades
  for select using (public.es_admin());
create policy "propiedades: admin crea" on public.propiedades
  for insert with check (public.es_admin());
create policy "propiedades: admin edita" on public.propiedades
  for update using (public.es_admin()) with check (public.es_admin());
create policy "propiedades: admin borra" on public.propiedades
  for delete using (public.es_admin());

create policy "config: publico lee" on public.config
  for select using (true);
create policy "config: admin crea" on public.config
  for insert with check (public.es_admin());
create policy "config: admin edita" on public.config
  for update using (public.es_admin()) with check (public.es_admin());

-- ---------------------------------------------------------------------
-- 5) Fotos: bucket público "fotos" en Supabase Storage
--    · Cualquiera puede ver las fotos (las muestra la galería).
--    · Solo un administrador puede subir, reemplazar o borrar.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true;

drop policy if exists "fotos: admin lista" on storage.objects;
drop policy if exists "fotos: publico ve"   on storage.objects;
drop policy if exists "fotos: admin sube"   on storage.objects;
drop policy if exists "fotos: admin edita"  on storage.objects;
drop policy if exists "fotos: admin borra"  on storage.objects;

-- El bucket es público: las fotos/videos se ven por su link sin esta política.
-- Listar el contenido del bucket queda solo para el administrador.
create policy "fotos: admin lista" on storage.objects
  for select using (bucket_id = 'fotos' and public.es_admin());
create policy "fotos: admin sube" on storage.objects
  for insert with check (bucket_id = 'fotos' and public.es_admin());
create policy "fotos: admin edita" on storage.objects
  for update using (bucket_id = 'fotos' and public.es_admin());
create policy "fotos: admin borra" on storage.objects
  for delete using (bucket_id = 'fotos' and public.es_admin());

-- ---------------------------------------------------------------------
-- 6) Suscriptores del pop-up de novedades (también en suscriptores.sql)
-- ---------------------------------------------------------------------
create table if not exists public.suscriptores (
  id          bigint generated always as identity primary key,
  email       text not null,
  interes     text,
  zona        text,
  origen      text,
  created_at  timestamptz not null default now(),
  constraint suscriptores_email_valido check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  constraint suscriptores_campos_cortos check (
    coalesce(length(interes), 0) <= 200 and coalesce(length(zona), 0) <= 80 and coalesce(length(origen), 0) <= 80
  )
);

-- El campo "interes" guarda varias opciones separadas por coma
alter table public.suscriptores drop constraint if exists suscriptores_campos_cortos;
alter table public.suscriptores add constraint suscriptores_campos_cortos check (
  coalesce(length(interes), 0) <= 200 and coalesce(length(zona), 0) <= 80 and coalesce(length(origen), 0) <= 80
);

-- Un mismo email no se guarda dos veces (sin importar mayúsculas)
create unique index if not exists suscriptores_email_unico on public.suscriptores (lower(email));

alter table public.suscriptores enable row level security;

drop policy if exists "suscriptores: cualquiera se suscribe" on public.suscriptores;
drop policy if exists "suscriptores: admin ve"               on public.suscriptores;
drop policy if exists "suscriptores: admin borra"            on public.suscriptores;

create policy "suscriptores: cualquiera se suscribe" on public.suscriptores
  for insert to anon, authenticated with check (true);
create policy "suscriptores: admin ve" on public.suscriptores
  for select using (public.es_admin());
create policy "suscriptores: admin borra" on public.suscriptores
  for delete using (public.es_admin());

-- ---------------------------------------------------------------------
-- 7) Videos de los tours (también en videos.sql)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', true, 52428800, array['video/mp4','video/quicktime','video/webm'])
on conflict (id) do update set public = true, file_size_limit = 52428800,
  allowed_mime_types = array['video/mp4','video/quicktime','video/webm'];

drop policy if exists "videos: admin lista" on storage.objects;
drop policy if exists "videos: publico ve"  on storage.objects;
drop policy if exists "videos: admin sube"  on storage.objects;
drop policy if exists "videos: admin edita" on storage.objects;
drop policy if exists "videos: admin borra" on storage.objects;

-- El bucket es público: las fotos/videos se ven por su link sin esta política.
-- Listar el contenido del bucket queda solo para el administrador.
create policy "videos: admin lista" on storage.objects
  for select using (bucket_id = 'videos' and public.es_admin());
create policy "videos: admin sube" on storage.objects
  for insert with check (bucket_id = 'videos' and public.es_admin());
create policy "videos: admin edita" on storage.objects
  for update using (bucket_id = 'videos' and public.es_admin());
create policy "videos: admin borra" on storage.objects
  for delete using (bucket_id = 'videos' and public.es_admin());

-- ---------------------------------------------------------------------
-- 8) Pedidos de acceso al Mapa de valores (también en pedidos_mapa.sql)
-- ---------------------------------------------------------------------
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
