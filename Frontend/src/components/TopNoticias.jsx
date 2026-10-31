import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient"; 
import { COLUMNAS_TARJETA } from "../lib/consultas";
import { obtenerAnuncios } from "../lib/anuncios";
import NoticiaCard from "./NoticiaCard";
import WidgetClima from "./WidgetClima";

const shuffleArray = (array) => {
  let shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const TopNoticias = ({ categoria = null, showTag = true }) => {
  const [items, setItems] = useState([]);
  const [ads, setAds] = useState({}); 
  const [brokenAds, setBrokenAds] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        let queryNoticias = supabase.from('articles').select(COLUMNAS_TARJETA);
        const adUbicacion = categoria ? categoria.toLowerCase() : 'home';

        if (categoria) {
          queryNoticias = queryNoticias.eq('categoria', categoria.toUpperCase())
            .gt('orden_categoria', 0)
            .order('orden_categoria', { ascending: true })
            .limit(11);
        } else {
          queryNoticias = queryNoticias.gt('orden_home', 0)
            .order('orden_home', { ascending: true })
            .limit(11);
        }
        
        const [resNoticias, resAds, resConfig] = await Promise.all([
          queryNoticias,
          obtenerAnuncios({ ubicacion: adUbicacion, esBanner: false }),
          supabase.from('ad_config')
            .select('aleatorio')
            .eq('ubicacion', adUbicacion)
            .maybeSingle()
        ]);

        if (resNoticias.error) throw resNoticias.error;

        const isRandom = resConfig.data?.aleatorio || false;
        const adsMap = {};
        
        if (resAds.data) {
          let regularAds = resAds.data;
          const occupiedSlots = regularAds.map(ad => Number(ad.slot_index));
          
          if (isRandom) {
            regularAds = shuffleArray(regularAds);
          }

          regularAds.forEach((ad, i) => {
            const targetSlot = isRandom ? occupiedSlots[i] : Number(ad.slot_index);
            adsMap[targetSlot] = ad;
          });
        }

        setItems(resNoticias.data || []);
        setAds(adsMap);
        setBrokenAds({});
      } catch (err) {
        console.error("Error cargando datos:", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [categoria]);

  const handleImageError = (idx) => {
    setBrokenAds(prev => ({ ...prev, [idx]: true }));
  };

  const homeCardClass = 'lg:h-[420px]';

  if (loading) {
    return (
      <div className="px-6 pt-6 pb-2">
        {categoria ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-slate-100 animate-pulse rounded-4xl h-[420px]"></div>
            <div className="flex flex-col gap-6">
              <div className="bg-slate-100 animate-pulse rounded-4xl h-48"></div>
              <div className="bg-slate-100 animate-pulse rounded-4xl h-48"></div>
            </div>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-slate-100 animate-pulse rounded-4xl h-64"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-100 animate-pulse rounded-4xl aspect-[3/2]"></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-slate-100 animate-pulse rounded-4xl aspect-[3/2]"></div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const BloquePublicidad = ({ indicesAds }) => (
    <div className="flex flex-col gap-6">
      {indicesAds.map(idx => {
        if (!ads[idx] || brokenAds[idx]) {
          return (
            <div 
              key={`empty-${idx}`} 
              className="w-full h-[260px] shrink-0 bg-transparent"
            ></div>
          );
        }
        return (
          <a 
            key={ads[idx].id} 
            href={ads[idx].link_url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="block w-full h-[260px] shrink-0 rounded-2xl overflow-hidden border border-slate-100 hover:opacity-90 transition-opacity shadow-sm bg-slate-50"
          >
            <img 
              src={ads[idx].imagen_url} 
              alt={`Publicidad Slot ${idx + 1}`} 
              className="w-full h-full object-cover"
              onError={() => handleImageError(idx)}
            />
          </a>
        );
      })}
    </div>
  );

  return (
    <>
      {!categoria && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 px-4 pt-6 pb-2">
          <div>
            {items[0] && <NoticiaCard noticia={items[0]} size="lead" showTag={showTag} />}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {items.slice(1, 5).map((noticia) => (
              <div key={noticia.id}>
                <NoticiaCard noticia={noticia} size="side" showTag={showTag} mobileCompact />
              </div>
            ))}
          </div>
        </div>
      )}

      {categoria && (
        <div className="hidden lg:grid grid-cols-1 lg:grid-cols-2 gap-3.5 px-6 pt-6 pb-2">
          <div>
            {items[0] && <NoticiaCard noticia={items[0]} size="lead" showTag={showTag} />}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {items.slice(1, 5).map((noticia) => (
              <div key={noticia.id}>
                <NoticiaCard noticia={noticia} size="side" showTag={showTag} mobileCompact />
              </div>
            ))}
          </div>
        </div>
      )}

      {categoria && (
        <div className="grid grid-cols-1 gap-4 px-4 pt-6 pb-2 lg:hidden">
          <div>
            {items[0] && <NoticiaCard noticia={items[0]} size="lead" showTag={showTag} />}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {items.slice(1, 5).map((noticia) => (
              <div key={noticia.id}>
                <NoticiaCard noticia={noticia} size="side" showTag={showTag} mobileCompact />
              </div>
            ))}
          </div>
          <BloquePublicidad indicesAds={[0, 1]} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {items.slice(5, 9).map((noticia) => (
              <div key={noticia.id}>
                <NoticiaCard noticia={noticia} size="compact" showTag={showTag} />
              </div>
            ))}
          </div>
          <BloquePublicidad indicesAds={[2, 3]} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {items.slice(9, 11).map((noticia) => (
              <div key={noticia.id}>
                <NoticiaCard noticia={noticia} size="compact" showTag={showTag} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={`${categoria ? 'hidden lg:grid' : 'grid'} grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${
        categoria ? 'gap-6' : 'gap-4'
      } ${categoria ? 'px-6' : 'px-4'} pt-6 pb-2`}>

        {!categoria && (
          <div className="col-span-full grid grid-cols-1 gap-4 lg:hidden">
            <BloquePublicidad indicesAds={[0, 1]} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {items.slice(5, 9).map((noticia) => (
                <div key={noticia.id}>
                  <NoticiaCard noticia={noticia} size="compact" showTag={showTag} />
                </div>
              ))}
            </div>
            <BloquePublicidad indicesAds={[2, 3]} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {items.slice(9, 11).map((noticia) => (
                <div key={noticia.id}>
                  <NoticiaCard noticia={noticia} size="compact" showTag={showTag} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Home: noticias a la izquierda y publicidades apiladas a la derecha. */}
        {!categoria && (
          <div className="col-span-full hidden lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:auto-rows-[420px]">
              {items.slice(5, 11).map((noticia) => (
                <div key={noticia.id} className={homeCardClass}>
                  <NoticiaCard noticia={noticia} size="compact" showTag={showTag} />
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-6">
              <div className="h-[150px]">
                <WidgetClima compact />
              </div>
              <BloquePublicidad indicesAds={[0, 1, 2, 3]} />
            </div>
          </div>
        )}

        {categoria && (
          <div className="col-span-full hidden lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)] gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:auto-rows-[420px]">
              {items.slice(5, 9).map((noticia) => (
                <div key={noticia.id} className={homeCardClass}>
                  <NoticiaCard noticia={noticia} size="compact" showTag={showTag} />
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-6">
              <div className="h-[150px]">
                <WidgetClima compact />
              </div>
              <BloquePublicidad indicesAds={[0, 1, 2, 3]} />
            </div>
          </div>
        )}

        
        {/* RESTO */}
        {items.slice(categoria ? 9 : 11).map((noticia) => (
          <div key={noticia.id}>
            <NoticiaCard noticia={noticia} size={categoria ? 'default' : 'compact'} showTag={showTag} />
          </div>
        ))}
      </div>
    </>
  );
};

export default TopNoticias;