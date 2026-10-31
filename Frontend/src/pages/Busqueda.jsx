import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { COLUMNAS_TARJETA } from '../lib/consultas';
import NoticiaCard from '../components/NoticiaCard';
import SkeletonCard from '../components/SkeletonCard';
import BotonSubir from '../components/BotonSubir';

const normalizarTexto = (texto) => {
  if (!texto) return '';
  return texto.toString().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, "") 
    .replace(/[^\w\s]/g, '') 
    .replace(/\s+/g, ' ').trim(); 
};

// La RPC devuelve como máximo esto (ver migración buscar_articulos).
const LIMITE_RESULTADOS = 60;

// Si la RPC todavía no existe (migración sin aplicar), se filtra en el navegador
// pero pidiendo solo las columnas de tarjeta en vez del cuerpo completo.
const LIMITE_FALLBACK = 300;

const Busqueda = () => {
  const [searchParams] = useSearchParams();
  const queryBusqueda = searchParams.get('q'); 
  
  const [resultados, setResultados] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let vigente = true;

    // Búsqueda en Postgres (sin tildes, incluye etiquetas).
    const buscarEnServidor = async (termino) => {
      const { data, error } = await supabase.rpc('buscar_articulos', {
        termino,
        limite: LIMITE_RESULTADOS,
      });

      // Sin la migración aplicada, PostgREST devuelve error: se usa el fallback.
      if (error) return null;
      return data || [];
    };

    const buscarEnCliente = async (termino) => {
      const { data, error } = await supabase
        .from('articles')
        .select(COLUMNAS_TARJETA)
        .order('id', { ascending: false })
        .limit(LIMITE_FALLBACK);

      if (error) throw error;

      const busquedaLimpia = normalizarTexto(termino);

      return (data || []).filter((noticia) => {
        const tituloLimpio = normalizarTexto(noticia.titulo);
        const subtituloLimpio = normalizarTexto(noticia.subtitulo);

        const etiquetasLimpias = Array.isArray(noticia.etiquetas)
          ? noticia.etiquetas.map((t) => normalizarTexto(t)).join(' ')
          : '';

        return tituloLimpio.includes(busquedaLimpia) ||
               subtituloLimpio.includes(busquedaLimpia) ||
               etiquetasLimpias.includes(busquedaLimpia);
      });
    };

    const realizarBusqueda = async () => {
      // Sin término se limpia el estado: antes quedaban los resultados previos.
      if (!queryBusqueda || !queryBusqueda.trim()) {
        if (vigente) {
          setResultados([]);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      try {
        let encontrados = await buscarEnServidor(queryBusqueda);
        if (!encontrados) encontrados = await buscarEnCliente(queryBusqueda);
        if (vigente) setResultados(encontrados);
      } catch (err) {
        console.error("Error en búsqueda:", err.message);
        if (vigente) setResultados([]);
      } finally {
        if (vigente) setLoading(false);
      }
    };

    realizarBusqueda();

    return () => {
      vigente = false;
    };
  }, [queryBusqueda]);

  return (
    <>
      <div className="w-full max-w-7xl mx-auto px-6 py-10 animate-fade-in-up min-h-[60vh]">
        <header className="mb-8 border-b border-slate-100 pb-4">
          <h2 className="text-xl font-bold text-slate-500 uppercase tracking-tight">
            Resultados para: <span className="text-[#D82727]">"{queryBusqueda}"</span>
          </h2>
        </header>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : resultados.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {resultados.map((noticia) => (
              <NoticiaCard key={noticia.id} noticia={noticia} showTag={true} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 flex flex-col items-center justify-center">
            <span className="text-6xl mb-4">🔍</span>
            <p className="text-slate-400 font-bold text-xl uppercase tracking-widest">
              No se encontraron artículos
            </p>
            <p className="text-slate-400 mt-2 text-sm">
              Intentá buscando con otras palabras.
            </p>
          </div>
        )}
      </div>

      <BotonSubir />
    </>
  );
};

export default Busqueda;
