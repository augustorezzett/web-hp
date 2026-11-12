-- Borrado de comentarios desde el sitio por parte del administrador.
--
-- La UI (Interacciones.jsx) muestra el botón de papelera solo cuando hay una
-- sesión activa, pero quien autoriza el DELETE es RLS. Sin esta política,
-- `delete()` devuelve 0 filas (sin error) y el comentario sigue publicado.
--
-- La política exige el claim `role = "admin"` en app_metadata del usuario.
-- app_metadata solo lo puede escribir el service_role / el panel de Supabase,
-- así que un usuario común no puede autoasignarse el permiso.
--
-- Pasos después de aplicar la migración:
--   1. Marcar la cuenta admin:
--        update auth.users
--           set raw_app_meta_data =
--                 coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
--         where email = 'correo-del-admin@ejemplo.com';
--   2. Cerrar y volver a iniciar sesión (el JWT nuevo ya trae el claim).
--
-- Alternativa menos granular (válida si el registro público está deshabilitado
-- en Authentication → Providers y solo existe la cuenta del admin):
--   using (true)  en lugar del chequeo de app_metadata.

begin;

drop policy if exists "comentarios_delete_admin" on public.comments;

create policy "comentarios_delete_admin"
  on public.comments
  for delete
  to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
  );

commit;
