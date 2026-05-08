import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient"; 
import NoticiaCard from "./NoticiaCard";
import WidgetClima from "./WidgetClima";

const TopNoticias = ({ categoria = null, showTag = true }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTop8 = async () => {
      setLoading(true);
      try {
        let query = supabase.from('articles').select('*');
        
        if (categoria) {
          query = query
            .eq('categoria', categoria.toUpperCase())
            .gt('orden_categoria', 0)
            .order('orden_categoria', { ascending: true })
            .limit(8);
        } else {
          query = query
            .gt('orden_home', 0)
            .order('orden_home', { ascending: true })
            .limit(8);
        }

        const { data, error } = await query;
        if (error) throw error;
        
        setItems(data || []);
      } catch (err) {
        console.error("Error cargando Top 8:", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTop8();
  }, [categoria]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-8 px-6 pt-6 pb-10">
      {loading ? (
        Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className={`bg-slate-100 animate-pulse rounded-4xl ${
            i === 0 ? 'lg:col-span-4 h-[450px]' : 'lg:col-span-2 h-96'
          }`}></div>
        ))
      ) : items.length > 0 ? (
        <>
          {/* Bloque Principal: Top 1 (Izquierda) */}
          <div className="lg:col-span-4">
            <NoticiaCard noticia={items[0]} size="big" showTag={showTag} />
          </div>

          {/* Bloque Lateral: Clima + Top 2 (Derecha) */}
          {items.length > 1 && (
            <div className="lg:col-span-2 flex flex-col gap-8">
              {/* Contenedor del clima con altura reducida a h-44 */}
              <div className="h-49">
                <WidgetClima />
              </div>
              {/* La tarjeta ocupa el espacio restante */}
              <div className="flex-1">
                <NoticiaCard noticia={items[1]} showTag={showTag} />
              </div>
            </div>
          )}

          {/* Resto de las noticias (Top 3 en adelante) */}
          {items.slice(2).map((noticia) => (
            <div key={noticia.id} className="lg:col-span-2">
              <NoticiaCard noticia={noticia} showTag={showTag} />
            </div>
          ))}
        </>
      ) : (
        <div className="col-span-full text-center py-10">
          <p className="text-slate-400 italic">No hay noticias destacadas en esta sección.</p>
        </div>
      )}
    </div>
  );
};

export default TopNoticias;