import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import BannerPublicidad from './BannerPublicidad';

const RUTAS_CON_BANNER_HEADER = new Set(['/', '/noticias', '/memes', '/parana']);

const BannerHeader = () => {
  const { pathname } = useLocation();
  const [anuncio, setAnuncio] = useState(null);
  const [bannerRoto, setBannerRoto] = useState(false);
  const rotacionHeader = useRef({ inicializada: false, anuncioId: null });
  const esPublicacion = /^\/[^/]+\/[^/]+\/?$/.test(pathname);
  const mostrarBanner = RUTAS_CON_BANNER_HEADER.has(pathname) || esPublicacion;

  useEffect(() => {
    let vigente = true;

    const cargarBanner = async () => {
      setAnuncio(null);
      setBannerRoto(false);
      if (!mostrarBanner) return;

      const { data, error } = await supabase
        .from('ads')
        .select('*')
        .eq('ubicacion', 'header')
        .eq('es_banner', true)
        .eq('activo', true)
        .order('slot_index', { ascending: true });

      if (error) {
        console.error('Error al cargar el banner del encabezado:', error.message);
        return;
      }

      const bannersHeader = (data || [])
        .slice(0, 5);
      let banner = null;

      if (bannersHeader.length > 0) {
        let bannerHeader;
        if (rotacionHeader.current.inicializada) {
          bannerHeader = bannersHeader.find(
            ad => ad.id === rotacionHeader.current.anuncioId
          ) || bannersHeader[0];
        } else {
          const claveRotacion = 'banner-header-siguiente';
          let indice = 0;

          try {
            const indiceGuardado = Number(window.localStorage.getItem(claveRotacion));
            if (Number.isInteger(indiceGuardado) && indiceGuardado >= 0) {
              indice = indiceGuardado % bannersHeader.length;
            }
            window.localStorage.setItem(
              claveRotacion,
              String((indice + 1) % bannersHeader.length)
            );
          } catch (storageError) {
            console.warn('No se pudo guardar la rotación de banners:', storageError);
          }

          bannerHeader = bannersHeader[indice];
          rotacionHeader.current = {
            inicializada: true,
            anuncioId: bannerHeader.id
          };
        }

        banner = bannerHeader;
      }

      if (vigente) setAnuncio(banner);
    };

    cargarBanner();
    return () => {
      vigente = false;
    };
  }, [pathname, mostrarBanner]);

  if (!mostrarBanner) return null;

  return (
    <div className="w-full bg-slate-50 px-4 py-4">
      <BannerPublicidad
        anuncio={bannerRoto ? null : anuncio}
        alt="Publicidad del encabezado"
        onError={() => setBannerRoto(true)}
      />
    </div>
  );
};

export default BannerHeader;
