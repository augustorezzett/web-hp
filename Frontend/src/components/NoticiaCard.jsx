import React from 'react';

const NoticiaCard = ({ noticia }) => {
  return (
    <article className="group bg-white rounded-4xl overflow-hidden shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 border border-slate-100 cursor-pointer flex flex-col h-full animate-fade-in-up">
      
      {/* Imagen */}
      <div className="relative overflow-hidden aspect-video">
        <img 
          src={noticia.imagenUrl || 'https://via.placeholder.com/400x225'} 
          alt={noticia.titulo}
          className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700 ease-in-out"
        />
        <div className="absolute inset-0 bg-[#1860FA]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
        
        <span className="absolute top-4 left-4 bg-[#D82727] text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg">
          {noticia.categoria}
        </span>
      </div>

      {/* Contenedor del contenido */}
      <div className="p-6 flex flex-col flex-grow">
        
        {/* Título alineado a la izquierda */}
        <h3 className="text-xl font-black text-slate-800 leading-tight group-hover:text-[#1860FA] transition-colors duration-300 text-left break-words">
          {noticia.titulo}
        </h3>
        
        {/* Subtítulo alineado a la izquierda (Sin límite de líneas) */}
        <p className="text-slate-500 mt-3 text-sm leading-relaxed text-left break-words">
          {noticia.subtitulo || "Sin subtítulo disponible"}
        </p>
        
        {/* Footer */}
        <div className="mt-auto pt-6 border-t border-slate-50 flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase">
            {noticia.fechaCreacion ? new Date(noticia.fechaCreacion).toLocaleDateString() : 'Reciente'}
          </span>
          
          <div className="text-[#1860FA] font-black text-xs flex items-center gap-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300">
            LEER MÁS <span>→</span>
          </div>
        </div>
      </div>
    </article>
  );
};

export default NoticiaCard;