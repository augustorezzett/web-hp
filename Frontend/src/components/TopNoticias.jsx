import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient"; 
import NoticiaCard from "./NoticiaCard";
import WidgetClima from "./WidgetClima";

const TopNoticias = ({ categoria = null, showTag = true }) => {
  const [items, setItems] = useState([]);
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        let query = supabase.from('articles').select('*');
        if (categoria) {
          query = query.eq('categoria', categoria.toUpperCase())
            .gt('orden_categoria', 0)
            .order('orden_categoria', { ascending: true })
            .limit(9);
        } else {
          query = query.gt('orden_home', 0)
            .order('orden_home', { ascending: true })
            .limit(9);
        }
        const { data: articlesData, error: articlesError } = await query;
        if (articlesError) throw articlesError;

        const { data: adsData } = await supabase
          .from('ads')
          .select('*')
          .eq('activo', true)
          .order('created_at', { ascending: false })
          .limit(4);

        setItems(articlesData || []);
        setAds(adsData || []);
      } catch (err) {
        console.error("Error cargando datos:", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [categoria]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 px-6 pt-6 pb-10">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={`bg-slate-100 animate-pulse rounded-4xl ${i === 0 ? 'lg:col-span-4 h-[450px]' : 'lg:col-span-2 h-96'}`}></div>
        ))}
      </div>
    );
  }

  const BloquePublicidad = ({ indicesAds }) => (
    <div className="lg:col-span-2 flex flex-col gap-4 h-full">
      {indicesAds.map(idx => ads[idx] && (
        <a 
          key={ads[idx].id} 
          href={ads[idx].link_url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex-1 block w-full h-48 rounded-2xl overflow-hidden border border-slate-100 hover:opacity-90 transition-opacity shadow-sm"
        >
          <img src={ads[idx].imagen_url} alt="Publicidad" className="w-full h-full object-cover" />
        </a>
      ))}
      {ads.length === 0 && (
        <div className="flex-1 w-full bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center font-black text-[10px] text-slate-300">
          PUBLICIDAD
        </div>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 px-6 pt-6 pb-10">
      
      {/* FILA 1 */}
      <div className="lg:col-span-4">
        <NoticiaCard noticia={items[0]} size="big" showTag={showTag} />
      </div>
      <div className="lg:col-span-2 flex flex-col gap-8">
        <div className="h-49"><WidgetClima /></div>
        <div className="flex-1">{items[1] && <NoticiaCard noticia={items[1]} showTag={showTag} />}</div>
      </div>

      {/* FILA 2: Publicidad Derecha */}
      {items[2] && <div className="lg:col-span-2"><NoticiaCard noticia={items[2]} showTag={showTag} /></div>}
      {items[3] && <div className="lg:col-span-2"><NoticiaCard noticia={items[3]} showTag={showTag} /></div>}
      <BloquePublicidad indicesAds={[0, 1]} />

      {/* FILA 3: Solo Noticias */}
      {items[4] && <div className="lg:col-span-2"><NoticiaCard noticia={items[4]} showTag={showTag} /></div>}
      {items[5] && <div className="lg:col-span-2"><NoticiaCard noticia={items[5]} showTag={showTag} /></div>}
      {items[6] && <div className="lg:col-span-2"><NoticiaCard noticia={items[6]} showTag={showTag} /></div>}

      {/* FILA 4: Publicidad Izquierda */}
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
  );
};

export default TopNoticias;