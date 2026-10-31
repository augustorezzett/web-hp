import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import BannerPublicidad from './BannerPublicidad';
import NoticiaCard from './NoticiaCard';
import SkeletonCard from './SkeletonCard';

const MasActualidad = ({ categoria = null, showTag = true }) => {
  const [noticias, setNoticias] = useState([]);
  const [banners, setBanners] = useState([]);
  const [columnas, setColumnas] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let vigente = true;

    const cargarDatos = async () => {
      setLoading(true);
      setError(null);
      const esHome = !categoria;
      const ubicacion = `${categoria ? categoria.toLowerCase() : 'home'}_actualidad`;
      try {
        let queryNoticias = supabase
          .from('articles')
          .select('*')
          .eq(esHome ? 'orden_home' : 'orden_categoria', 0)
          .order('id', { ascending: false })
          .limit(30);

        if (categoria) {
          queryNoticias = queryNoticias.eq('categoria', categoria.toUpperCase());
        }

        const [resNoticias, resBanners] = await Promise.all([
          queryNoticias,
          supabase
            .from('ads')
            .select('*')
            .eq('ubicacion', ubicacion)
            .eq('es_banner', true)
            .eq('activo', true)
            .order('slot_index', { ascending: true })
            .limit(5)
        ]);

        if (!vigente) return;
        if (resNoticias.error || resBanners.error) {
          throw resNoticias.error || resBanners.error;
        }
        setNoticias(resNoticias.data || []);
        setBanners(resBanners.data || []);
      } catch (cargaError) {
        if (!vigente) return;
        console.error(`Error al cargar Más Actualidad (${ubicacion}):`, cargaError.message);
        setError('No se pudo cargar esta sección.');
      } finally {
        if (vigente) setLoading(false);
      }
    };

    cargarDatos();
    return () => {
      vigente = false;
    };
  }, [categoria, recarga]);

  useEffect(() => {
    const actualizarColumnas = () => {
      if (window.innerWidth >= 1024) {
        setColumnas(3);
      } else if (window.innerWidth >= 768) {
        setColumnas(2);
      } else {
        setColumnas(1);
      }
    };

    actualizarColumnas();
    window.addEventListener('resize', actualizarColumnas);
    return () => window.removeEventListener('resize', actualizarColumnas);
  }, []);

  const reintentar = () => {
    setRecarga((actual) => actual + 1);
  };

  const contenido = (() => {
    if (loading) {
      return (
        <>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </>
      );
    }

    if (error) {
      return (
        <div className="col-span-full py-10 text-center">
          <p className="font-bold text-[#D82727]">{error}</p>
          <button onClick={reintentar} className="mt-3 text-slate-600 underline">
            Reintentar
          </button>
        </div>
      );
    }

    const limiteNoticias = banners.length > 0
      ? Math.max(12, banners.length * columnas * 2)
      : 12;
    const tarjetas = noticias.slice(0, limiteNoticias);
    let bannerIndex = 0;
    const elementos = [];

    tarjetas.forEach((noticia, index) => {
      elementos.push(
        <div key={`noticia-${noticia.id}`} className="lg:h-[420px]">
          <NoticiaCard noticia={noticia} size="compact" showTag={showTag} />
        </div>
      );

      if ((index + 1) % (columnas * 2) === 0 && bannerIndex < banners.length) {
        const banner = banners[bannerIndex];
        bannerIndex += 1;
        elementos.push(
          <div key={`banner-${banner.id}`} className="col-span-full">
            <div className="flex h-12 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-r from-[#1860FA] to-[#D82727] shadow-inner sm:h-28">
              <BannerPublicidad
                anuncio={banner}
                alt={`Banner de Más Actualidad ${bannerIndex}`}
                mobileEnlarge
              />
            </div>
          </div>
        );
      }
    });

    return elementos;
  })();

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-10 animate-fade-in-up md:px-6">
      <div className="mb-8 flex items-center">
        <div className="relative mr-4 flex">
          <span className="h-3 w-3 animate-[pulseColor_3s_infinite] rounded-full bg-[#D82727]"></span>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D82727] opacity-75"></span>
        </div>
        <h3 className="text-lg font-bold uppercase tracking-tighter text-slate-800 md:text-xl">
          Más Actualidad
        </h3>
      </div>

      <style>{`
        @keyframes pulseColor {
          0%, 100% { background-color: #D82727; }
          50% { background-color: #1860FA; }
        }
      `}</style>

      <div className="grid grid-cols-1 gap-x-4 gap-y-3.5 md:grid-cols-2 lg:grid-cols-3">
        {contenido}
      </div>
    </section>
  );
};

export default MasActualidad;
