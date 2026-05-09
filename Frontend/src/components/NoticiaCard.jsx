import React from 'react';
import { Link } from 'react-router-dom';

const NoticiaCard = ({ noticia, size = 'default', showTag = true }) => {
  const isBig = size === 'big';
  const seccionUrl = noticia.categoria ? noticia.categoria.toLowerCase() : 'noticias';
  const slugUrl = noticia.slug || noticia.id; 

  return (
    <Link to={`/${seccionUrl}/${slugUrl}`} className="block h-full">
      <article className="group bg-white rounded-4xl overflow-hidden shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 border border-slate-100 cursor-pointer flex flex-col h-full animate-fade-in-up">
        
        {/* Imagen Container */}
        <div className={`relative overflow-hidden w-full ${
          isBig ? 'h-75 md:h-112.5' : 'aspect-video'
        }`}>
          <img 
            src={noticia.imagen_url || 'https://via.placeholder.com/600x400'} 
            alt={noticia.titulo}
            className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700 ease-in-out"
          />
          
          {/* Lógica de marcador: solo se muestra si showTag es true */}
          {showTag && noticia.categoria && (
            <span className="absolute top-4 left-4 bg-[#D82727] text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg z-10">
              {noticia.categoria}
            </span>
          )}
        </div>

        {/* Contenido Container */}
        <div className={`flex flex-col grow px-6 py-4 ${isBig ? 'lg:p-8' : ''}`}>
          
          {/* Título */}
          <h3 className={`font-black text-slate-800 leading-tight group-hover:text-[#1860FA] transition-colors duration-300 wrap-break-word text-left mb-2 ${
            isBig ? 'text-2xl md:text-4xl' : 'text-xl'
          }`}>
            {noticia.titulo}
          </h3>
          
          <div className="grow">
            <p className="text-slate-500 text-sm leading-relaxed text-left line-clamp-3 overflow-hidden wrap-break-word">
              {noticia.subtitulo || "Sin subtítulo disponible"}
            </p>
          </div>
          
          {/* Footer */}
          <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase">
              {noticia.fecha_creacion || noticia.created_at ? new Date(noticia.fecha_creacion || noticia.created_at).toLocaleDateString() : 'Reciente'}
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