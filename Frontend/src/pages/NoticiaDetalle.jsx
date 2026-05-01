import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient'; // Asegurate de que esta ruta sea la correcta

const NoticiaDetalle = () => {
  const { id } = useParams();
  const [noticia, setNoticia] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNoticia = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('articles') // Nombre de tu tabla en Supabase
        .select('*')
        .eq('id', id)
        .single(); // Traemos solo una fila

      if (error) {
        console.error("Error al cargar la noticia:", error);
      } else {
        setNoticia(data);
      }
      setLoading(false);
    };

    fetchNoticia();
  }, [id]);

  if (loading) {
    return <div className="flex justify-center py-20 font-black text-slate-400">CARGANDO NOTICIA...</div>;
  }

  if (!noticia) {
    return <div className="text-center py-20">Noticia no encontrada.</div>;
  }

  return (
    <article className="w-full max-w-4xl mx-auto px-6 py-12 animate-fade-in-up">
      <Link 
        to="/" 
        className="group flex items-center gap-2 text-[#1860FA] font-black text-[10px] tracking-[0.3em] uppercase mb-10 hover:-translate-x-1 transition-transform duration-300"
      >
        <span>←</span> VOLVER AL INICIO
      </Link>
      
      <header className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <span className="bg-[#D82727] text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-lg shadow-red-500/20">
            {noticia.categoria || "SIN CATEGORÍA"}
          </span>
          <span className="h-px grow bg-slate-100"></span>
        </div>

        <h1 className="text-4xl md:text-7xl font-black text-slate-800 tracking-tighter italic leading-[0.9] mb-8">
          {noticia.titulo}
        </h1>

        <div className="flex items-center gap-4 text-slate-400 font-bold text-[11px] uppercase tracking-widest">
          <span>{new Date(noticia.created_at).toLocaleDateString()}</span>
          <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
          <span>Por Humor Paranaense</span>
        </div>
      </header>

      <div className="relative group mb-16">
        <img 
          src={noticia.imagen} 
          className="w-full aspect-video object-cover rounded-[2.5rem] shadow-2xl relative z-10"
          alt={noticia.titulo}
        />
        <div className="absolute inset-0 bg-[#1860FA]/10 blur-3xl rounded-[2.5rem] scale-95 opacity-50"></div>
      </div>

      <div className="max-w-2xl mx-auto">
        <div className="prose prose-slate prose-lg">
          <div className="text-slate-700 leading-loose space-y-8 text-lg font-normal">
            <p>{noticia.contenido}</p>
          </div>
        </div>
        
        <div className="mt-20 pt-10 border-t border-slate-100 flex flex-col items-center gap-6">
           <div className="h-1.5 w-12 bg-[#1860FA] rounded-full"></div>
           <p className="text-slate-300 font-black text-[10px] tracking-[0.5em] uppercase">Fin de la nota</p>
        </div>
      </div>
    </article>
  );
};

export default NoticiaDetalle;