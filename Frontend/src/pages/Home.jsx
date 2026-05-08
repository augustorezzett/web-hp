import React, { useState, useEffect } from 'react';
import NoticiaCard from '../components/NoticiaCard.jsx';
import SkeletonCard from '../components/SkeletonCard.jsx'; 
import TopNoticias from '../components/TopNoticias.jsx'; 
import { supabase } from '../lib/supabaseClient';

const Home = () => {
  const [noticias, setNoticias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const cargarNoticias = async () => {
    setLoading(true); 
    try {
      const { data, error } = await supabase
        .from('articles') 
        .select('*')
        .eq('orden_home', 0) 
        .order('id', { ascending: false }) 
        .limit(12);

      if (error) throw error;
      setNoticias(data); 
      setError(null); 
    } catch (error) {
      console.error("Error cargando desde Supabase:", error.message);
      setError(error.message);
    } finally {
      setLoading(false); 
    }
  };

  useEffect(() => {
    cargarNoticias();
  }, []);

  if (error) {
    return (
      <div className="w-full text-center py-20">
        <p className="text-[#D82727] font-black uppercase tracking-widest">{error}</p>
        <button onClick={cargarNoticias} className="mt-4 text-slate-600 underline cursor-pointer">Reintentar</button>
      </div>
    );
  }

  return (
    <main>
      <section className="bg-slate-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto pt-0"> 
           <TopNoticias /> 
        </div>
      </section>

      <section className="w-full max-w-7xl mx-auto px-6 py-10 animate-fade-in-up">
        
        {/* Título con punto animado tipo LIVE */}
        <div className="flex items-center mb-8">
          <div className="relative flex mr-4">
            {/* Punto base con animación de color */}
            <span className="h-3 w-3 rounded-full bg-[#D82727] animate-[pulseColor_3s_infinite]"></span>
            {/* Onda expansiva (efecto live) */}
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#D82727] opacity-75 animate-ping"></span>
          </div>
          
          <h3 className="text-lg md:text-xl font-black text-black tracking-tighter uppercase">
            Más Actualidad
          </h3>
        </div>

        {/* Estilo para la animación de color (puedes mover esto a tu index.css si prefieres) */}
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