import React from 'react';
import { Link } from 'react-router-dom'; 
import logoHumor from '../assets/LOGO-HP.png';

const BigHeader = () => {
  // Función para obtener la fecha formateada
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
    <header className="w-full bg-white pt-8 pb-4">
      <div className="flex flex-col items-center justify-center">
        
        <Link to="/" className="cursor-pointer hover:opacity-90 transition-opacity">
          <img
            src={logoHumor}
            className="h-20 md:h-28 w-auto hover:scale-105 transition-transform duration-500 ease-out drop-shadow-xl"
            alt="Logo HP"
          />
        </Link>

       
        <div className="mt-4 flex flex-col items-center">
         
          <p className="text-[10px] md:text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] italic">
            {obtenerFechaActual()}
          </p>
        </div>
        
      </div>
    </header>
  );
};

export default BigHeader;