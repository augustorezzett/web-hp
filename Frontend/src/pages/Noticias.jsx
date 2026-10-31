import React from 'react';
import TopNoticias from "../components/TopNoticias";
import BannerSeccion from '../components/BannerSeccion';
import MasActualidad from '../components/MasActualidad';
import BotonSubir from '../components/BotonSubir';

const Noticias = () => {
  return (
    <>
      {/* pt-10 para mantenerlo visible bajo el navbar */}
      <div className="w-full max-w-7xl mx-auto px-6 pt-10 animate-fade-in-up">
        
        {/* mb-1 reduce el espacio al mínimo técnico */}
        <div className="w-full flex justify-center mb-1">
          <div className="inline-flex flex-col items-center">
            
            {/* Texto grande (2xl) */}
            <div className="text-2xl font-black text-slate-800 uppercase tracking-[0.1em] leading-none">
              NOTICIAS
            </div>
            
            {/* Línea degradada pegada */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#1860FA] to-[#D82727] rounded-full mt-2"></div>
          </div>
        </div>

        <BannerSeccion ubicacion="noticias" />
        <TopNoticias categoria="noticias" showTag={false} />
        <MasActualidad categoria="noticias" showTag={false} />
      </div>

      <BotonSubir />
    </>
  );
};

export default Noticias;