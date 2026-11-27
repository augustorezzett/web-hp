-- Buscador de notas dentro de la pestaña MÉTRICAS.
--
-- Devuelve, para las notas que coinciden con el término, sus visitas, likes y
-- comentarios agregados en la base. Se agrega acá y no en el navegador porque
-- PostgREST corta en 1000 filas: trayendo `article_views` al cliente los
-- números quedarían cortos en cuanto haya movimiento.
--
-- Reutiliza `normalizar_texto` y el índice trigram de la búsqueda pública
-- (migración 20261031120000_busqueda_articulos.sql), así que "parana"
-- encuentra "Paraná" y no distingue mayúsculas.
--
-- Este archivo se aplica a mano en el SQL Editor de Supabase.

create or replace function public.metricas_articulos(
  termino text,
  p_dias integer default 30
)
returns table (
  article_id public.articles.id%type,
  titulo public.articles.titulo%type,
  categoria public.articles.categoria%type,
  slug public.articles.slug%type,
  created_at public.articles.created_at%type,
  vistas bigint,
  vistas_periodo integer,
  likes integer,
  comentarios integer,
  primera_vista timestamptz,
  ultima_vista timestamptz
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with q as (
    select public.normalizar_texto(coalesce(termino, '')) as t
  ),
  limite as (
    select now() - make_interval(days => greatest(coalesce(p_dias, 30), 1)) as desde
  ),
  coincidencias as (
    select a.id, a.titulo, a.categoria, a.slug, a.created_at
    from public.articles a, q
    where q.t <> ''
      and (
        public.normalizar_texto(a.titulo) like '%' || q.t || '%'
        or public.normalizar_texto(a.subtitulo) like '%' || q.t || '%'
        or public.normalizar_texto(a.etiquetas::text) like '%' || q.t || '%'
        -- Permite pegar el número de nota directamente.
        or a.id::text = q.t
      )
  )
  select
    c.id,
    c.titulo,
    c.categoria,
    c.slug,
    c.created_at,
    coalesce(v.vistas, 0) as vistas,
    coalesce(v.vistas_periodo, 0) as vistas_periodo,
    coalesce(l.likes, 0) as likes,
    coalesce(cm.comentarios, 0) as comentarios,
    v.primera_vista,
    v.ultima_vista
  from coincidencias c
  left join lateral (
    select
      (count(*))::bigint as vistas,
      (count(*) filter (where av.viewed_at >= li.desde))::int as vistas_periodo,
      min(av.viewed_at) as primera_vista,
      max(av.viewed_at) as ultima_vista
    from public.article_views av, limite li
    where av.article_id = c.id
  ) v on true
  left join lateral (
    select (count(*))::int as likes
    from public.article_likes al
    where al.article_id = c.id
  ) l on true
  left join lateral (
    select (count(*))::int as comentarios
    from public.comments cc
    where cc.article_id = c.id and cc.aprobado
  ) cm on true
  order by coalesce(v.vistas, 0) desc, c.id desc
  limit 30;
$$;

-- Igual que el resumen: solamente el admin puede consultarlo.
revoke all on function public.metricas_articulos(text, integer) from public;
revoke all on function public.metricas_articulos(text, integer) from anon;
grant execute on function public.metricas_articulos(text, integer) to authenticated;

notify pgrst, 'reload schema';
