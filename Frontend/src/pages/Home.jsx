import React, { useState, useEffect } from 'react';
import NoticiaCard from '../components/NoticiaCard.jsx';
import SkeletonCard from '../components/SkeletonCard.jsx'; 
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
        .select('*');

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
        <button onClick={cargarNoticias} className="mt-4 text-slate-600 underline">Reintentar</button>
      </div>
    );
  }

  return (
    <section className="w-full max-w-7xl mx-auto px-6 py-10 animate-fade-in-up">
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
  );
};

export default Home;