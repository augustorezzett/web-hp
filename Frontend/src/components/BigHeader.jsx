import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import logoHumor from '../assets/LOGO-HP.png';

const BigHeader = () => {
  const { pathname } = useLocation();
  
  // Detectar si estamos dentro de una noticia (ruta /:seccion/:slug)
  const esNoticia = /^\/[^/]+\/[^/]+\/?$/.test(pathname) &&
    !pathname.startsWith('/admin') &&
    !pathname.startsWith('/panel') &&
    !pathname.startsWith('/busqueda') &&
    !pathname.startsWith('/ultimas-noticias');

  const obtenerFechaActual = () => {
    const fecha = new Date();
    const opciones = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    return fecha.toLocaleDateString('es-AR', opciones);
  };

  return (
    <header className={`w-full bg-white transition-all duration-300 ${
      esNoticia ? 'pt-2 pb-1' : 'pt-4 pb-2'
    }`}>
      <div className="flex flex-col items-center justify-center">
        
        <Link to="/" className="cursor-pointer hover:opacity-90 transition-opacity">
          <img
            src={logoHumor}
            className={`w-auto hover:scale-105 transition-transform duration-500 ease-out drop-shadow-xl ${
              esNoticia ? 'h-12 md:h-14' : 'h-20 md:h-24'
            }`}
            alt="Logo HP"
          />
        </Link>

        <div className={`flex flex-col items-center ${esNoticia ? 'mt-1' : 'mt-2'}`}>
          <p className={`font-black text-slate-400 uppercase tracking-[0.3em] italic ${
            esNoticia ? 'text-[9px]' : 'text-[10px] md:text-[11px]'
          }`}>
            {obtenerFechaActual()}
          </p>
        </div>
        
      </div>
    </header>
  );
};

export default BigHeader;