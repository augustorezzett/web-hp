import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { mostrarAlerta, mostrarConfirmacion } from '../utils/alertas';

const AdminPrincipales = () => {
  const [subTab, setSubTab] = useState('HOME');
  const [draftMap, setDraftMap] = useState({});
  const [noticiasRecientes, setNoticiasRecientes] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const cargarPanel = useCallback(async () => {
    setLoading(true);
    setHasChanges(false);
    try {
      const isHome = subTab === 'HOME';
      const orderCol = isHome ? 'orden_home' : 'orden_categoria';
      const topLimit = 11;

      let queryTop = supabase.from('articles')
        .select(`id, titulo, ${orderCol}, categoria, created_at`)
        .gt(orderCol, 0)
        .order(orderCol, { ascending: true })
        .limit(topLimit);

      if (!isHome) {
        queryTop = queryTop.eq('categoria', subTab);
      }

      const { data: topData, error: topError } = await queryTop;
      if (topError) throw topError;

      const initialDraft = {};
      for (let i = 1; i <= topLimit; i++) {
        initialDraft[i] = null;
      }
      
      if (topData) {
        topData.forEach(art => {
          const pos = art[orderCol];
          if (pos >= 1 && pos <= topLimit) {
            initialDraft[pos] = art;
          }
        });
      }
      setDraftMap(initialDraft);

      let queryRecientes = supabase.from('articles')
        .select(`id, titulo, ${orderCol}, categoria, created_at`)
        .order('created_at', { ascending: false })
        .limit(20);

      if (!isHome) {
        queryRecientes = queryRecientes.eq('categoria', subTab);
      }

      const { data: recientesData, error: recientesError } = await queryRecientes;
      if (recientesError) throw recientesError;

      setNoticiasRecientes(recientesData || []);
    } catch (error) {
      console.error("Error al cargar datos del panel:", error.message);
    } finally {
      setLoading(false);
    }
  }, [subTab]);

  useEffect(() => {
    cargarPanel();
  }, [cargarPanel]);

  const getPosicionBorrador = (idNoticia) => {
    const entry = Object.entries(draftMap).find(([, art]) => art?.id === idNoticia);
    return entry ? parseInt(entry[0], 10) : 0;
  };

  const actualizarPosicionLocal = (idNoticia, nuevoOrden) => {
    const numOrden = parseInt(nuevoOrden, 10);
    
    const art = Object.values(draftMap).find(n => n?.id === idNoticia) || 
                noticiasRecientes.find(n => n.id === idNoticia);

    if (!art) return;

    const newDraft = { ...draftMap };

    Object.keys(newDraft).forEach(key => {
      if (newDraft[key]?.id === idNoticia) {
        newDraft[key] = null;
      }
    });

    if (numOrden > 0) {
      newDraft[numOrden] = art;
    }

    setDraftMap(newDraft);
    setHasChanges(true);
  };

  const guardarCambiosBD = async () => {
    setSaving(true);
    try {
      const isHome = subTab === 'HOME';
      const orderCol = isHome ? 'orden_home' : 'orden_categoria';
      const topLimit = 11;

      let resetQuery = supabase.from('articles').update({ [orderCol]: 0 }).gt(orderCol, 0);
      if (!isHome) {
        resetQuery = resetQuery.eq('categoria', subTab);
      }
      const { error: resetError } = await resetQuery;
      if (resetError) throw resetError;

      const updates = [];
      for (let i = 1; i <= topLimit; i++) {
        const art = draftMap[i];
        if (art) {
          const req = supabase.from('articles')
            .update({ [orderCol]: i })
            .eq('id', art.id);
          updates.push(req);
        }
      }

      await Promise.all(updates);

      mostrarAlerta('Top Actualizado', `El orden de ${subTab} se guardó con éxito.`, 'success');
      setHasChanges(false);
      await cargarPanel();
    } catch (error) {
      console.error("Error al guardar en BD:", error);
      mostrarAlerta('Error', 'Hubo un problema al guardar los cambios.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTabChange = async (nextTab) => {
    if (nextTab === subTab) return;
    if (hasChanges) {
      const { isConfirmed } = await mostrarConfirmacion(
        'Cambios sin guardar', 
        '¿Estás seguro de que querés cambiar de pestaña y descartarlos?', 
        'DESCARTAR', 
        true
      );
      if (!isConfirmed) return;
    }
    setSubTab(nextTab);
  };

  const topLimit = 11;

  return (
    <div className="space-y-8">
      
      {/* NAVEGACIÓN INTERNA CON ALERTA DE CAMBIOS */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-wrap gap-2">
        {['HOME', 'NOTICIAS', 'MEMES', 'PARANA'].map((tab) => (
          <button
            key={tab}
            onClick={() => handleTabChange(tab)}
            disabled={saving || loading}
            className={`px-6 py-2.5 rounded-xl font-black text-xs tracking-widest uppercase transition-all cursor-pointer ${
              subTab === tab 
                ? 'bg-[#0F172A] text-white shadow-md' 
                : 'bg-white text-slate-500 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* COLUMNA IZQUIERDA: SLOTS DEL TOP (BORRADOR) */}
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <h3 className="font-black text-xs uppercase tracking-widest text-slate-400">
              Top {subTab} (1 - {topLimit})
            </h3>
            {loading && <span className="text-[10px] font-black text-[#1860FA] animate-pulse">CARGANDO...</span>}
          </div>

          <div className="space-y-3">
            {Array.from({ length: topLimit }).map((_, index) => {
              const topNum = index + 1;
              const notaActual = draftMap[topNum];

              return (
                <div 
                  key={topNum} 
                  className={`p-4 rounded-2xl border flex items-center gap-4 transition-all ${
                    notaActual ? 'bg-white border-slate-200 shadow-2xs' : 'bg-slate-50 border-dashed border-slate-200'
                  }`}
                >
                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                    notaActual ? 'bg-[#D82727] text-white' : 'bg-slate-200 text-slate-500'
                  }`}>
                    {topNum}
                  </span>
                  
                  <div className="grow overflow-hidden flex flex-col justify-center align-start min-w-0">
                    {notaActual ? (
                      <>
                        <div className="mb-1">
                          <span className="text-[9px] font-black bg-slate-100 px-2 py-0.5 rounded text-slate-500 tracking-widest inline-block">
                            {notaActual.categoria}
                          </span>
                        </div>
                        <p className="font-bold text-[11px] sm:text-xs text-slate-800 leading-snug line-clamp-2 md:truncate">{notaActual.titulo}</p>
                      </>
                    ) : (
                      <p className="text-xs font-bold text-slate-300 italic uppercase">Top disponible</p>
                    )}
                  </div>

                  {notaActual && (
                    <button 
                      onClick={() => actualizarPosicionLocal(notaActual.id, 0)}
                      disabled={saving}
                      className="text-[10px] font-black text-[#D82727] hover:bg-red-50 p-2 rounded-lg shrink-0 cursor-pointer transition-colors"
                      title="Quitar del Top"
                    >
                      QUITAR
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* COLUMNA DERECHA: ÚLTIMAS 20 NOTICIAS */}
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-black text-xs uppercase tracking-widest text-slate-400">
              Disponibles ({subTab === 'HOME' ? 'Generales' : subTab})
            </h3>
          </div>

          <div className="space-y-3 max-h-[650px] overflow-y-auto pr-2">
            {noticiasRecientes.map((noticia) => {
              const posAsignada = getPosicionBorrador(noticia.id);

              return (
                <div 
                  key={noticia.id} 
                  className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                    posAsignada > 0 ? 'bg-slate-50 border-slate-300' : 'bg-white border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="grow overflow-hidden min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-[9px] font-black bg-slate-100 px-2 py-0.5 rounded text-slate-500 tracking-widest">
                        {noticia.categoria}
                      </span>
                      {posAsignada > 0 && (
                        <span className="text-[9px] font-black bg-[#D82727] text-white px-2 py-0.5 rounded tracking-widest">
                          TOP {posAsignada}
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-[11px] sm:text-xs text-slate-700 leading-snug line-clamp-2 md:truncate">{noticia.titulo}</p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase">Top:</label>
                    <select
                      value={posAsignada}
                      onChange={(e) => actualizarPosicionLocal(noticia.id, e.target.value)}
                      disabled={saving}
                      className="bg-slate-50 border border-slate-200 font-black text-xs rounded-lg p-1.5 outline-none focus:border-[#D82727] cursor-pointer"
                    >
                      <option value="0">-</option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5">5</option>
                      <option value="6">6</option>
                      <option value="7">7</option>
                      <option value="8">8</option>
                      <option value="9">9</option>
                      <option value="10">10</option>
                      <option value="11">11</option>
                    </select>
                  </div>
                </div>
              );
            })}

            {noticiasRecientes.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-10 font-medium">No hay registros para esta sección.</p>
            )}
          </div>
        </div>

      </div>

      {/* ACCIÓN DE GUARDADO ESTÁTICA Y SÓLIDA EN ROJO */}
      <div className="pt-4 border-t border-slate-100">
        <button
          onClick={guardarCambiosBD}
          disabled={!hasChanges || saving || loading}
          className={`w-full font-black py-6 rounded-2xl transition-all duration-300 uppercase tracking-[0.2em] text-sm cursor-pointer ${
            hasChanges 
              ? 'bg-[#D82727] text-white hover:bg-red-700 hover:shadow-2xl hover:-translate-y-1' 
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          {saving ? 'PROCESANDO...' : hasChanges ? 'GUARDAR CAMBIOS EN PORTADA' : 'SIN CAMBIOS PENDIENTES'}
        </button>
      </div>

    </div>
  );
};

export default AdminPrincipales;