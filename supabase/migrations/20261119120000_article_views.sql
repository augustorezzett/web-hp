-- Métricas de lectura: registra una fila por visita a una nota.
--
-- No se guarda IP ni ningún dato personal: `visitor_hash` es un identificador
-- aleatorio generado en el navegador y `referrer` solo guarda el origen
-- clasificado (whatsapp, instagram, directo...), nunca la URL completa.
--
-- Este archivo se aplica a mano en el SQL Editor de Supabase.

create table if not exists public.article_views (
  id bigserial primary key,
  article_id bigint not null references public.articles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  visitor_hash text,
  referrer text,
  dispositivo text
);

comment on table public.article_views is
  'Una fila por visita a una nota. Sin IP ni datos personales.';

create index if not exists article_views_articulo_visto_idx
  on public.article_views (article_id, viewed_at desc);

create index if not exists article_views_visto_idx
  on public.article_views (viewed_at desc);

-- Permisos a nivel de tabla (Supabase ya los da por defecto; explícitos por claridad).
grant insert on public.article_views to anon, authenticated;
grant select on public.article_views to authenticated;
grant usage on sequence public.article_views_id_seq to anon, authenticated;

alter table public.article_views enable row level security;

-- Cualquier visitante puede registrar una vista...
drop policy if exists "vistas_insert_publico" on public.article_views;
create policy "vistas_insert_publico"
  on public.article_views
  for insert
  to anon, authenticated
  with check (true);

-- ...pero solo una sesión autenticada (el admin) puede leerlas.
drop policy if exists "vistas_select_admin" on public.article_views;
create policy "vistas_select_admin"
  on public.article_views
  for select
  to authenticated
  using (true);

-- Resumen agregado para el panel: una sola llamada devuelve todo el dashboard.
-- Los días se agrupan en hora de Argentina, no en UTC.
create or replace function public.metricas_resumen(p_dias integer default 30)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with limite as (
    select now() - make_interval(days => greatest(coalesce(p_dias, 30), 1)) as desde
  ),
  -- Las tarjetas fijas (hoy, ayer, 7 y 30 días) se calculan sobre la tabla
  -- completa: si salieran de `vistas`, al elegir 7 días la tarjeta de 30 días
  -- mostraría solo esos 7 días.
  base as (
    select viewed_at, visitor_hash
    from public.article_views
  ),
  vistas as (
    select v.article_id, v.viewed_at, v.dispositivo, v.referrer, v.visitor_hash
    from public.article_views v, limite
    where v.viewed_at >= limite.desde
  ),
  totales as (
    select
      (select count(*) from vistas)::int as vistas_periodo,
      (select count(*) from base b
        where (b.viewed_at at time zone 'America/Argentina/Buenos_Aires')::date
            = (now() at time zone 'America/Argentina/Buenos_Aires')::date)::int as hoy,
      (select count(*) from base b
        where (b.viewed_at at time zone 'America/Argentina/Buenos_Aires')::date
            = ((now() at time zone 'America/Argentina/Buenos_Aires')::date - 1))::int as ayer,
      (select count(*) from base b where b.viewed_at >= now() - interval '7 days')::int as semana,
      (select count(*) from base b where b.viewed_at >= now() - interval '30 days')::int as mes,
      (select count(distinct visitor_hash) from vistas)::int as visitantes
  ),
  por_dia as (
    select jsonb_agg(jsonb_build_object('dia', dia, 'vistas', vistas) order by dia) as datos
    from (
      select (viewed_at at time zone 'America/Argentina/Buenos_Aires')::date as dia,
             (count(*))::int as vistas
      from vistas
      group by 1
    ) d
  ),
  top_articulos as (
    select jsonb_agg(jsonb_build_object(
             'article_id', article_id,
             'titulo', titulo,
             'categoria', categoria,
             'slug', slug,
             'vistas', vistas,
             'likes', likes,
             'comentarios', comentarios
           ) order by vistas desc) as datos
    from (
      select v.article_id, a.titulo, a.categoria, a.slug,
             (count(*))::int as vistas,
             (select count(*) from public.article_likes l
               where l.article_id = v.article_id)::int as likes,
             (select count(*) from public.comments c
               where c.article_id = v.article_id and c.aprobado)::int as comentarios
      from vistas v
      join public.articles a on a.id = v.article_id
      group by v.article_id, a.titulo, a.categoria, a.slug
      order by (count(*)) desc
      limit 10
    ) t
  ),
  por_categoria as (
    select jsonb_agg(jsonb_build_object('categoria', categoria, 'vistas', vistas) order by vistas desc) as datos
    from (
      select coalesce(nullif(a.categoria, ''), 'SIN CATEGORÍA') as categoria,
             (count(*))::int as vistas
      from vistas v
      join public.articles a on a.id = v.article_id
      group by 1
      order by 2 desc
    ) c
  ),
  por_origen as (
    select jsonb_agg(jsonb_build_object('origen', origen, 'vistas', vistas) order by vistas desc) as datos
    from (
      select coalesce(nullif(referrer, ''), 'directo') as origen, (count(*))::int as vistas
      from vistas
      group by 1
      order by 2 desc
    ) o
  ),
  por_dispositivo as (
    select jsonb_agg(jsonb_build_object('dispositivo', dispositivo, 'vistas', vistas) order by vistas desc) as datos
    from (
      select coalesce(nullif(dispositivo, ''), 'desconocido') as dispositivo, (count(*))::int as vistas
      from vistas
      group by 1
      order by 2 desc
    ) x
  ),
  por_hora as (
    select jsonb_agg(jsonb_build_object('hora', hora, 'vistas', vistas) order by hora) as datos
    from (
      select (extract(hour from (viewed_at at time zone 'America/Argentina/Buenos_Aires')))::int as hora,
             (count(*))::int as vistas
      from vistas
      group by 1
    ) h
  )
  select jsonb_build_object(
    'totales', (select to_jsonb(t) from totales t),
    'por_dia', coalesce((select datos from por_dia), '[]'::jsonb),
    'top_articulos', coalesce((select datos from top_articulos), '[]'::jsonb),
    'por_categoria', coalesce((select datos from por_categoria), '[]'::jsonb),
    'por_origen', coalesce((select datos from por_origen), '[]'::jsonb),
    'por_dispositivo', coalesce((select datos from por_dispositivo), '[]'::jsonb),
    'por_hora', coalesce((select datos from por_hora), '[]'::jsonb)
  );
$$;

-- Solo el admin puede pedir el resumen. Sin esto, la función quedaría expuesta
-- a cualquiera con la clave anónima.
revoke all on function public.metricas_resumen(integer) from public;
revoke all on function public.metricas_resumen(integer) from anon;
grant execute on function public.metricas_resumen(integer) to authenticated;

-- Para que PostgREST vea la tabla y la función sin esperar al próximo reinicio.
notify pgrst, 'reload schema';
