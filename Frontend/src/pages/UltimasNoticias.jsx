import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

const obtenerTiempoHace = (fechaStr) => {
  if (!fechaStr) return '';
  const ahora = new Date();
  const fechaNoticia = new Date(fechaStr);
  const diffMs = ahora - fechaNoticia;
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffHrs < 5) {
    const diffMin = Math.floor(diffMs / (1000 * 60));
    if (diffMin < 60) return `hace ${diffMin} min`;
    return `hace ${diffHrs} h`;
  }
  
  return fechaNoticia.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

const fallbackImg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='450' viewBox='0 0 800 450'%3E%3Crect width='800' height='450' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='24px' font-weight='bold' fill='%2394a3b8'%3ESIN IMAGEN%3C/text%3E%3C/svg%3E";

const BATCH_SIZE = 20;

const UltimasNoticias = () => {
  const [noticias, setNoticias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMas, setLoadingMas] = useState(false);
  const [hayMas, setHayMas] = useState(true);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // #6 — carga inicial: solo el primer batch desde Supabase
  const cargarInicial = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('articles')
        .select('id, titulo, subtitulo, categoria, imagen_url, created_at, slug')
        .order('created_at', { ascending: false })
        .range(0, BATCH_SIZE - 1);

      if (error) throw error;
      setNoticias(data || []);
      setHayMas((data || []).length === BATCH_SIZE);
    } catch (error) {
      console.error("Error al cargar últimas noticias:", error.message);
    } finally {
      setLoading(false);
    }
  };

  // #6 — cargar más: traer el siguiente bloque desde Supabase
  const cargarMasNoticias = async () => {
    if (loadingMas || !hayMas) return;
    setLoadingMas(true);
    try {
      const desde = noticias.length;
      const hasta = desde + BATCH_SIZE - 1;

      const { data, error } = await supabase
        .from('articles')
        .select('id, titulo, subtitulo, categoria, imagen_url, created_at, slug')
        .order('created_at', { ascending: false })
        .range(desde, hasta);

      if (error) throw error;
      setNoticias(prev => [...prev, ...(data || [])]);
      setHayMas((data || []).length === BATCH_SIZE);
    } catch (error) {
      console.error("Error al cargar más noticias:", error.message);
    } finally {
      setLoadingMas(false);
    }
  };

  useEffect(() => {
    cargarInicial();
  }, []);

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

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulseColor {
          0%, 100% { background-color: #D82727; }
          50% { background-color: #1860FA; }
        }
      `}} />

      <div className="w-full max-w-7xl mx-auto px-6 pt-10 pb-16 animate-fade-in-up">
        
        <div className="w-full flex items-center mb-8"> 
          <div className="relative flex mr-4">
            <span className="h-3 w-3 rounded-full bg-[#D82727] animate-[pulseColor_3s_infinite]"></span>
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#D82727] opacity-75 animate-ping"></span>
          </div>
          <div className="text-2xl font-black text-slate-800 uppercase tracking-[0.1em] leading-none">
            ÚLTIMAS NOTICIAS
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="text-[#1860FA] font-black text-sm uppercase tracking-widest animate-pulse">
              Cargando el feed...
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {noticias.map((noticia) => {
              const seccionUrl = noticia.categoria ? noticia.categoria.toLowerCase() : 'noticias';
              const slugUrl = noticia.slug || noticia.id;
              const esReciente = (new Date() - new Date(noticia.created_at)) < (5 * 60 * 60 * 1000);

              return (
                <Link 
                  key={noticia.id} 
                  to={`/${seccionUrl}/${slugUrl}`}
                  className="group flex flex-row bg-white border border-slate-100 rounded-3xl overflow-hidden hover:shadow-xl transition-all duration-500 h-36 md:h-44"
                >
                  <div className="w-1/3 md:w-56 h-full shrink-0 overflow-hidden bg-slate-50 relative">
                    <img 
                      src={noticia.imagen_url || fallbackImg} 
                      alt={noticia.titulo}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out"
                      onError={(e) => { e.target.onerror = null; e.target.src = fallbackImg; }}
                    />
                    <span className="absolute top-2 left-2 md:top-3 md:left-3 bg-[#D82727] text-white text-[8px] md:text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-widest shadow-sm">
                      {noticia.categoria}
                    </span>
                  </div>

                  <div className="flex flex-col flex-1 p-4 md:p-6 overflow-hidden justify-center items-start text-left">
                    <div className="flex justify-end w-full mb-1 md:mb-2">
                      <span className="text-[10px] md:text-xs font-bold text-slate-400 flex items-center gap-1">
                        {esReciente && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                          </svg>
                        )}
                        {obtenerTiempoHace(noticia.created_at)}
                      </span>
                    </div>

                    <h3 className="text-[13px] sm:text-sm md:text-xl font-black text-slate-800 leading-tight group-hover:text-[#1860FA] transition-colors line-clamp-6 sm:line-clamp-2 md:line-clamp-2 mb-1.5 md:mb-2 text-left w-full">
                      {noticia.titulo}
                    </h3>

                    <p className="text-[11px] sm:text-xs md:text-sm text-slate-500 line-clamp-2 sm:line-clamp-1 md:line-clamp-2 hidden sm:block text-left w-full">
                      {noticia.subtitulo || "Sin subtítulo"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {!loading && hayMas && (
          <div className="w-full flex justify-center mt-12">
            <button
              onClick={cargarMasNoticias}
              disabled={loadingMas}
              className="bg-slate-800 text-white font-black px-8 py-3.5 rounded-2xl text-xs uppercase tracking-widest hover:bg-[#1860FA] transition-colors shadow-md hover:shadow-xl hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingMas ? 'CARGANDO...' : 'Cargar más noticias'}
            </button>
          </div>
        )}

        {!loading && !hayMas && noticias.length > 0 && (
          <p className="text-center text-slate-400 font-bold text-xs uppercase tracking-widest mt-12">
            No hay más noticias
          </p>
        )}
      </div>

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

export default UltimasNoticias;