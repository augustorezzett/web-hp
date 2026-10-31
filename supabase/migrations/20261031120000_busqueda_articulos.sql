-- Búsqueda de artículos del lado del servidor.
--
-- Antes `Busqueda.jsx` descargaba hasta 500 artículos (con el cuerpo completo en
-- `contenido`) y filtraba en el navegador. Con 500 notas eso son ~450 KB por
-- búsqueda. Esta función hace el filtro en Postgres, sin tildes y sin distinguir
-- mayúsculas, e incluye las etiquetas.
--
-- El cliente usa esta RPC y, si todavía no existe, cae al filtro en el navegador
-- (ver Busqueda.jsx). Por eso se puede aplicar sin romper el sitio.

begin;

create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Normaliza igual que el cliente: minúsculas, sin tildes, sin signos y con
-- espacios colapsados. Se marca immutable para poder indexarla.
create or replace function public.normalizar_texto(texto text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
  select btrim(
    regexp_replace(
      regexp_replace(lower(unaccent(coalesce(texto, ''))), '[^a-z0-9]+', ' ', 'g'),
      '\s+', ' ', 'g'
    )
  );
$$;

-- Índice para el `like '%texto%'` sobre el título.
create index if not exists articles_titulo_busqueda_trgm
  on public.articles using gin (public.normalizar_texto(titulo) gin_trgm_ops);

create or replace function public.buscar_articulos(termino text, limite integer default 60)
returns table (
  id public.articles.id%type,
  titulo public.articles.titulo%type,
  subtitulo public.articles.subtitulo%type,
  categoria public.articles.categoria%type,
  imagen_url public.articles.imagen_url%type,
  created_at public.articles.created_at%type,
  slug public.articles.slug%type,
  etiquetas public.articles.etiquetas%type,
  epigrafe_portada public.articles.epigrafe_portada%type
)
language sql
stable
set search_path = public, extensions
as $$
  with q as (
    select public.normalizar_texto(coalesce(termino, '')) as t
  )
  select
    a.id, a.titulo, a.subtitulo, a.categoria, a.imagen_url,
    a.created_at, a.slug, a.etiquetas, a.epigrafe_portada
  from public.articles a, q
  where q.t <> ''
    and (
      public.normalizar_texto(a.titulo) like '%' || q.t || '%'
      or public.normalizar_texto(a.subtitulo) like '%' || q.t || '%'
      or public.normalizar_texto(a.etiquetas::text) like '%' || q.t || '%'
    )
  order by a.id desc
  limit greatest(1, least(coalesce(limite, 60), 100));
$$;

grant execute on function public.buscar_articulos(text, integer) to anon, authenticated;

commit;
