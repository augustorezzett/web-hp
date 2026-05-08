import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import TopNoticias from "../components/TopNoticias";
import NoticiaCard from "../components/NoticiaCard";
import SkeletonCard from "../components/SkeletonCard";

const Noticias = () => {
  const [searchParams] = useSearchParams();
  const queryBusqueda = searchParams.get('search');
  
  const [resultados, setResultados] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const realizarBusqueda = async () => {
      if (!queryBusqueda) return;
      
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('articles')
          .select('*')
          .or(`titulo.ilike.%${queryBusqueda}%,subtitulo.ilike.%${queryBusqueda}%`)
          .order('id', { ascending: false });

        if (error) throw error;
        setResultados(data || []);
      } catch (err) {
        console.error("Error en búsqueda:", err.message);
      } finally {
        setLoading(false);
      }
    };

    realizarBusqueda();
  }, [queryBusqueda]);

  if (queryBusqueda) {
    return (
      <div className="w-full max-w-7xl mx-auto px-6 py-10 animate-fade-in-up">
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
              <NoticiaCard key={noticia.id} noticia={noticia} showTag={false} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-slate-400 font-bold italic text-xl">No se encontraron noticias.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto animate-fade-in-up">
      <TopNoticias categoria="noticias" showTag={false} />
    </div>
  );
};

export default Noticias;