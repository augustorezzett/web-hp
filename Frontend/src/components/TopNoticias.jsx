import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient"; 
import NoticiaCard from "./NoticiaCard";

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
          /* Mantenemos la altura coherente con la tarjeta principal */
          <div key={i} className={`bg-slate-100 animate-pulse rounded-4xl ${
            i === 0 ? 'lg:col-span-4 h-[500px]' : 'lg:col-span-2 h-96'
          }`}></div>
        ))
      ) : items.length > 0 ? (
        items.map((noticia, index) => (
          <div key={noticia.id} className={`${
            index === 0 ? 'lg:col-span-4 lg:row-span-1' : 'lg:col-span-2'
          }`}>
            <NoticiaCard 
              noticia={noticia} 
              size={index === 0 ? 'big' : 'default'} 
              showTag={showTag} // Pasamos la prop aquí para que llegue a la tarjeta
            />
          </div>
        ))
      ) : (
        <div className="col-span-full text-center py-10">
          <p className="text-slate-400 italic">No hay noticias destacadas en esta sección.</p>
        </div>
      )}
    </div>
  );
};

export default TopNoticias;