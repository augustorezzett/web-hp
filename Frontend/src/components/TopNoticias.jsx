import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient"; 
import NoticiaCard from "./NoticiaCard";

export default function TopNoticias({ categoria = null }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTop8 = async () => {
      setLoading(true);
      try {
        let query = supabase
          .from('articles')
          .select('*')
       
          .order('is_featured', { ascending: false }) 
          .order('created_at', { ascending: false }) 
          .limit(8); 

        
        if (categoria) {
          query = query.eq('categoria', categoria);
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
        <p className="col-span-full text-center text-slate-400 italic">No hay noticias destacadas aquí.</p>
      )}
    </div>
  );
}