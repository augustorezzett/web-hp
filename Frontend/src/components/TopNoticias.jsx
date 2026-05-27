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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 px-6 pt-6 pb-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={`bg-slate-100 animate-pulse rounded-4xl ${i === 0 ? 'lg:col-span-4 h-[450px]' : 'lg:col-span-2 h-96'}`}></div>
        ))}
      </div>
    );
  }

  const BloquePublicidad = ({ indicesAds }) => (
    <div className="lg:col-span-2 flex flex-col gap-6">
      {indicesAds.map(idx => {
        if (!ads[idx] || brokenAds[idx]) {
          return (
            <div 
              key={`empty-${idx}`} 
              className="w-full h-[280px] shrink-0 bg-transparent"
            ></div>
          );
        }

        return (
          <a 
            key={ads[idx].id} 
            href={ads[idx].link_url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="block w-full h-[280px] shrink-0 rounded-2xl overflow-hidden border border-slate-100 hover:opacity-90 transition-opacity shadow-sm bg-slate-50"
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
      {/* WIDGET CLIMA MÓVIL: Filtrado con !categoria para que solo salga en el Home celular */}
      {!categoria && (
        <div className="block lg:hidden px-6 pt-6 -mb-2">
          <div className="h-49"><WidgetClima /></div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 px-6 pt-6 pb-2">
        
        {/* FILA 1 */}
        <div className="lg:col-span-4">
          {items[0] && <NoticiaCard noticia={items[0]} size="big" showTag={showTag} />}
        </div>
        <div className="lg:col-span-2 flex flex-col gap-8">
          {/* WIDGET CLIMA DESKTOP: Sin filtros, siempre activo en PC (comportamiento original restaurado) */}
          <div className="hidden lg:block h-49"><WidgetClima /></div>
          <div className="flex-1">{items[1] && <NoticiaCard noticia={items[1]} showTag={showTag} />}</div>
        </div>

        {/* FILA 2: Publicidad Derecha (Slots 0 y 1) */}
        {items[2] && <div className="lg:col-span-2"><NoticiaCard noticia={items[2]} showTag={showTag} /></div>}
        {items[3] && <div className="lg:col-span-2"><NoticiaCard noticia={items[3]} showTag={showTag} /></div>}
        <BloquePublicidad indicesAds={[0, 1]} />

        {/* FILA 3: Solo Noticias */}
        {items[4] && <div className="lg:col-span-2"><NoticiaCard noticia={items[4]} showTag={showTag} /></div>}
        {items[5] && <div className="lg:col-span-2"><NoticiaCard noticia={items[5]} showTag={showTag} /></div>}
        {items[6] && <div className="lg:col-span-2"><NoticiaCard noticia={items[6]} showTag={showTag} /></div>}

        {/* FILA 4: Publicidad Izquierda (Slots 2 y 3) */}
        <BloquePublicidad indicesAds={[2, 3]} />
        {items[7] && <div className="lg:col-span-2"><NoticiaCard noticia={items[7]} showTag={showTag} /></div>}
        {items[8] && <div className="lg:col-span-2"><NoticiaCard noticia={items[8]} showTag={showTag} /></div>}

        {/* RESTO */}
        {items.slice(9).map((noticia) => (
          <div key={noticia.id} className="lg:col-span-2">
            <NoticiaCard noticia={noticia} showTag={showTag} />
          </div>
        ))}
      </div>
    </>
  );
};

export default TopNoticias;