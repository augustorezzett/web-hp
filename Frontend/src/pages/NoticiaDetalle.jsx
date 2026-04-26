import React from 'react';
import { useParams, Link } from 'react-router-dom';

const NoticiaDetalle = () => {
  const { id } = useParams();

  // NOTA: Esto luego vendrá de Supabase usando el ID
  const noticiaEjemplo = {
    titulo: "Mural en la Costanera: La nueva atracción de Paraná",
    categoria: "CIUDAD",
    fecha: "4 de Abril, 2026",
    imagen: "https://images.unsplash.com/photo-1517487881594-2787fef5ebf7?w=1200",
    contenido: `
      La ciudad de Paraná sumó una nueva obra de arte urbano que ya se volvió viral. 
      Ubicado en la zona de la Costanera, el mural rinde homenaje a las tradiciones locales, 
      el río y nuestra gente. 
      
      Cientos de paranaenses y turistas se acercaron este fin de semana para sacarse fotos 
      y compartir la obra en redes sociales. Los artistas responsables mencionaron que 
      buscaban capturar la esencia de la capital entrerriana en colores vibrantes.
    `
  };

  return (
    <article className="w-full max-w-4xl mx-auto px-6 py-12 animate-fade-in-up">
      
    
      <Link 
        to="/" 
        className="group flex items-center gap-2 text-[#1860FA] font-black text-[10px] tracking-[0.3em] uppercase mb-10 hover:translate-x-[-4px] transition-transform duration-300"
      >
        <span>←</span> VOLVER AL INICIO
      </Link>

      
      <header className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <span className="bg-[#D82727] text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-lg shadow-red-500/20">
            {noticiaEjemplo.categoria}
          </span>
          <span className="h-[1px] grow bg-slate-100"></span>
        </div>

        <h1 className="text-4xl md:text-7xl font-black text-slate-800 tracking-tighter italic leading-[0.9] mb-8">
          {noticiaEjemplo.titulo}
        </h1>

        <div className="flex items-center gap-4 text-slate-400 font-bold text-[11px] uppercase tracking-widest">
          <span>{noticiaEjemplo.fecha}</span>
          <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
          <span>Por Humor Paranaense</span>
        </div>
      </header>


      <div className="relative group mb-16">
        <img 
          src={noticiaEjemplo.imagen} 
          className="w-full aspect-video object-cover rounded-[2.5rem] shadow-2xl relative z-10"
          alt={noticiaEjemplo.titulo}
        />
        <div className="absolute inset-0 bg-[#1860FA]/10 blur-3xl rounded-[2.5rem] scale-95 opacity-50"></div>
      </div>

 
      <div className="max-w-2xl mx-auto">
        <div className="prose prose-slate prose-lg">
          <p className="text-xl md:text-2xl text-slate-600 font-medium leading-relaxed italic mb-10 border-l-4 border-[#D82727] pl-6">
            "Una obra gigante que rinde homenaje a las costumbres locales y ya es furor en redes sociales."
          </p>
          
          <div className="text-slate-700 leading-loose space-y-8 text-lg font-normal">
            {noticiaEjemplo.contenido.split('\n').map((parrafo, index) => (
              <p key={index}>{parrafo.trim()}</p>
            ))}
          </div>
        </div>

    
        <div className="mt-20 pt-10 border-t border-slate-100 flex flex-col items-center gap-6">
           <div className="h-1.5 w-12 bg-[#1860FA] rounded-full"></div>
           <p className="text-slate-300 font-black text-[10px] tracking-[0.5em] uppercase">Fin de la nota</p>
        </div>
      </div>
    </article>
  );
};

export default NoticiaDetalle;