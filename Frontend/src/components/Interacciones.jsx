import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { mostrarAlerta, mostrarConfirmacion } from '../utils/alertas';

// Función para calcular el tiempo relativo estilo Instagram
const obtenerTiempoHace = (fechaStr) => {
  const ahora = new Date();
  const fechaComentario = new Date(fechaStr);
  const diffMs = ahora - fechaComentario;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHrs = Math.floor(diffMin / 60);
  const diffDias = Math.floor(diffHrs / 24);

  if (diffSec < 60) return 'hace unos seg';
  if (diffMin < 60) return `hace ${diffMin} min`;
  if (diffHrs < 24) return `hace ${diffHrs} h`;
  if (diffDias < 7) return `hace ${diffDias} d`;
  
  const diffSemanas = Math.floor(diffDias / 7);
  if (diffSemanas < 4) return `hace ${diffSemanas} sem`;
  
  return fechaComentario.toLocaleDateString('es-AR');
};

const PATRONES_RECHAZO = ['http', 'www.', '.com', 'casino', 'bet', 'cripto', 'gana dinero', 'whatsapp'];

// Se mantiene el mismo cálculo histórico para no invalidar los likes ya guardados.
const generarFingerprint = () => {
  const base = `${navigator.userAgent}${window.screen.width}`;
  try {
    return btoa(base).slice(0, 30);
  } catch {
    // btoa lanza si el user-agent trae caracteres fuera de latin1.
    let hash = 5381;
    for (let i = 0; i < base.length; i++) {
      hash = ((hash << 5) + hash + base.charCodeAt(i)) >>> 0;
    }
    return `fp${hash.toString(36)}`;
  }
};

const consultarInteracciones = async (articleId) => {
  const [comentariosRes, likesRes] = await Promise.all([
    supabase
      .from('comments')
      .select('id, user_name, content, created_at')
      .eq('article_id', articleId)
      .eq('aprobado', true)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('article_likes')
      .select('*', { count: 'exact', head: true })
      .eq('article_id', articleId),
  ]);

  return {
    comentarios: comentariosRes.data || [],
    likes: likesRes.count || 0,
  };
};

const consultarLikePrevio = async (articleId) => {
  if (localStorage.getItem(`like_${articleId}`)) return true;

  const fingerprint = generarFingerprint();
  const { data } = await supabase
    .from('article_likes')
    .select('id')
    .eq('article_id', articleId)
    .eq('user_fingerprint', fingerprint)
    .maybeSingle();

  if (data) {
    localStorage.setItem(`like_${articleId}`, 'true');
    return true;
  }

  return false;
};

