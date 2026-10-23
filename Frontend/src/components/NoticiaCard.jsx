import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const NoticiaCard = ({ noticia, size = 'default', showTag = true }) => {
  const isBig = size === 'big';
  const seccionUrl = noticia.categoria ? noticia.categoria.toLowerCase() : 'noticias';
  const slugUrl = noticia.slug || noticia.id; 

  const cardRef = useRef(null);
  const [isMobileCentered, setIsMobileCentered] = useState(false);

  useEffect(() => {
    const checkMobile = () => window.innerWidth < 768;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (checkMobile()) {
          if (entry.isIntersecting) {
            setIsMobileCentered(true);
            window.dispatchEvent(new CustomEvent('noticiaActivada', { detail: noticia.id }));
          } else {
            setIsMobileCentered(false);
          }
        }
      },
      {
        rootMargin: '-49% 0px -49% 0px',
        threshold: 0
      }
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    const handleResize = () => {
      if (!checkMobile()) setIsMobileCentered(false);
    };

    const handleOtraActivada = (e) => {
      if (e.detail !== noticia.id) {
        setIsMobileCentered(false);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('noticiaActivada', handleOtraActivada);

    return () => {
      if (cardRef.current) observer.unobserve(cardRef.current);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('noticiaActivada', handleOtraActivada);
    };
  }, [noticia.id]);

  return (
    <Link to={`/${seccionUrl}/${slugUrl}`} className="block h-full">
      <article 
        ref={cardRef}
        className="group bg-white rounded-4xl overflow-hidden shadow-sm md:hover:shadow-2xl md:hover:-translate-y-2 transition-all duration-500 border border-slate-100 cursor-pointer flex flex-col h-full animate-fade-in-up"
      >
        
        {/* Imagen Container */}
        <div className={`relative overflow-hidden w-full ${
          isBig ? 'h-75 md:h-112.5' : 'aspect-video'
        }`}>
          {/* #8 — lazy loading + fetchpriority según tamaño de la card */}
          <img 
            src={noticia.imagen_url || 'https://via.placeholder.com/600x400'} 
            alt={noticia.titulo}
            loading={isBig ? 'eager' : 'lazy'}
            decoding="async"
            fetchpriority={isBig ? 'high' : 'low'}
            className="object-cover w-full h-full transition-transform duration-700 ease-in-out md:group-hover:scale-110"
          />
          
          {showTag && noticia.categoria && (
            <span className="absolute top-3 left-3 md:top-4 md:left-4 bg-[#D82727] text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg z-10">
              {noticia.categoria}
            </span>
          )}
        </div>

        {/* Contenido Container */}
        <div className={`flex flex-col grow px-4 md:px-6 py-4 ${isBig ? 'lg:p-8' : ''}`}>
          
          <h3 className={`font-black leading-tight transition-colors duration-300 wrap-break-word text-left mb-2 text-slate-800 md:group-hover:text-[#1860FA] ${
            isBig ? 'text-2xl md:text-4xl' : 'text-lg md:text-xl'
          }`}>
            {noticia.titulo}
          </h3>
          
          <div className="grow">
            <p className="text-slate-500 text-xs md:text-sm leading-relaxed text-left line-clamp-3 overflow-hidden wrap-break-word">
              {noticia.subtitulo || "Sin subtítulo disponible"}
            </p>
          </div>
          
          {/* Footer */}
          <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase">
              {noticia.fecha_creacion || noticia.created_at ? new Date(noticia.fecha_creacion || noticia.created_at).toLocaleDateString() : 'Reciente'}
            </span>
            
            <div className={`text-[#1860FA] font-black text-xs flex items-center gap-1 transition-all duration-300 ${
              isMobileCentered ? 'opacity-100 translate-x-1' : 'opacity-0 md:group-hover:opacity-100 md:group-hover:translate-x-1'
            }`}>
              LEER MÁS <span>→</span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default NoticiaCard;