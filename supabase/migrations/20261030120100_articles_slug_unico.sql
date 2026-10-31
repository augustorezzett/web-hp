-- Slug único en `articles`.
--
-- Motivo: el slug es la URL pública (/:seccion/:slug) y `api/prerender.js` toma la
-- primera coincidencia. Sin restricción, dos notas con el mismo título generaban el
-- mismo slug y una quedaba inaccesible / con meta tags de la otra.
--
-- 1) Deduplica los slugs repetidos agregando "-<id>" a partir de la segunda fila.
-- 2) Crea un índice único parcial (ignora slugs nulos o vacíos).

begin;

with repetidos as (
  select
    id,
    slug,
    row_number() over (partition by slug order by id) as posicion
  from public.articles
  where slug is not null
    and btrim(slug) <> ''
)
update public.articles a
   set slug = r.slug || '-' || a.id
  from repetidos r
 where a.id = r.id
   and r.posicion > 1;

-- Normaliza slugs vacíos a null para que el índice parcial no los bloquee.
update public.articles
   set slug = null
 where slug is not null
   and btrim(slug) = '';

create unique index if not exists articles_slug_key
  on public.articles (slug)
  where slug is not null;

commit;
