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
  const [showScrollTop, setShowScrollTop] = useState(false);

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

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderContenido = () => {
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

  return (
    <>
      {renderContenido()}

      <button
        onClick={scrollToTop}
        className={`fixed bottom-8 right-6 md:right-10 xl:right-16 z-50 flex items-center justify-center w-12 h-12 rounded-full bg-[#1860FA] text-white shadow-xl transition-all duration-300 hover:scale-110 cursor-pointer ${
          showScrollTop 
            ? 'opacity-60 hover:opacity-100 translate-y-0 scale-100' 
            : 'opacity-0 translate-y-4 scale-75 pointer-events-none'
        }`}
        title="Volver arriba"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>
    </>
  );
};

export default Noticias;