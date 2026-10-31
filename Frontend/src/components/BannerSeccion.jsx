import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import BannerPublicidad from './BannerPublicidad';

const BannerSeccion = ({ ubicacion, estiloHome = false }) => {
  const [anuncio, setAnuncio] = useState(null);
  const [bannerRoto, setBannerRoto] = useState(false);
  const rotacionesPorUbicacion = useRef({});

  useEffect(() => {
    let vigente = true;

    const cargarBanner = async () => {
      setAnuncio(null);
      setBannerRoto(false);

      const { data, error } = await supabase
        .from('ads')
        .select('*')
        .eq('ubicacion', ubicacion)
        .eq('es_banner', true)
        .eq('activo', true)
        .order('slot_index', { ascending: true })
        .limit(5);

      if (error) {
        console.error(`Error al cargar el banner de ${ubicacion}:`, error.message);
        return;
      }

      const banners = data || [];
      if (!banners.length) {
        if (vigente) setAnuncio(null);
        return;
      }

      let banner;
      const rotacionActual = rotacionesPorUbicacion.current[ubicacion];
      if (rotacionActual) {
        banner = banners.find(ad => ad.id === rotacionActual.anuncioId) || banners[0];
      } else {
        const claveRotacion = `banner-seccion-siguiente-${ubicacion}`;
        let indice = 0;

        try {
          const indiceGuardado = Number(window.localStorage.getItem(claveRotacion));
          if (Number.isInteger(indiceGuardado) && indiceGuardado >= 0) {
            indice = indiceGuardado % banners.length;
          }
          window.localStorage.setItem(claveRotacion, String((indice + 1) % banners.length));
        } catch (storageError) {
          console.warn(`No se pudo guardar la rotación de banners de ${ubicacion}:`, storageError);
        }

        banner = banners[indice];
        rotacionesPorUbicacion.current[ubicacion] = { anuncioId: banner.id };
      }

      if (vigente) setAnuncio(banner);
    };

    cargarBanner();
    return () => {
      vigente = false;
    };
  }, [ubicacion]);

  const banner = anuncio && !bannerRoto ? (
    <BannerPublicidad
      anuncio={anuncio}
      alt={`Publicidad ${ubicacion}`}
      onError={() => setBannerRoto(true)}
      imageClassName={estiloHome ? 'drop-shadow-lg' : ''}
      mobileEnlarge={estiloHome}
    />
  ) : null;

  if (estiloHome) {
    return (
      <div className="max-w-7xl mx-auto px-3 sm:px-6 mt-3 sm:mt-6 animate-fade-in-up">
        {banner ? (
          <div className="w-full h-12 sm:h-28 bg-gradient-to-r from-[#1860FA] to-[#D82727] rounded-xl flex items-center justify-center overflow-hidden shadow-inner hover:shadow-md transition-shadow duration-300">
            {banner}
          </div>
        ) : (
          <div className="w-full h-12 sm:h-28 bg-transparent"></div>
        )}
      </div>
    );
  }

  if (!banner) return null;

  return (
    <div className="w-full px-6 py-6">
      {banner}
    </div>
  );
};

export default BannerSeccion;
