-- Endurecimiento de RLS aplicado en produccion el 2026-12-19.
--
-- Hallazgos de la auditoria de pg_policies:
--   * ads: "Permitir gestion publica de anuncios" (ALL, public, true) dejaba que
--     cualquiera con la anon key insertara, editara o borrara anuncios.
--   * ad_config: "Escritura total ad_config" (ALL, public, true), lo mismo para la
--     configuracion de rotacion.
--   * articles: "adminpublicar" (ALL, authenticated, auth.role() = 'authenticated')
--     permitia escribir a cualquier usuario registrado, no solo al admin.
--   * comments: "Permitir lectura publica de comentarios" (SELECT, public, true)
--     no filtraba por aprobado y exponia comentarios en moderacion.
--
-- Las policies de escritura pasan a exigir el claim app_metadata.role = 'admin'
-- del JWT (mismo mecanismo que comentarios_delete_admin). La cuenta del admin
-- tiene el claim en raw_app_meta_data; hay que cerrar y volver a iniciar sesion
-- para que el JWT nuevo lo incluya.

begin;

-- 1) ads: solo el admin gestiona; el publico sigue viendo solo los activos.
drop policy if exists "Permitir gestion publica de anuncios" on public.ads;
drop policy if exists "Gestion de anuncios solo admin" on public.ads;

create policy "Gestion de anuncios solo admin"
  on public.ads
  for all
  to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  )
  with check (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

-- 2) ad_config: solo el admin gestiona; la lectura publica se mantiene para el
--    frontend (rotacion de banners).
drop policy if exists "Escritura total ad_config" on public.ad_config;
drop policy if exists "Gestion de ad_config solo admin" on public.ad_config;

create policy "Gestion de ad_config solo admin"
  on public.ad_config
  for all
  to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  )
  with check (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

-- 3) articles: solo el admin publica, edita y borra notas.
drop policy if exists "adminpublicar" on public.articles;
drop policy if exists "Gestion de articulos solo admin" on public.articles;

create policy "Gestion de articulos solo admin"
  on public.articles
  for all
  to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  )
  with check (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

-- 4) comments: el publico lee solo los aprobados; el admin ve todo (moderacion).
drop policy if exists "Permitir lectura publica de comentarios" on public.comments;
drop policy if exists "Lectura de comentarios aprobados" on public.comments;
drop policy if exists "Admin lee todos los comentarios" on public.comments;

create policy "Lectura de comentarios aprobados"
  on public.comments
  for select
  to anon, authenticated
  using (aprobado = true);

create policy "Admin lee todos los comentarios"
  on public.comments
  for select
  to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

commit;
