import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const formato = new Intl.NumberFormat('es-AR');
const n = (valor) => formato.format(Number(valor) || 0);

const PERIODOS = [
  { dias: 7, etiqueta: '7 días' },
  { dias: 30, etiqueta: '30 días' },
  { dias: 90, etiqueta: '90 días' },
];

// "2026-11-19" -> "19/11"
const fechaCorta = (iso) => {
  const partes = String(iso).split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}` : String(iso);
};

const porcentaje = (parte, total) => (total > 0 ? Math.round((parte / total) * 100) : 0);

const Tarjeta = ({ etiqueta, valor, detalle }) => (
  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 text-left">
    <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 mb-2">{etiqueta}</p>
    <p className="text-3xl font-black text-slate-800 leading-none">{valor}</p>
    {detalle && <p className="text-[10px] font-bold text-slate-400 mt-2">{detalle}</p>}
  </div>
);

const Barra = ({ valor, maximo, color = '#1860FA' }) => (
  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
    <div
      className="h-full rounded-full transition-all duration-500"
      style={{ width: `${Math.max(porcentaje(valor, maximo), 2)}%`, backgroundColor: color }}
    />
  </div>
);

const Panel = ({ titulo, className = '', children }) => (
  <section className={`bg-slate-50/60 border border-slate-100 rounded-3xl p-6 text-left ${className}`}>
    <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-5">{titulo}</h3>
    {children}
  </section>
);

const Cifra = ({ etiqueta, valor, detalle }) => (
  <div className="text-center">
    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">{etiqueta}</p>
    <p className="text-sm font-black text-slate-800 tabular-nums leading-tight">{valor}</p>
    {detalle && <p className="text-[9px] font-bold text-slate-400">{detalle}</p>}
  </div>
);

const AdminMetricas = () => {
  const [dias, setDias] = useState(30);
  const [datos, setDatos] = useState(null);
  const [notasPublicadas, setNotasPublicadas] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Devuelve los datos sin tocar el estado: así el efecto no dispara renders
  // en cascada, igual que el resto de las consultas del proyecto.
  const consultar = useCallback(async (periodo) => {
    const [resumen, notas] = await Promise.all([
      supabase.rpc('metricas_resumen', { p_dias: periodo }),
      supabase.from('articles').select('id', { count: 'exact', head: true }),
    ]);

    if (resumen.error) {
      console.error('Error al cargar métricas:', resumen.error);
      return { error: resumen.error.message || 'No se pudieron cargar las métricas.' };
    }

    return {
      datos: resumen.data,
      notas: notas.count ?? null,
    };
  }, []);

  const aplicar = useCallback((resultado) => {
    if (resultado.error) {
      setError(resultado.error);
    } else {
      setError('');
      setDatos(resultado.datos);
      setNotasPublicadas(resultado.notas);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    let vigente = true;

    consultar(dias).then((resultado) => {
      if (vigente) aplicar(resultado);
    });

    return () => {
      vigente = false;
    };
  }, [dias, consultar, aplicar]);

  const cambiarPeriodo = (nuevoPeriodo) => {
    if (nuevoPeriodo === dias) return;
    setCargando(true);
    setDias(nuevoPeriodo);
  };

  const refrescar = () => {
    setCargando(true);
    consultar(dias).then(aplicar);
  };

  // Buscador: consulta la base 350 ms después de la última tecla, para no
  // disparar una petición por letra.
  const [termino, setTermino] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');

  const texto = termino.trim();

  useEffect(() => {
    if (texto.length < 2) return;

    let vigente = true;

    const timer = setTimeout(() => {
      setBuscando(true);
      supabase
        .rpc('metricas_articulos', { termino: texto, p_dias: dias })
        .then(({ data, error: fallo }) => {
          if (!vigente) return;
          setBuscando(false);
          if (fallo) {
            setErrorBusqueda(fallo.message);
            setResultados([]);
            return;
          }
          setErrorBusqueda('');
          setResultados(data || []);
        });
    }, 350);

    return () => {
      vigente = false;
      clearTimeout(timer);
    };
  }, [texto, dias]);

  const horas = useMemo(() => {
    const porHora = datos?.por_hora || [];
    return Array.from({ length: 24 }, (_, hora) => ({
      hora,
      vistas: porHora.find((h) => h.hora === hora)?.vistas || 0,
    }));
  }, [datos]);

  // La base solo devuelve los días que tuvieron visitas; se completa el rango
  // para que el gráfico muestre también los días en cero y el eje sea real.
  const porDia = useMemo(() => {
    const mapa = new Map((datos?.por_dia || []).map((d) => [d.dia, d.vistas]));
    const hoy = new Date();
    const salida = [];

    for (let i = dias - 1; i >= 0; i--) {
      const fecha = new Date(hoy);
      fecha.setDate(hoy.getDate() - i);
      const iso = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
      salida.push({ dia: iso, vistas: mapa.get(iso) || 0 });
    }

    return salida;
  }, [datos, dias]);

  if (cargando) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-10 w-56 bg-slate-100 rounded-xl mx-auto"></div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-28 bg-slate-100 rounded-2xl"></div>)}
        </div>
        <div className="h-64 bg-slate-100 rounded-3xl"></div>
      </div>
    );
  }

  if (error) {
    const faltaMigracion = /does not exist|function|schema cache|article_views/i.test(error);
    return (
      <div className="text-left bg-red-50 border border-red-100 rounded-3xl p-8">
        <h2 className="text-xl font-black text-[#D82727] mb-2">No se pudieron cargar las métricas</h2>
        <p className="text-sm font-medium text-slate-600 break-words">{error}</p>
        {faltaMigracion && (
          <div className="mt-4 text-sm text-slate-600 font-medium space-y-2">
            <p>Parece que todavía no está aplicada la migración de métricas.</p>
            <p>
              Corré este archivo en el SQL Editor de Supabase:
              <code className="ml-1 px-2 py-1 rounded bg-white border border-slate-200 text-[12px] font-mono">
                supabase/migrations/20261119120000_article_views.sql
              </code>
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={refrescar}
          className="mt-6 px-5 py-2.5 rounded-xl bg-[#1860FA] text-white text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-colors cursor-pointer"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const totales = datos?.totales || {};
  const total = totales.vistas_periodo || 0;
  const top = datos?.top_articulos || [];
  const categorias = datos?.por_categoria || [];
  const origenes = datos?.por_origen || [];
  const dispositivos = datos?.por_dispositivo || [];

  const maxDia = Math.max(1, ...porDia.map((d) => d.vistas));
  const maxTop = Math.max(1, ...top.map((t) => t.vistas));
  const maxHora = Math.max(1, ...horas.map((h) => h.vistas));

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col items-center gap-4 border-b border-slate-100 pb-6 mb-8">
        <h2 className="text-3xl font-black inline-block tracking-tighter text-slate-800 border-b-[4px] border-[#1860FA] pb-2 text-center">
          MÉTRICAS
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {PERIODOS.map((p) => (
            <button
              key={p.dias}
              type="button"
              onClick={() => cambiarPeriodo(p.dias)}
              className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-colors cursor-pointer ${
                dias === p.dias ? 'bg-[#1860FA] text-white shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {p.etiqueta}
            </button>
          ))}
          <button
            type="button"
            onClick={refrescar}
            title="Actualizar métricas"
            aria-label="Actualizar métricas"
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-[#1860FA] hover:border-[#1860FA] transition-colors cursor-pointer"
          >
            <RefreshCw size={15} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 mb-6">
        <Tarjeta etiqueta="Hoy" valor={n(totales.hoy)} detalle="visitas" />
        <Tarjeta etiqueta="Ayer" valor={n(totales.ayer)} detalle="visitas" />
        <Tarjeta etiqueta="Últimos 7 días" valor={n(totales.semana)} detalle="visitas" />
        <Tarjeta etiqueta="Últimos 30 días" valor={n(totales.mes)} detalle="visitas" />
        <Tarjeta
          etiqueta="En el período"
          valor={n(total)}
          detalle={`${n(totales.visitantes)} visitantes · ${n(notasPublicadas)} notas`}
        />
      </div>

      {total === 0 ? (
        <div className="bg-slate-50 border border-dashed border-slate-200 rounded-3xl p-10 text-center">
          <p className="text-sm font-black text-slate-500 uppercase tracking-widest mb-2">Todavía no hay visitas registradas</p>
          <p className="text-xs font-medium text-slate-400 max-w-md mx-auto">
            El contador empieza a funcionar cuando este cambio está publicado. Las visitas anteriores no se pueden recuperar.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <Panel titulo={`Visitas por día · últimos ${dias} días`}>
            <div className="flex items-end gap-[3px] h-44">
              {porDia.map((d) => (
                <div key={d.dia} className="flex-1 min-w-0 h-full flex items-end group relative" title={`${fechaCorta(d.dia)} · ${n(d.vistas)} visitas`}>
                  <div
                    className="w-full rounded-t bg-[#1860FA]/70 group-hover:bg-[#1860FA] transition-colors"
                    style={{ height: `${Math.max((d.vistas / maxDia) * 100, 2)}%` }}
                  ></div>
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-3 text-[9px] font-black uppercase tracking-widest text-slate-400">
              <span>{porDia.length ? fechaCorta(porDia[0].dia) : ''}</span>
              <span>{porDia.length ? fechaCorta(porDia[porDia.length - 1].dia) : ''}</span>
            </div>
          </Panel>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Panel titulo="Top 10 notas más vistas">
              {top.length === 0 ? (
                <p className="text-xs font-bold text-slate-400">Sin datos en el período.</p>
              ) : (
                <ol className="space-y-3">
                  {top.map((art, i) => (
                    <li key={art.article_id} className="flex items-start gap-3">
                      <span className={`shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black ${i === 0 ? 'bg-[#D82727] text-white' : 'bg-white text-slate-400 border border-slate-200'}`}>
                        {i + 1}
                      </span>
                      <div className="min-w-0 grow">
                        <p className="text-xs font-bold text-slate-700 leading-tight line-clamp-2">{art.titulo}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <Barra valor={art.vistas} maximo={maxTop} />
                          <span className="shrink-0 text-[10px] font-black text-slate-400 tabular-nums">
                            {n(art.vistas)}
                          </span>
                        </div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                          {art.categoria || 'SIN CATEGORÍA'}
                          <span className="mx-1">·</span>
                          ❤️ {n(art.likes)}
                          <span className="mx-1">·</span>
                          💬 {n(art.comentarios)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>

            <div className="space-y-6">
              <Panel titulo="Por categoría">
                {categorias.map((c) => (
                  <div key={c.categoria} className="mb-3 last:mb-0">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-wider mb-1">
                      <span className="text-slate-600">{c.categoria}</span>
                      <span className="text-slate-400">{n(c.vistas)} · {porcentaje(c.vistas, total)}%</span>
                    </div>
                    <Barra valor={c.vistas} maximo={Math.max(1, ...categorias.map((x) => x.vistas))} />
                  </div>
                ))}
              </Panel>

              <Panel titulo="De dónde llegan">
                {origenes.map((o) => (
                  <div key={o.origen} className="mb-3 last:mb-0">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-wider mb-1">
                      <span className="text-slate-600 capitalize">{o.origen}</span>
                      <span className="text-slate-400">{n(o.vistas)} · {porcentaje(o.vistas, total)}%</span>
                    </div>
                    <Barra valor={o.vistas} maximo={Math.max(1, ...origenes.map((x) => x.vistas))} color="#D82727" />
                  </div>
                ))}
              </Panel>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Panel titulo="Dispositivo">
              <div className="flex h-3 rounded-full overflow-hidden bg-slate-100 mb-4">
                {dispositivos.map((d, i) => (
                  <div
                    key={d.dispositivo}
                    className="h-full"
                    style={{
                      width: `${porcentaje(d.vistas, total)}%`,
                      backgroundColor: i === 0 ? '#1860FA' : '#94a3b8',
                    }}
                    title={`${d.dispositivo}: ${n(d.vistas)}`}
                  ></div>
                ))}
              </div>
              {dispositivos.map((d, i) => (
                <div key={d.dispositivo} className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider py-1">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: i === 0 ? '#1860FA' : '#94a3b8' }}></span>
                    {d.dispositivo}
                  </span>
                  <span className="text-slate-400">{n(d.vistas)} · {porcentaje(d.vistas, total)}%</span>
                </div>
              ))}
            </Panel>

            <Panel titulo="Horas pico (hora de Argentina)">
              <div className="flex items-end gap-[2px] h-24">
                {horas.map((h) => (
                  <div key={h.hora} className="flex-1 h-full flex items-end group" title={`${h.hora}:00 · ${n(h.vistas)} visitas`}>
                    <div
                      className="w-full rounded-t bg-[#1860FA]/70 group-hover:bg-[#1860FA] transition-colors"
                      style={{ height: `${Math.max((h.vistas / maxHora) * 100, 2)}%` }}
                    ></div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-2 text-[9px] font-black text-slate-400">
                <span>00</span><span>06</span><span>12</span><span>18</span><span>23</span>
              </div>
            </Panel>

            <Panel titulo="Resumen">
              <div className="space-y-2 text-[11px] font-bold text-slate-500">
                <div className="flex justify-between">
                  <span>Visitas del período</span>
                  <span className="text-slate-800">{n(total)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Visitantes distintos</span>
                  <span className="text-slate-800">{n(totales.visitantes)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Notas publicadas</span>
                  <span className="text-slate-800">{n(notasPublicadas)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 mt-2">
                  <span>Promedio por día</span>
                  <span className="text-slate-800">{n(Math.round(total / dias))}</span>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      )}

      <Panel titulo="Buscar una nota" className="mt-6">
        <div className="relative mb-4">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="search"
            value={termino}
            onChange={(e) => setTermino(e.target.value)}
            placeholder="Título, etiqueta o número de nota"
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#1860FA]"
          />
        </div>

        {texto.length < 2 ? (
          <p className="text-xs font-medium text-slate-400">
            Escribí al menos 2 letras. Busca en el título, el subtítulo y las etiquetas.
          </p>
        ) : buscando ? (
          <p className="text-xs font-bold text-slate-400">Buscando…</p>
        ) : errorBusqueda ? (
          <p className="text-xs font-medium text-[#D82727] break-words">
            No se pudo buscar: {errorBusqueda}
          </p>
        ) : resultados.length === 0 ? (
          <p className="text-xs font-medium text-slate-400">
            No hay notas que coincidan con “{texto}”.
          </p>
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {resultados.map((r) => (
                <li key={r.article_id} className="py-3 flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
                  <a
                    href={`/${(r.categoria || 'noticias').toLowerCase()}/${r.slug || r.article_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 grow group"
                  >
                    <p className="text-xs font-bold text-slate-700 leading-tight line-clamp-2 group-hover:text-[#1860FA] transition-colors">
                      {r.titulo}
                    </p>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mt-1">
                      {r.categoria || 'SIN CATEGORÍA'}
                      <span className="mx-1">·</span>
                      {r.primera_vista
                        ? `primera visita ${fechaCorta(String(r.primera_vista).slice(0, 10))}`
                        : 'sin visitas registradas'}
                    </p>
                  </a>

                  <div className="flex items-center gap-5 md:gap-8 shrink-0">
                    <Cifra
                      etiqueta="Visitas"
                      valor={n(r.vistas)}
                      detalle={`${n(r.vistas_periodo)} en ${dias} días`}
                    />
                    <Cifra etiqueta="Likes" valor={n(r.likes)} />
                    <Cifra etiqueta="Comentarios" valor={n(r.comentarios)} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="text-[9px] font-bold text-slate-400 mt-4 leading-relaxed">
              Las visitas son las registradas desde que se activó la medición; los likes y los
              comentarios incluyen todo el historial de la nota.
            </p>
          </>
        )}
      </Panel>
    </div>
  );
};

export default AdminMetricas;
