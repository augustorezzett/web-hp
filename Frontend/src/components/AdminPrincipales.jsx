import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

const AdminPrincipales = () => {
  const [noticiasHome, setNoticiasHome] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNoticiasHome();
  }, []);

  const fetchNoticiasHome = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .gt('orden_home', 0)
      .order('orden_home', { ascending: true })
      .limit(9); // Actualizado a 9

    if (!error) setNoticiasHome(data || []);
    setLoading(false);
  };

  const handleUpdateOrden = async (newList) => {
    setLoading(true);
    try {
      const updates = newList.map((noticia, index) => ({
        id: noticia.id,
        orden_home: index + 1
      }));

      for (const update of updates) {
        await supabase
          .from('articles')
          .update({ orden_home: update.orden_home })
          .eq('id', update.id);
      }
      fetchNoticiasHome();
    } catch (error) {
      console.error("Error actualizando orden:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
        Gestionando las primeras 9 posiciones de la Home
      </p>
      {/* Aquí va tu lógica de Drag and Drop o lista de ordenamiento */}
      <div className="grid grid-cols-1 gap-4">
        {noticiasHome.map((noticia, index) => (
          <div key={noticia.id} className="bg-slate-50 p-4 rounded-2xl flex items-center justify-between border border-slate-100">
            <div className="flex items-center gap-4">
              <span className="bg-[#1860FA] text-white w-8 h-8 rounded-full flex items-center justify-center font-black text-xs">
                {index + 1}
              </span>
              <p className="font-bold text-slate-700 text-sm">{noticia.titulo}</p>
            </div>
          </div>
        ))}
      </div>
      {loading && <p className="text-center text-xs font-black text-[#1860FA] animate-pulse">GUARDANDO CAMBIOS...</p>}
    </div>
  );
};

export default AdminPrincipales;