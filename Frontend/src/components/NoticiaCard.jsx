import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const NoticiaCard = ({ noticia, size = 'default', showTag = true, mobileCompact = false }) => {
  const isBig = size === 'big';
  const isLead = size === 'lead';
  const isSide = size === 'side';
  const isCompact = isLead || isSide || size === 'compact';
  const isPrimary = isBig || isLead;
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

    const elemento = cardRef.current;
    if (elemento) {
      observer.observe(elemento);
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
      if (elemento) observer.unobserve(elemento);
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
          isLead ? 'aspect-[3/2]' : isSide ? (mobileCompact ? 'aspect-[4/3] lg:aspect-video' : 'aspect-video') : isBig ? 'h-52 md:h-72' : 'aspect-[4/3]'
        }`}>
          {/* #8 — lazy loading + fetchpriority según tamaño de la card */}
          <img 
            src={noticia.imagen_url || 'https://via.placeholder.com/600x400'} 
            alt={noticia.titulo}
            loading={isPrimary ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={isPrimary ? 'high' : 'low'}
            className="object-cover w-full h-full transition-transform duration-700 ease-in-out md:group-hover:scale-110"
          />

          {/* Fundido corto al pie de la foto: la imagen conserva su borde y su opacidad */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white via-white/25 to-transparent"
            aria-hidden="true"
          />
          {showTag && noticia.categoria && (
            <span className="absolute top-3 left-3 md:top-4 md:left-4 bg-[#D82727] text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-lg z-10">
              {noticia.categoria}
            </span>
          )}
        </div>

        {/* Contenido Container */}
        <div className={`flex flex-col grow ${
          isCompact
            ? `px-3 md:px-4 py-2 ${isLead ? 'pb-4 md:pb-5' : ''}`
            : 'px-4 md:px-5 py-3'
        } ${isBig ? 'lg:p-6' : ''}`}>
          
          <h3 className={`font-black leading-tight transition-colors duration-300 wrap-break-word text-left text-slate-800 md:group-hover:text-[#1860FA] ${
            isCompact ? 'mb-1' : 'mb-2'
          } ${
            isLead ? 'text-2xl md:text-[2rem]' : isSide ? (mobileCompact ? 'text-base md:text-lg lg:text-base' : 'text-sm md:text-base') : isBig ? 'text-xl md:text-2xl' : 'text-base md:text-lg'
          }`}>
            {noticia.titulo}
          </h3>
          
          {!isCompact && (
            <div className="grow">
              <p className="text-slate-500 text-xs md:text-sm leading-relaxed text-left line-clamp-3 overflow-hidden wrap-break-word">
                {noticia.subtitulo || "Sin subtítulo disponible"}
              </p>
            </div>
          )}

          {isCompact && <div className="grow min-h-4" aria-hidden="true" />}
          
          {/* Footer */}
          <div className={`flex items-center justify-between ${
            isCompact
              ? `mt-auto mx-2 border-t border-slate-50 ${isLead ? 'pt-3 md:mx-4' : 'pt-1 md:mx-3'}`
              : 'mt-auto pt-3 border-t border-slate-50'
          }`}>
            <span className={`font-bold text-slate-400 uppercase ${
              isLead ? 'text-xs md:text-sm' : isCompact ? 'text-[9px]' : 'text-[10px]'
            }`}>
              {noticia.fecha_creacion || noticia.created_at ? new Date(noticia.fecha_creacion || noticia.created_at).toLocaleDateString() : 'Reciente'}
            </span>
            
            <div className={`text-[#1860FA] font-black flex items-center gap-1 transition-all duration-300 ${
              isLead ? 'text-xs md:text-sm' : isCompact ? 'text-[10px]' : 'text-xs'
            } ${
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