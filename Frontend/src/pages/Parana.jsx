import React from 'react';
import TopNoticias from "../components/TopNoticias"; 

const Parana = () => {
  return (
    <div className="w-full max-w-7xl mx-auto px-6 pt-10 animate-fade-in-up">
      
      {/* Título unificado */}
      <div className="w-full flex justify-center mb-1">
        <div className="inline-flex flex-col items-center">
          <div className="text-2xl font-black text-slate-800 uppercase tracking-[0.1em] leading-none">
            PARANÁ
          </div>
          <div className="h-[3px] w-full bg-gradient-to-r from-[#1860FA] to-[#D82727] rounded-full mt-2"></div>
        </div>
      </div>

      <TopNoticias categoria="parana" showTag={false} />
    </div>
  );
};

export default Parana;