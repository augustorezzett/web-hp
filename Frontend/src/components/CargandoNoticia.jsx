import React from 'react';
import logoHumor from '../assets/LOGO-HPs.png';

// Pantalla de espera del detalle de la nota: reemplaza el texto "CARGANDO..."
// El anillo gira alrededor del isotipo, que late suavemente en el centro.
const CargandoNoticia = () => (
  <div
    role="status"
    aria-live="polite"
    className="flex flex-col items-center justify-center py-16 min-h-[60vh] md:min-h-[65vh]"
  >
    <div className="relative flex items-center justify-center h-32 w-32 md:h-40 md:w-40">
      <span className="absolute inset-0 rounded-full border-[3px] border-slate-100 border-t-[#D82727] animate-spin motion-reduce:animate-none"></span>
      <img
        src={logoHumor}
        alt=""
        aria-hidden="true"
        className="h-20 w-20 md:h-24 md:w-24 object-contain animate-latido motion-reduce:animate-none"
      />
    </div>

    <span className="sr-only">Cargando la noticia</span>
  </div>
);

export default CargandoNoticia;
