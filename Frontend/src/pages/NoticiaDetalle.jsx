import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient'; 

export default function NoticiaDetalle() {
  const { seccion, slug } = useParams();
  const [noticia, setNoticia] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchNoticia = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('articles') 
          .select('*')
          .ilike('categoria', seccion) 
          .eq('slug', slug)
          .single();

        if (error) throw error;
        if (data) setNoticia(data);
      } catch (err) {
        console.error("Error al cargar la noticia:", err.message);
        setError("No se encontró la publicación.");
      } finally {
        setLoading(false);
      }
    };

    if (seccion && slug) {
      fetchNoticia();
    }
  }, [seccion, slug]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#1860FA] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="font-black italic text-slate-400 text-xs tracking-[0.3em]">CARGANDO PUBLICACIÓN...</p>
      </div>
    );
  }

  if (error || !noticia) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-6 animate-fade-in-up">
        <span className="text-8xl drop-shadow-lg">🚫</span>
        <h2 className="text-4xl md:text-6xl font-black text-slate-800 tracking-tighter italic text-center px-4">
          ERROR <span className="text-[#D82727] uppercase">404</span>
        </h2>
        <div className="h-2 w-24 bg-[#1860FA] rounded-full shadow-sm"></div>
        <p className="text-slate-500 font-bold uppercase tracking-[0.2em] text-sm">La publicación no existe o fue eliminada</p>
        <Link to="/" className="mt-8 bg-slate-900 text-white font-black py-3 px-8 rounded-2xl hover:bg-[#1860FA] transition-colors shadow-lg">
          VOLVER AL INICIO
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-4xl mx-auto px-6 py-12 animate-fade-in-up w-full">
      <span className="bg-[#D82727] text-white text-xs font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-sm inline-block mb-6">
        {noticia.categoria}
      </span>
      
      <h1 className="text-4xl md:text-5xl font-black text-slate-900 leading-tight">
        {noticia.titulo}
      </h1>
      
      {noticia.subtitulo && (
        <p className="text-xl text-slate-500 mt-4 leading-relaxed font-medium">
          {noticia.subtitulo}
        </p>
      )}
      
      <div className="text-sm font-bold text-slate-400 mt-6 pb-6 border-b border-slate-200">
        {/* Variable corregida a snake_case */}
        {noticia.fecha_creacion ? new Date(noticia.fecha_creacion).toLocaleDateString() : 'Publicación reciente'}
      </div>
      
      {/* Variable corregida a snake_case */}
      {noticia.imagen_url && (
        <div className="mt-8 rounded-3xl overflow-hidden shadow-lg border border-slate-100 bg-white">
          <img 
            src={noticia.imagen_url} 
            alt={noticia.titulo} 
            className="w-full h-auto object-cover max-h-[60vh]"
          />
        </div>
      )}

      <div 
        className="mt-10 text-slate-700 text-lg leading-relaxed prose prose-lg prose-blue max-w-none pb-12"
        dangerouslySetInnerHTML={{ __html: noticia.contenido || "<p>Sin contenido.</p>" }} 
      />
      
      <div className="pt-8 border-t border-slate-200 flex justify-center">
        <button 
          onClick={() => window.history.back()}
          className="text-[#1860FA] font-black text-sm flex items-center gap-2 hover:-translate-x-1 transition-transform cursor-pointer"
        >
          <span>←</span> VOLVER A LA SECCIÓN ANTERIOR
        </button>
      </div>
    </article>
  );
}