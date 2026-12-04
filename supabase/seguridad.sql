-- =====================================================================
-- Seguridad (dic 2026): que nadie pueda LISTAR las fotos y videos guardados.
-- Los buckets siguen siendo públicos: cada foto o video se ve por su link,
-- como hasta ahora. Solo se quita la posibilidad de pedir la lista completa
-- de archivos (que incluía fotos de propiedades ocultas).
-- Pegar en Supabase → SQL Editor → Run. Se puede correr más de una vez.
-- =====================================================================
drop policy if exists "fotos: publico ve"   on storage.objects;
drop policy if exists "videos: publico ve"  on storage.objects;
drop policy if exists "fotos: admin lista"  on storage.objects;
drop policy if exists "videos: admin lista" on storage.objects;

create policy "fotos: admin lista" on storage.objects
  for select using (bucket_id = 'fotos' and public.es_admin());
create policy "videos: admin lista" on storage.objects
  for select using (bucket_id = 'videos' and public.es_admin());
