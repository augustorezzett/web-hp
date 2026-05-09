import React from 'react';
import { Link } from 'react-router-dom'; 
import logoHumor from '../assets/LOGO-HP.png';

const BigHeader = () => {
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
    // Reducción de padding: pt-4 y pb-2
    <header className="w-full bg-white pt-4 pb-2">
      <div className="flex flex-col items-center justify-center">
        
        <Link to="/" className="cursor-pointer hover:opacity-90 transition-opacity">
          <img
            src={logoHumor}
            // Reducción del logo en escritorio a h-24
            className="h-20 md:h-24 w-auto hover:scale-105 transition-transform duration-500 ease-out drop-shadow-xl"
            alt="Logo HP"
          />
        </Link>

        {/* Reducción del margen superior a mt-2 */}
        <div className="mt-2 flex flex-col items-center">
          <p className="text-[10px] md:text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] italic">
            {obtenerFechaActual()}
          </p>
        </div>
        
      </div>
    </header>
  );
};

export default BigHeader;