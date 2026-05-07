import React from 'react';
import { Link } from 'react-router-dom';

const NoticiaCard = ({ noticia }) => {
  const seccionUrl = noticia.categoria ? noticia.categoria.toLowerCase() : 'noticias';
  const slugUrl = noticia.slug || noticia.id; 

  return (
    <Link to={`/${seccionUrl}/${slugUrl}`} className="block h-full">
      <article className="group bg-white rounded-4xl overflow-hidden shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 border border-slate-100 cursor-pointer flex flex-col h-full animate-fade-in-up">
        
        {/* Imagen */}
        <div className="relative overflow-hidden aspect-video">
          <img 
            src={noticia.imagen_url || 'https://via.placeholder.com/400x225'} 
            alt={noticia.titulo}
            className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700 ease-in-out"
          />
        
          <div className="absolute inset-0 bg-[#1860FA]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          
          <span className="absolute top-4 left-4 bg-[#D82727] text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">
            {noticia.categoria}
          </span>
        </div>

        <div className="p-6 flex flex-col grow">
          <h3 className="text-xl font-black text-slate-800 leading-tight group-hover:text-[#1860FA] transition-colors duration-300 wrap-break-word text-left">
            {noticia.titulo}
          </h3>
          
          <p className="text-slate-500 mt-3 text-sm leading-relaxed grow wrap-break-word text-left">
            {noticia.subtitulo || "Sin subtítulo disponible"}
          </p>
          
          <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase">
              {noticia.fecha_creacion ? new Date(noticia.fecha_creacion).toLocaleDateString() : 'Reciente'}
            </span>
            
            <div className="text-[#1860FA] font-black text-xs flex items-center gap-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300">
              LEER MÁS <span>→</span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default NoticiaCard;