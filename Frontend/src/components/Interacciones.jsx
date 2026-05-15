import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';


const PATRONES_RECHAZO = ['http', 'www.', '.com', 'casino', 'bet', 'cripto', 'gana dinero', 'whatsapp'];

const Interacciones = ({ articleId }) => {
  const [comentarios, setComentarios] = useState([]);
  const [nombre, setNombre] = useState('');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [likes, setLikes] = useState(0);
  const [yaDioLike, setYaDioLike] = useState(false);

  useEffect(() => {
    if (articleId) {
      fetchDatos();
      verificarLikePrevio();
    }
  }, [articleId]);

  const fetchDatos = async () => {
  
    const { data: comms } = await supabase
      .from('comments')
      .select('*')
      .eq('article_id', articleId)
      .eq('aprobado', true)
      .order('created_at', { ascending: false });
    setComentarios(comms || []);

 
    const { count } = await supabase
      .from('article_likes')
      .select('*', { count: 'exact', head: true })
      .eq('article_id', articleId);
    setLikes(count || 0);
  };

  const generarFingerprint = () => {
    
    return btoa(navigator.userAgent + window.screen.width).slice(0, 30);
  };

  const verificarLikePrevio = async () => {
    const fingerprint = generarFingerprint();
    const { data } = await supabase
      .from('article_likes')
      .select('*')
      .eq('article_id', articleId)
      .eq('user_fingerprint', fingerprint)
      .single();
    if (data) setYaDioLike(true);
  };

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

  const handleLike = async () => {
    if (yaDioLike) return;

    const fingerprint = generarFingerprint();
    const { error } = await supabase.from('article_likes').insert([{
      article_id: articleId,
      user_fingerprint: fingerprint
    }]);

    if (!error) {
      setLikes(prev => prev + 1);
      setYaDioLike(true);
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-16 p-8 bg-white rounded-[3rem] shadow-sm border border-slate-50">
      
      
      <div className="flex flex-col items-center mb-12">
        <button 
          onClick={handleLike}
          disabled={yaDioLike}
          className={`group flex flex-col items-center gap-3 transition-all ${yaDioLike ? 'cursor-default' : 'hover:scale-110 cursor-pointer'}`}
        >
          <div className={`w-20 h-20 rounded-full flex items-center justify-center text-3xl shadow-lg transition-colors ${yaDioLike ? 'bg-red-500 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-red-50'}`}>
            {yaDioLike ? '❤️' : '🤍'}
          </div>
          <span className={`font-black text-xs tracking-[0.3em] uppercase ${yaDioLike ? 'text-red-500' : 'text-slate-300'}`}>
            {likes} Likes
          </span>
        </button>
      </div>

  
      <form onSubmit={handleEnviarComentario} className="bg-slate-50 p-8 rounded-[2.5rem] mb-12 border border-slate-100">
        <h3 className="text-xl font-black text-slate-800 mb-6 uppercase tracking-tighter">¿Qué te pareció esta nota?</h3>
        <div className="space-y-4">
          <input 
            type="text" 
            placeholder="Tu nombre o apodo..." 
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 outline-none focus:border-[#1860FA] font-bold text-slate-700 transition-all"
          />
          <textarea 
            placeholder="Escribe tu comentario aquí..." 
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            required
            rows="4"
            className="w-full bg-white border border-slate-200 rounded-4xl px-6 py-5 outline-none focus:border-[#1860FA] font-medium text-slate-600 resize-none transition-all"
          />
          <button 
            type="submit" 
            disabled={enviando}
            className="w-full bg-[#1860FA] text-white font-black py-5 rounded-2xl hover:bg-blue-700 hover:shadow-xl transition-all uppercase tracking-widest text-xs disabled:bg-slate-300"
          >
            {enviando ? 'Verificando...' : 'Publicar Comentario'}
          </button>
        </div>
      </form>

   
      <div className="space-y-6">
        <div className="flex items-center gap-4 mb-8">
          <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em]">Comentarios</span>
          <div className="h-px bg-slate-100 grow"></div>
        </div>

        {comentarios.length > 0 ? (
          comentarios.map((c) => (
            <div key={c.id} className="animate-fade-in group">
              <div className="flex justify-between items-center mb-3 px-2">
                <span className="font-black text-[#1860FA] text-xs uppercase tracking-wider">{c.user_name}</span>
                <span className="text-[10px] font-bold text-slate-300">
                  {new Date(c.created_at).toLocaleDateString('es-AR')}
                </span>
              </div>
              <div className="bg-slate-50/50 p-6 rounded-4xl border border-slate-100 group-hover:border-slate-200 transition-colors">
                <p className="text-slate-600 text-sm leading-relaxed font-medium">{c.content}</p>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-10">
            <p className="text-slate-300 italic text-sm">No hay comentarios aún. ¡Sé el primero en comentar!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Interacciones;