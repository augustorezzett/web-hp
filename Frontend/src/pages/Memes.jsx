import React from 'react';
import TopNoticias from "../components/TopNoticias"; 
import BannerSeccion from '../components/BannerSeccion';
import MasActualidad from '../components/MasActualidad';

const Memes = () => {
  return (
    <div className="w-full max-w-7xl mx-auto px-6 pt-10 animate-fade-in-up">
      
     
      <div className="w-full flex justify-center mb-1">
        <div className="inline-flex flex-col items-center">
          <div className="text-2xl font-black text-slate-800 uppercase tracking-[0.1em] leading-none">
            MEMES
          </div>
          <div className="h-[3px] w-full bg-gradient-to-r from-[#1860FA] to-[#D82727] rounded-full mt-2"></div>
        </div>
      </div>

      <BannerSeccion ubicacion="memes" />
      <TopNoticias categoria="memes" showTag={false} />
      <MasActualidad categoria="memes" showTag={false} />
    </div>
  );
};

export default Memes;