import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient"; 
import NoticiaCard from "./NoticiaCard";

const TopNoticias = ({ categoria = null }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTop8 = async () => {
      setLoading(true);
      try {
        let query = supabase
          .from('articles')
          .select('*')
          .gt('principales', 0); 
        
        if (categoria) {
  
          query = query.eq('categoria', categoria.toUpperCase());
        }

    
        query = query
          .order('principales', { ascending: true }) 
          .limit(8); 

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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 px-6 py-8">
      {loading ? (
        Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-3xl"></div>
        ))
      ) : items.length > 0 ? (
        items.map((noticia) => (
          <NoticiaCard key={noticia.id} noticia={noticia} />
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