const Interacciones = ({ articleId }) => {
  const [comentarios, setComentarios] = useState([]);
  const [nombre, setNombre] = useState('');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [likes, setLikes] = useState(0);
  const [yaDioLike, setYaDioLike] = useState(false);
  const [mostrarCompartir, setMostrarCompartir] = useState(false);
  const [esAdmin, setEsAdmin] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);

  const fetchDatos = useCallback(async () => {
    const datos = await consultarInteracciones(articleId);
    setComentarios(datos.comentarios);
    setLikes(datos.likes);
  }, [articleId]);

  useEffect(() => {
    if (!articleId) return undefined;

    let vigente = true;

    // Se resuelve con .then para que los setState no ocurran en el cuerpo del efecto.
    Promise.all([consultarInteracciones(articleId), consultarLikePrevio(articleId)])
      .then(([datos, dioLike]) => {
        if (!vigente) return;
        setComentarios(datos.comentarios);
        setLikes(datos.likes);
        if (dioLike) setYaDioLike(true);
      });

    return () => {
      vigente = false;
    };
  }, [articleId]);

  // El botón de borrar solo se muestra si hay una sesión de admin activa.
  // El permiso real lo valida RLS en Supabase.
  useEffect(() => {
    let vigente = true;

    supabase.auth.getSession().then(({ data }) => {
      if (vigente) setEsAdmin(Boolean(data?.session));
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evento, session) => {
      setEsAdmin(Boolean(session));
    });

    return () => {
      vigente = false;
      subscription.unsubscribe();
    };
  }, []);

  const analizarComentario = (txt) => {
    const min = txt.toLowerCase();
    const esSpam = PATRONES_RECHAZO.some(p => min.includes(p));
    const esGrito = (txt.match(/[A-Z]/g) || []).length > txt.length * 0.7; 
    const esMuyCorto = txt.trim().length < 3;

    return !esSpam && !esGrito && !esMuyCorto;
  };

  const handleEnviarComentario = async (e) => {
    e.preventDefault();
    if (!texto.trim() || enviando) return;
    setEnviando(true);

    const esAprobado = analizarComentario(texto);

    const { error } = await supabase.from('comments').insert([{
      article_id: articleId,
      user_name: nombre.trim() || 'Anónimo',
      content: texto.trim(),
      aprobado: esAprobado
    }]);

    if (!error) {
      setTexto('');
      setNombre('');
      if (esAprobado) {
        fetchDatos();
      } else {
        alert("Tu comentario está en revisión por el filtro de seguridad.");
      }
    } else {
      alert("Error al enviar comentario.");
    }
    setEnviando(false);
  };

  const handleEliminarComentario = async (comentario) => {
    if (eliminandoId) return;

    const { isConfirmed } = await mostrarConfirmacion(
      'Eliminar comentario',
      `¿Borrar el comentario de ${comentario.user_name}? Esta acción no se puede deshacer.`,
      'ELIMINAR',
      true
    );
    if (!isConfirmed) return;

    setEliminandoId(comentario.id);

    // .select() permite distinguir un borrado real de un DELETE bloqueado por RLS
    // (PostgREST devuelve 0 filas sin error cuando la política no existe).
    const { data, error } = await supabase
      .from('comments')
      .delete()
      .eq('id', comentario.id)
      .select('id');

    if (error || !data?.length) {
      console.error('No se pudo eliminar el comentario:', error?.message || 'sin filas afectadas');
      mostrarAlerta(
        'No se pudo eliminar',
        'El borrado fue rechazado por la base de datos. Revisá que la política RLS de administradores esté aplicada.',
        'error'
      );
    } else {
      setComentarios((prev) => prev.filter((c) => c.id !== comentario.id));
    }

    setEliminandoId(null);
  };

  const handleLike = async () => {
  const fingerprint = generarFingerprint();

  if (yaDioLike) {
    // QUITAR LIKE — optimista
    setLikes(prev => prev - 1);
    setYaDioLike(false);
    localStorage.removeItem(`like_${articleId}`);

    const { error } = await supabase
      .from('article_likes')
      .delete()
      .eq('article_id', articleId)
      .eq('user_fingerprint', fingerprint);

    if (error) {
      // Revertir si falla
      setLikes(prev => prev + 1);
      setYaDioLike(true);
      localStorage.setItem(`like_${articleId}`, 'true');
    }
  } else {
    // DAR LIKE — optimista
    setLikes(prev => prev + 1);
    setYaDioLike(true);
    localStorage.setItem(`like_${articleId}`, 'true');

    const { error } = await supabase
      .from('article_likes')
      .insert([{ article_id: articleId, user_fingerprint: fingerprint }]);

    if (error) {
      // Revertir si falla
      setLikes(prev => prev - 1);
      setYaDioLike(false);
      localStorage.removeItem(`like_${articleId}`);
    }
  }
};

  const copiarEnlace = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      alert("Enlace copiado al portapapeles.");
    } catch (error) {
      console.error("Error al copiar:", error);
    }
  };

  const currentUrl = encodeURIComponent(window.location.href);
  const currentTitle = encodeURIComponent(document.title || "Humor Paranaense");

  // En móvil el botón abre el menú nativo del sistema (WhatsApp, Instagram, etc.).
  // Si el navegador no lo soporta o el usuario cancela, cae al menú de redes de siempre.
  const abrirMenuCompartir = async () => {
    const esMovil = window.matchMedia('(max-width: 767px)').matches;

    if (esMovil && typeof navigator.share === 'function') {
      const titulo = document.title || 'Humor Paranaense';
      try {
        await navigator.share({ title: titulo, text: titulo, url: window.location.href });
        return;
      } catch (error) {
        // AbortError = el usuario cerró el menú, no hay que hacer nada más.
        if (error?.name === 'AbortError') return;
        console.error('No se pudo abrir el menú de compartir:', error);
      }
    }

    setMostrarCompartir(true);
  };
  const claseBotonCircular = "flex items-center justify-center w-8 h-8 rounded-full border-[1.5px] border-[transparent] bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all duration-300 shrink-0 cursor-pointer";

  return (
    <div className="w-full mt-8 border-t border-slate-100 pt-6">
      
      {/* SECCIÓN DE BOTONES DE INTERACCIÓN */}
      <div className="flex justify-center gap-16 items-start mb-8 max-w-md mx-auto">
        
        {/* BOTÓN ME GUSTA */}
        <div className="flex flex-col items-center">
          <button 
            onClick={handleLike}
            aria-pressed={yaDioLike}
            aria-label={yaDioLike ? 'Quitar me gusta' : 'Me gusta'}
            className="group flex flex-col items-center transition-all hover:scale-110 cursor-pointer"
          >
            <div className={`w-14 h-14 rounded-full flex items-center justify-center text-xl shadow-md transition-colors ${yaDioLike ? 'bg-red-500 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-red-50'}`}>
              {yaDioLike ? '❤️' : '🤍'}
            </div>
            <span className={`font-black text-[9px] tracking-widest uppercase mt-2 ${yaDioLike ? 'text-red-500' : 'text-slate-400'}`}>
              {likes} Likes
            </span>
          </button>
        </div>

        {/* BOTÓN COMPARTIR DESPLEGABLE */}
        <div className="flex flex-col items-center h-20 justify-start relative">
          <div className={`flex flex-col items-center transition-all duration-300 ${mostrarCompartir ? 'opacity-0 pointer-events-none scale-90 absolute' : 'opacity-100 scale-100 relative'}`}>
            <button 
              onClick={abrirMenuCompartir}
              aria-label="Compartir"
              className="w-14 h-14 rounded-full flex items-center justify-center text-xl shadow-md bg-slate-50 text-slate-400 hover:scale-110 hover:bg-blue-50 cursor-pointer transition-all"
            >
              🔗
            </button>
            <span className="font-black text-[9px] tracking-widest uppercase mt-2 text-slate-400">
              Compartir
            </span>
          </div>



          {/* MENÚ DE REDES DESPLEGADO */}
          <div className={`flex items-center gap-1.5 h-14 transition-all duration-300 ${mostrarCompartir ? 'opacity-100 scale-100 relative' : 'opacity-0 pointer-events-none scale-90 absolute'}`}>
            <button onClick={() => setMostrarCompartir(false)} className={claseBotonCircular} title="Cerrar">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            
            {/* SVG OFICIAL WHATSAPP RECONSTRUIDO */}
            <a href={`https://api.whatsapp.com/send?text=${currentTitle}%20${currentUrl}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular} title="WhatsApp">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-1.16 1.414-.393.445-.788.502-1.085.353-.296-.148-1.257-.463-2.394-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.454 5.709 1.455h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
            </a>
            <a href={`https://t.me/share/url?url=${currentUrl}&text=${currentTitle}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular} title="Telegram">
              <svg className="w-3.5 h-3.5 pl-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.16l-1.92 9c-.14.61-.5.76-1.02.47l-2.81-2.07-1.35 1.3c-.15.15-.28.28-.58.28l.2-2.88 5.25-4.74c.23-.2-.05-.31-.35-.11L8.47 13.5l-2.79-.87c-.6-.19-.61-.6.13-.9l10.9-4.2c.5-.19.95.11.85.63z" />
              </svg>
            </a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular} title="Facebook">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/></svg>
            </a>
            <a href={`https://twitter.com/intent/tweet?url=${currentUrl}&text=${currentTitle}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular} title="X (Twitter)">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
            </a>
            
            {/* SVG COPIAR RECONSTRUIDO SIN CORRUPCIONES */}
            <button onClick={copiarEnlace} className={claseBotonCircular} title="Copiar Enlace">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
            </button>
          </div>
        </div>

      </div>

      {/* FORMULARIO VERTICAL COMPACTO */}
      <form onSubmit={handleEnviarComentario} className="bg-slate-50 p-4 rounded-xl mb-6 border border-slate-100">
        <h3 className="text-xs font-black text-slate-800 mb-2.5 uppercase tracking-tighter">Dejá tu comentario</h3>
        <div className="space-y-2.5">
          <input 
            type="text" 
            placeholder="Tu nombre o apodo (Opcional)" 
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            maxLength={30}
            className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 outline-none focus:border-[#1860FA] text-xs font-bold text-slate-700 transition-colors"
          />
          <textarea 
            placeholder="Escribe tu comentario aquí..." 
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            required
            maxLength={250}
            rows="2"
            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-[#1860FA] text-xs font-medium text-slate-600 resize-none transition-colors"
          />
          <button 
            type="submit" 
            disabled={enviando || texto.trim().length === 0}
            className="w-full h-9 bg-[#1860FA] text-white font-black rounded-lg hover:bg-blue-700 transition-colors uppercase tracking-widest text-[9px] disabled:bg-slate-300 cursor-pointer"
          >
            {enviando ? 'Verificando...' : 'Publicar Comentario'}
          </button>
        </div>
      </form>

      {/* LISTA DE COMENTARIOS */}
      <div className="space-y-2">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-[8px] font-black text-slate-300 uppercase tracking-[0.4em]">Comentarios</span>
          <div className="h-px bg-slate-100 grow"></div>
        </div>

        {comentarios.length > 0 ? (
          comentarios.map((c) => (
            <div key={c.id} className="bg-slate-50/60 p-3.5 rounded-xl border border-slate-100 flex flex-col gap-1 items-start text-left hover:border-slate-200 transition-colors w-full">
              <div className="flex items-center gap-1.5 justify-start text-left w-full">
                <span className="font-black text-[#1860FA] text-[10px] uppercase tracking-wider">{c.user_name}</span>
                <span className="text-[9px] font-medium text-slate-400 shrink-0 lowercase">
                  {obtenerTiempoHace(c.created_at)}
                </span>
                {esAdmin && (
                  <button
                    type="button"
                    onClick={() => handleEliminarComentario(c)}
                    disabled={eliminandoId === c.id}
                    title="Eliminar comentario (admin)"
                    aria-label={`Eliminar comentario de ${c.user_name}`}
                    className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-red-50 hover:text-[#D82727] transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 7h12M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m-7 0v12a1 1 0 001 1h6a1 1 0 001-1V7" />
                    </svg>
                  </button>
                )}
              </div>
              <p className="text-slate-600 text-xs leading-relaxed font-medium text-left w-full wrap-break-word">{c.content}</p>
            </div>
          ))
        ) : (
          <div className="text-center py-5 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <p className="text-slate-400 font-bold text-[9px] uppercase tracking-widest">Sin comentarios aún</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Interacciones;