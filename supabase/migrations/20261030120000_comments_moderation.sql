-- Moderación de comentarios del lado del servidor.
-- Antes: el campo `aprobado` lo decidía el navegador (Interacciones.jsx), así que
-- cualquiera podía insertar por PostgREST con `aprobado: true` y saltear el filtro.
--
-- Este trigger recalcula `aprobado` en cada INSERT:
--   * solo puede BAJAR el valor (true -> false), nunca subirlo;
--   * replica las reglas que ya aplica el cliente, para no cambiar el comportamiento visible;
--   * recorta `user_name` a 30 caracteres.

begin;

-- La columna debe nacer en false: el cliente ya no es fuente de verdad.
alter table public.comments
  alter column aprobado set default false;

create or replace function public.moderar_comentario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  texto     text;
  en_min    text;
  es_spam   boolean;
  es_grito  boolean;
  es_corto  boolean;
begin
  texto  := coalesce(new.content, '');
  en_min := lower(texto);

  -- Misma lista negra que PATRONES_RECHAZO en el cliente.
  es_spam := en_min like '%http%'
          or en_min like '%www.%'
          or en_min like '%.com%'
          or en_min like '%casino%'
          or en_min like '%bet%'
          or en_min like '%cripto%'
          or en_min like '%gana dinero%'
          or en_min like '%whatsapp%';

  -- Más del 70% del texto en mayúsculas = grito.
  es_grito := coalesce(length(regexp_replace(texto, '[^A-Z]', '', 'g')), 0) > length(texto) * 0.7;

  -- Menos de 3 caracteres útiles.
  es_corto := length(btrim(texto)) < 3;

  -- coalesce(...) protege inserts que no mandan el campo.
  new.aprobado := coalesce(new.aprobado, false) and not (es_spam or es_grito or es_corto);

  new.user_name := left(coalesce(nullif(btrim(new.user_name), ''), 'Anónimo'), 30);

  return new;
end;
$$;

drop trigger if exists trg_moderar_comentario on public.comments;
create trigger trg_moderar_comentario
  before insert on public.comments
  for each row
  execute function public.moderar_comentario();

-- Normaliza lo ya guardado: nada que hoy esté marcado como aprobado y sea spam
-- debería quedar visible. Solo baja valores, no sube ninguno.
update public.comments c
   set aprobado = false
 where c.aprobado is true
   and (
        lower(coalesce(c.content, '')) like '%http%'
     or lower(coalesce(c.content, '')) like '%www.%'
     or lower(coalesce(c.content, '')) like '%.com%'
     or lower(coalesce(c.content, '')) like '%casino%'
     or lower(coalesce(c.content, '')) like '%bet%'
     or lower(coalesce(c.content, '')) like '%cripto%'
     or lower(coalesce(c.content, '')) like '%gana dinero%'
     or lower(coalesce(c.content, '')) like '%whatsapp%'
     or length(btrim(coalesce(c.content, ''))) < 3
   );

commit;
