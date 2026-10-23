import React from 'react';
import { Link } from 'react-router-dom';

// #11 — Página 404 global para rutas que no existen
const NotFound = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-6 py-20 animate-fade-in-up">
      <span className="text-8xl mb-6">🗞️</span>
      
      <p className="text-[11px] font-black text-[#D82727] uppercase tracking-[0.4em] mb-3">
        Error 404
      </p>
      
      <h1 className="text-4xl md:text-5xl font-black text-slate-800 tracking-tighter mb-4 leading-tight">
        Página no encontrada
      </h1>
      
      <p className="text-slate-400 font-medium text-base mb-10 max-w-sm">
        La dirección que buscás no existe o fue movida a otro lugar.
      </p>
      
      <div className="flex flex-col sm:flex-row gap-4">
        <Link 
          to="/" 
          className="bg-[#1860FA] text-white font-black px-8 py-4 rounded-2xl hover:bg-blue-700 transition-all shadow-lg hover:-translate-y-1 hover:shadow-xl"
        >
          Ir al inicio
        </Link>
        <Link 
          to="/ultimas-noticias" 
          className="bg-slate-100 text-slate-700 font-black px-8 py-4 rounded-2xl hover:bg-slate-200 transition-all"
        >
          Últimas noticias
        </Link>
      </div>
    </div>
  );
};

export default NotFound;