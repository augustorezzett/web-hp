import React, { useState, useEffect } from 'react';
import NoticiaCard from '../components/NoticiaCard.jsx';
import SkeletonCard from '../components/SkeletonCard.jsx'; 
import TopNoticias from '../components/TopNoticias.jsx'; 
import { supabase } from '../lib/supabaseClient';

const Home = () => {
  const [noticias, setNoticias] = useState([]);
  const [bannerTop, setBannerTop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const cargarDatos = async () => {
    setLoading(true); 
    try {
      const pNoticias = supabase
        .from('articles') 
        .select('*')
        .eq('orden_home', 0) 
        .order('id', { ascending: false }) 
        .limit(12);

      const pBanner = supabase
        .from('ads')
        .select('*')
        .eq('ubicacion', 'home') 
        .eq('es_banner', true)
        .eq('activo', true)
        .maybeSingle();

      const [resNoticias, resBanner] = await Promise.all([pNoticias, pBanner]);

      if (resNoticias.error) throw resNoticias.error;
      
      setNoticias(resNoticias.data || []); 
      if (resBanner.data) setBannerTop(resBanner.data);
      
      setError(null); 
    } catch (error) {
      console.error("Error cargando desde Supabase:", error.message);
      setError(error.message);
    } finally {
      setLoading(false); 
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  if (error) {
    return (
      <div className="w-full text-center py-20">
        <p className="text-[#D82727] font-black uppercase tracking-widest">{error}</p>
        <button onClick={cargarDatos} className="mt-4 text-slate-600 underline cursor-pointer">Reintentar</button>
      </div>
    );
  }

  return (
    <main>
      <section className="bg-slate-50 border-b border-slate-100 pb-6">
        <div className="max-w-7xl mx-auto pt-0"> 
           <TopNoticias /> 
        </div>

        {/* BANNER HORIZONTAL (Ubicación: HOME) */}
        <div className="max-w-7xl mx-auto px-6 mt-6 animate-fade-in-up">
          {bannerTop ? (
            <div className="w-full h-24 sm:h-28 bg-gradient-to-r from-[#1860FA] to-[#D82727] rounded-xl flex items-center justify-center overflow-hidden shadow-inner hover:shadow-md transition-shadow duration-300">
              <a href={bannerTop.link_url} target="_blank" rel="noopener noreferrer" className="w-full h-full flex items-center justify-center">
                <img src={bannerTop.imagen_url} alt="Publicidad Home" className="w-full h-full object-contain p-1 drop-shadow-lg" />
              </a>
            </div>
          ) : (
            <div className="w-full h-24 sm:h-28 bg-transparent"></div>
          )}
        </div>
      </section>

      <section className="w-full max-w-7xl mx-auto px-6 py-10 animate-fade-in-up">
        
        <div className="flex items-center mb-8">
          <div className="relative flex mr-4">
            <span className="h-3 w-3 rounded-full bg-[#D82727] animate-[pulseColor_3s_infinite]"></span>
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#D82727] opacity-75 animate-ping"></span>
          </div>
          
          <h3 className="text-lg md:text-xl font-bold text-slate-800 tracking-tighter uppercase">
            Más Actualidad
          </h3>
        </div>

        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes pulseColor {
            0%, 100% { background-color: #D82727; }
            50% { background-color: #1860FA; }
          }
        `}} />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : noticias.length > 0 ? (
            noticias.map((noticia) => (
              <NoticiaCard key={noticia.id} noticia={noticia} />
            ))
          ) : (
            <div className="col-span-full text-center py-20 text-slate-400 font-bold italic">
              Todavía no hay noticias publicadas.
            </div>
          )}
        </div>
      </section>
    </main>
  );
};

export default Home;