import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient"; 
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
        let queryNoticias = supabase.from('articles').select('*');
        const adUbicacion = categoria ? categoria.toLowerCase() : 'home';

        if (categoria) {
          queryNoticias = queryNoticias.eq('categoria', categoria.toUpperCase())
            .gt('orden_categoria', 0)
            .order('orden_categoria', { ascending: true })
            .limit(9);
        } else {
          queryNoticias = queryNoticias.gt('orden_home', 0)
            .order('orden_home', { ascending: true })
            .limit(9);
        }
        
        const [resNoticias, resAds, resConfig] = await Promise.all([
          queryNoticias,
          supabase.from('ads')
            .select('*')
            .eq('activo', true)
            .eq('ubicacion', adUbicacion)
            .eq('es_banner', false),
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

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 px-6 pt-6 pb-2">
        <div className="lg:col-span-2 bg-slate-100 animate-pulse rounded-4xl h-[420px]"></div>
        <div className="flex flex-col gap-6">
          <div className="bg-slate-100 animate-pulse rounded-4xl h-48"></div>
          <div className="bg-slate-100 animate-pulse rounded-4xl h-48"></div>
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-slate-100 animate-pulse rounded-4xl h-64"></div>
        ))}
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
      {/* WIDGET CLIMA MÓVIL — solo en home, antes del grid */}
      {!categoria && (
        <div className="block lg:hidden px-6 pt-6 -mb-2">
          <div className="h-44"><WidgetClima /></div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 px-6 pt-6 pb-2">

        {/* ── FILA 1 ──
            Card 1 ocupa 2 columnas (grande)
            Columna derecha: Card 2 arriba + Card 3 abajo */}
        <div className="lg:col-span-2 row-span-1">
          {items[0] && <NoticiaCard noticia={items[0]} size="big" showTag={showTag} />}
        </div>
        <div className="flex flex-col gap-6">
          <div className="flex-1">{items[1] && <NoticiaCard noticia={items[1]} showTag={showTag} />}</div>
          <div className="flex-1">{items[2] && <NoticiaCard noticia={items[2]} showTag={showTag} />}</div>
        </div>

        {/* ── FILA 2 ──
            Card 4 + Card 5 + Widget Clima (posición de Card 6) */}
        {items[3] && <div><NoticiaCard noticia={items[3]} showTag={showTag} /></div>}
        {items[4] && <div><NoticiaCard noticia={items[4]} showTag={showTag} /></div>}
        {/* Widget Clima desktop — en lugar de la card 6 */}
        <div className="hidden lg:block h-full">
          <div className="h-full min-h-[260px]"><WidgetClima /></div>
        </div>

        {/* ── FILA 3: Publicidad derecha (Slots 0 y 1) ── */}
        {items[5] && <div><NoticiaCard noticia={items[5]} showTag={showTag} /></div>}
        {items[6] && <div><NoticiaCard noticia={items[6]} showTag={showTag} /></div>}
        <BloquePublicidad indicesAds={[0, 1]} />

        {/* ── FILA 4: Publicidad izquierda (Slots 2 y 3) ── */}
        <BloquePublicidad indicesAds={[2, 3]} />
        {items[7] && <div><NoticiaCard noticia={items[7]} showTag={showTag} /></div>}
        {items[8] && <div><NoticiaCard noticia={items[8]} showTag={showTag} /></div>}

        
        {/* RESTO */}
        {items.slice(9).map((noticia) => (
          <div key={noticia.id}>
            <NoticiaCard noticia={noticia} showTag={showTag} />
          </div>
        ))}
      </div>
    </>
  );
};

export default TopNoticias;