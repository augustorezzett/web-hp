import React, { useState, useEffect } from 'react';
import TopNoticias from "../components/TopNoticias";

const Noticias = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <div className="w-full max-w-7xl mx-auto animate-fade-in-up">
        {/* Aquí solo cargamos las noticias de la categoría 'noticias' */}
        <TopNoticias categoria="noticias" showTag={false} />
      </div>

      <button
        onClick={scrollToTop}
        className={`fixed bottom-8 right-6 md:right-10 xl:right-16 z-50 flex items-center justify-center w-12 h-12 rounded-full bg-[#1860FA] text-white shadow-xl transition-all duration-300 hover:scale-110 cursor-pointer ${
          showScrollTop 
            ? 'opacity-60 hover:opacity-100 translate-y-0 scale-100' 
            : 'opacity-0 translate-y-4 scale-75 pointer-events-none'
        }`}
        title="Volver arriba"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>
    </>
  );
};

export default Noticias;