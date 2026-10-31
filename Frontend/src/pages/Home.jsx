import React from 'react';
import TopNoticias from '../components/TopNoticias.jsx'; 
import BannerSeccion from '../components/BannerSeccion.jsx';
import MasActualidad from '../components/MasActualidad.jsx';
import BotonSubir from '../components/BotonSubir.jsx';

const Home = () => {
  return (
    <>
      <div>
        <section className="bg-slate-50 border-b border-slate-100 pb-6">
          <div className="max-w-[1440px] mx-auto pt-0">
             <TopNoticias /> 
          </div>
          <BannerSeccion ubicacion="home" estiloHome />
        </section>

        <MasActualidad />
      </div>

      <BotonSubir />
    </>
  );
};

export default Home;