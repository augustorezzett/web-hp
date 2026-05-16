import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { supabase } from '../lib/supabaseClient'; 
import AdminPrincipales from '../components/AdminPrincipales';

const generarSlug = (texto) => {
  return texto.toString().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, "") 
    .replace(/\s+/g, '-')          
    .replace(/[^\w\-]+/g, '')       
    .replace(/\-\-+/g, '-')         
    .replace(/^-+|-+$/g, '');       
};

const Admin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  
  const [activeTab, setActiveTab] = useState('principales'); 
  const [noticiaSubTab, setNoticiaSubTab] = useState('crear');
  
  const [listaNoticias, setListaNoticias] = useState([]);
  const [modoEdicionId, setModoEdicionId] = useState(null);
  const [busquedaGestion, setBusquedaGestion] = useState(''); 

  const [noticia, setNoticia] = useState({ titulo: '', subtitulo: '', categoria: '', epigrafe_portada: '' });
  const [portadaMethod, setPortadaMethod] = useState('file');
  const [noticiaFile, setNoticiaFile] = useState(null);
  const [portadaUrl, setPortadaUrl] = useState('');
  
  const [etiquetas, setEtiquetas] = useState([]);
  const [tagInput, setTagInput] = useState('');
  
  const [bloques, setBloques] = useState([{ id: Date.now(), type: 'text', valor: '' }]);
  const [resultadosBusqueda, setResultadosBusqueda] = useState({});

  const [adFile, setAdFile] = useState(null);
  const [adLink, setAdLink] = useState('');
  const [adsList, setAdsList] = useState([]);

  useEffect(() => {
    if (activeTab === 'publicidad') fetchAds();
    if (activeTab === 'noticia' && noticiaSubTab === 'gestionar') fetchNoticias(busquedaGestion);
  }, [activeTab, noticiaSubTab]);

  const fetchAds = async () => {
    const { data } = await supabase.from('ads').select('*').order('created_at', { ascending: false });
    setAdsList(data || []);
  };

  const fetchNoticias = async (searchTerm = '') => {
    setLoading(true);
    let query = supabase.from('articles')
      .select('id, titulo, categoria, created_at')
      .order('created_at', { ascending: false });

    if (searchTerm.trim()) {
      query = query.ilike('titulo', `%${searchTerm}%`);
    } else {
      query = query.limit(50);
    }

    const { data } = await query;
    setListaNoticias(data || []);
    setLoading(false);
  };

  const handleBuscarGestion = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      fetchNoticias(busquedaGestion);
    }
  };

  const handleChange = (e) => setNoticia({ ...noticia, [e.target.name]: e.target.value });

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const newTag = tagInput.trim().replace(/^#/, '');
      if (newTag && !etiquetas.includes(newTag)) {
        setEtiquetas([...etiquetas, newTag]);
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove) => {
    setEtiquetas(etiquetas.filter(tag => tag !== tagToRemove));
  };

  const agregarBloque = (type) => {
    const base = { id: Date.now() + Math.random(), type };
    if (type === 'text') base.valor = '';
    if (type === 'image') { base.method = 'file'; base.file = null; base.url = ''; base.preview = ''; base.epigrafe = ''; }
    if (type === 'youtube' || type === 'instagram') base.url = '';
    if (type === 'related') { base.busqueda = ''; base.articleId = null; base.articleTitle = ''; base.articleImage = ''; }
    setBloques([...bloques, base]);
  };

  const eliminarBloque = (id) => {
    if (bloques.length === 1) return alert("Debe quedar al menos un bloque.");
    setBloques(bloques.filter(b => b.id !== id));
  };

  const moverBloque = (index, direccion) => {
    const nuevos = [...bloques];
    if (direccion === 'up' && index > 0) {
      [nuevos[index], nuevos[index - 1]] = [nuevos[index - 1], nuevos[index]];
    } else if (direccion === 'down' && index < nuevos.length - 1) {
      [nuevos[index], nuevos[index + 1]] = [nuevos[index + 1], nuevos[index]];
    }
    setBloques(nuevos);
  };

  const updateBloque = (id, data) => {
    setBloques(bloques.map(b => b.id === id ? { ...b, ...data } : b));
  };

  const buscarNoticiaRelacionada = async (idBloque, query) => {
    if (!query.trim()) return;
    const { data } = await supabase.from('articles').select('id, titulo, categoria, imagen_url').ilike('titulo', `%${query}%`).limit(5);
    setResultadosBusqueda({ ...resultadosBusqueda, [idBloque]: data || [] });
  };

  const cargarParaEditar = async (id) => {
    setLoading(true);
    const { data, error } = await supabase.from('articles').select('*').eq('id', id).single();
    if (error) {
      alert("Error al cargar la noticia");
      setLoading(false);
      return;
    }

    setModoEdicionId(data.id);
    setNoticia({ titulo: data.titulo, subtitulo: data.subtitulo, categoria: data.categoria, epigrafe_portada: data.epigrafe_portada || '' });
    
    setPortadaMethod('url');
    setPortadaUrl(data.imagen_url);
    setNoticiaFile(null);
    setEtiquetas(data.etiquetas || []); 

    try {
      const parsedBloques = JSON.parse(data.contenido);
      if (Array.isArray(parsedBloques)) {
        setBloques(parsedBloques.map(b => ({ ...b, id: Date.now() + Math.random() })));
      } else {
        throw new Error("No es un array");
      }
    } catch (e) {
      setBloques([{ id: Date.now(), type: 'text', valor: data.contenido }]);
    }

    setNoticiaSubTab('crear');
    setLoading(false);
  };

  const borrarNoticia = async (id) => {
    if (!confirm("¿Eliminar definitivamente esta noticia? Esto la quitará de la portada si estuviera ahí.")) return;
    setLoading(true);
    await supabase.from('articles').delete().eq('id', id);
    fetchNoticias(busquedaGestion); 
  };

  const resetEditor = () => {
    setModoEdicionId(null);
    setNoticia({ titulo: '', subtitulo: '', categoria: '', epigrafe_portada: '' });
    setPortadaMethod('file');
    setNoticiaFile(null);
    setPortadaUrl('');
    setEtiquetas([]);
    setTagInput('');
    setBloques([{ id: Date.now(), type: 'text', valor: '' }]);
  };

  const handleSubmitNoticia = async (e) => {
    e.preventDefault();
    if (!noticia.categoria) return alert("Elegí una sección");
    if (portadaMethod === 'file' && !noticiaFile && !modoEdicionId) return alert("Seleccioná portada");
    if (portadaMethod === 'url' && !portadaUrl.trim()) return alert("Ingresá URL de portada");
    
    setLoading(true);
    try {
      let urlPortadaFinal = portadaUrl;

      if (portadaMethod === 'file' && noticiaFile) {
        const fileExt = noticiaFile.name.split('.').pop();
        const filePath = `portadas/${Math.random()}.${fileExt}`;
        // Cambiado a publicaciones
        const { error: uploadError } = await supabase.storage.from('publicaciones').upload(filePath, noticiaFile);
        if (uploadError) throw uploadError;
        urlPortadaFinal = supabase.storage.from('publicaciones').getPublicUrl(filePath).data.publicUrl;
      }

      const bloquesLimpios = await Promise.all(bloques.map(async (b) => {
        const base = { type: b.type };
        
        if (b.type === 'text') base.valor = b.valor;
        if (b.type === 'youtube' || b.type === 'instagram') base.url = b.url;
        if (b.type === 'related') { 
          base.articleId = b.articleId; 
          base.articleTitle = b.articleTitle; 
          base.articleImage = b.articleImage; 
        }
        
        if (b.type === 'image') {
          base.epigrafe = b.epigrafe;
          if (b.method === 'file' && b.file) {
            const filePath = `cuerpo/${Math.random()}.${b.file.name.split('.').pop()}`;
            // Cambiado a publicaciones
            await supabase.storage.from('publicaciones').upload(filePath, b.file);
            base.url = supabase.storage.from('publicaciones').getPublicUrl(filePath).data.publicUrl;
          } else {
            base.url = b.url;
          }
        }
        return base;
      }));

      const contenidoFinalJSON = JSON.stringify(bloquesLimpios);
      const slugGenerado = generarSlug(noticia.titulo);

      const payload = {
        titulo: noticia.titulo,
        subtitulo: noticia.subtitulo,
        contenido: contenidoFinalJSON,
        categoria: noticia.categoria,
        imagen_url: urlPortadaFinal,
        epigrafe_portada: noticia.epigrafe_portada,
        slug: slugGenerado,
        etiquetas: etiquetas
      };

      if (modoEdicionId) {
        const { error } = await supabase.from('articles').update(payload).eq('id', modoEdicionId);
        if (error) throw error;
        alert("¡Noticia actualizada!");
      } else {
        payload.orden_categoria = 0;
        payload.orden_home = 0;
        const { error } = await supabase.from('articles').insert([payload]);
        if (error) throw error;
        alert("¡Noticia publicada!");
      }

      resetEditor();
      if (modoEdicionId) setNoticiaSubTab('gestionar');
    } catch (error) {
      console.error(error);
      alert("Error en la operación.");
    } finally { setLoading(false); }
  };

  const handleAdUpload = async (e) => {
    e.preventDefault();
    if (!adFile) return alert("Seleccioná imagen");
    setLoading(true);
    try {
      const filePath = `anuncios/${Math.random()}.${adFile.name.split('.').pop()}`;
      await supabase.storage.from('publicidades').upload(filePath, adFile);
      const publicUrl = supabase.storage.from('publicidades').getPublicUrl(filePath).data.publicUrl;
      await supabase.from('ads').insert([{ imagen_url: publicUrl, link_url: adLink || '#', activo: true }]);
      alert("Publicidad cargada");
      setAdFile(null); setAdLink(''); fetchAds();
    } catch (err) { alert("Error al subir"); } finally { setLoading(false); }
  };

  const deleteAd = async (id, url) => {
    if (!confirm("¿Eliminar anuncio?")) return;
    setLoading(true);
    try {
      await supabase.storage.from('publicidades').remove([`anuncios/${url.split('/').pop()}`]);
      await supabase.from('ads').delete().eq('id', id);
      fetchAds();
    } catch (error) { alert("Error"); } finally { setLoading(false); }
  };

  const textModules = {
    toolbar: [
      [{ 'header': [2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['link', 'clean']
    ],
  };

  const textFormats = ['header', 'bold', 'italic', 'underline', 'strike', 'list', 'bullet', 'link'];

  return (
    <section className="max-w-5xl mx-auto px-6 py-12">
      <div className="flex flex-wrap gap-4 mb-8">
        <button onClick={() => setActiveTab('principales')} className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all cursor-pointer ${activeTab === 'principales' ? 'bg-[#D82727] text-white shadow-xl -translate-y-0.5' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>Principales</button>
        <button onClick={() => { setActiveTab('noticia'); if(modoEdicionId) resetEditor(); }} className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all cursor-pointer ${activeTab === 'noticia' ? 'bg-[#1860FA] text-white shadow-xl -translate-y-0.5' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>Publicaciones</button>
        <button onClick={() => setActiveTab('publicidad')} className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all cursor-pointer ${activeTab === 'publicidad' ? 'bg-[#D82727] text-white shadow-xl -translate-y-0.5' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>Publicidades</button>
      </div>

      <div className="bg-white rounded-[2.5rem] p-10 shadow-2xl border border-slate-50">
        
        {activeTab === 'noticia' && (
          <div className="animate-fade-in">
            
            <div className="flex gap-2 mb-8 border-b border-slate-100 pb-4">
              <button onClick={() => setNoticiaSubTab('crear')} className={`px-4 py-2 font-black text-[10px] tracking-widest uppercase rounded-lg transition-all ${noticiaSubTab === 'crear' ? 'bg-[#1860FA] text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                {modoEdicionId ? 'EDITANDO NOTICIA' : 'CREAR NOTICIA'}
              </button>
              <button onClick={() => setNoticiaSubTab('gestionar')} className={`px-4 py-2 font-black text-[10px] tracking-widest uppercase rounded-lg transition-all ${noticiaSubTab === 'gestionar' ? 'bg-[#1860FA] text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                GESTIONAR EXISTENTES
              </button>
              {modoEdicionId && (
                <button onClick={resetEditor} className="px-4 py-2 font-black text-[10px] tracking-widest uppercase rounded-lg text-[#D82727] hover:bg-red-50 ml-auto cursor-pointer">
                  CANCELAR EDICIÓN
                </button>
              )}
            </div>

            {noticiaSubTab === 'gestionar' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-black text-xs uppercase tracking-widest text-slate-400">Archivo de Noticias</h3>
                  {loading && <span className="text-[10px] font-black text-[#1860FA] animate-pulse">CARGANDO...</span>}
                </div>

                <div className="flex gap-2 mb-4">
                  <input
                    type="text"
                    value={busquedaGestion}
                    onChange={(e) => setBusquedaGestion(e.target.value)}
                    onKeyDown={handleBuscarGestion}
                    placeholder="Buscar noticia por título..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1860FA] transition-colors"
                  />
                  <button
                    onClick={() => fetchNoticias(busquedaGestion)}
                    className="bg-[#0F172A] text-white px-6 rounded-xl text-xs font-black tracking-widest uppercase cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    Buscar
                  </button>
                  {busquedaGestion && (
                    <button
                      onClick={() => { setBusquedaGestion(''); fetchNoticias(''); }}
                      className="bg-slate-200 text-slate-600 px-4 rounded-xl text-xs font-black tracking-widest uppercase cursor-pointer hover:bg-slate-300 transition-colors"
                    >
                      X
                    </button>
                  )}
                </div>

                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                  {listaNoticias.map(n => (
                    <div key={n.id} className="p-4 rounded-xl border border-slate-100 flex justify-between items-center bg-slate-50 hover:border-slate-300 transition-colors">
                      <div className="overflow-hidden pr-4 flex flex-col justify-center">
                        <span className="text-[9px] font-black bg-[#1860FA] text-white px-2 py-0.5 rounded tracking-widest mr-2 inline-block w-fit mb-1">{n.categoria}</span>
                        <span className="font-bold text-xs text-slate-800 truncate block">{n.titulo}</span>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => cargarParaEditar(n.id)} className="bg-slate-800 text-white text-[9px] font-black px-3 py-1.5 rounded hover:bg-slate-700 uppercase tracking-widest cursor-pointer">Editar</button>
                        <button onClick={() => borrarNoticia(n.id)} className="bg-[#D82727] text-white text-[9px] font-black px-3 py-1.5 rounded hover:bg-red-700 uppercase tracking-widest cursor-pointer">Borrar</button>
                      </div>
                    </div>
                  ))}
                  {listaNoticias.length === 0 && !loading && (
                    <div className="text-center py-10 text-slate-400 font-bold text-xs uppercase">No se encontraron resultados</div>
                  )}
                </div>
              </div>
            )}

            {noticiaSubTab === 'crear' && (
              <form onSubmit={handleSubmitNoticia} className="space-y-8 animate-fade-in">
                <div className="grid grid-cols-1 gap-8">
                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Título ({noticia.titulo.length})</label>
                    </div>
                    <input type="text" name="titulo" value={noticia.titulo} onChange={handleChange} className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-5 outline-none focus:border-[#1860FA] font-black text-xl text-slate-800" required />
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Subtítulo ({noticia.subtitulo.length})</label>
                    </div>
                    <textarea name="subtitulo" value={noticia.subtitulo} onChange={handleChange} rows="2" className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 outline-none focus:border-[#1860FA] font-medium text-slate-600 resize-none" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2 mb-2 block">Sección</label>
                    <select name="categoria" required value={noticia.categoria} onChange={handleChange} className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-5 outline-none font-black text-slate-700">
                      <option value="" disabled hidden>Elegir sección...</option>
                      <option value="NOTICIAS">NOTICIAS</option>
                      <option value="MEMES">MEMES</option>
                      <option value="PARANA">PARANÁ</option>
                    </select>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                    <div className="flex justify-between items-center mb-3">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Imagen de Portada</label>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setPortadaMethod('file')} className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded cursor-pointer ${portadaMethod === 'file' ? 'bg-[#1860FA] text-white' : 'bg-slate-200 text-slate-500'}`}>Archivo</button>
                        <button type="button" onClick={() => setPortadaMethod('url')} className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded cursor-pointer ${portadaMethod === 'url' ? 'bg-[#1860FA] text-white' : 'bg-slate-200 text-slate-500'}`}>URL</button>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="h-12 flex items-center">
                        {portadaMethod === 'file' ? (
                          <input type="file" accept="image/*" onChange={(e) => setNoticiaFile(e.target.files[0])} className="w-full text-xs cursor-pointer" />
                        ) : (
                          <input type="url" value={portadaUrl} onChange={(e) => setPortadaUrl(e.target.value)} placeholder="https://..." className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 outline-none focus:border-[#1860FA] text-sm" />
                        )}
                      </div>
                      <input 
                        type="text" 
                        name="epigrafe_portada" 
                        value={noticia.epigrafe_portada} 
                        onChange={handleChange} 
                        placeholder="Epígrafe o pie de foto (opcional)" 
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm italic outline-none focus:border-[#1860FA]" 
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-slate-100">
                  <div className="mb-6 flex flex-wrap gap-2 justify-center bg-slate-800 p-3 rounded-2xl shadow-inner">
                    <span className="text-[10px] font-black text-white/50 uppercase tracking-widest mr-4 self-center hidden md:block">Añadir bloque:</span>
                    <button type="button" onClick={() => agregarBloque('text')} className="px-4 py-2 bg-white text-slate-800 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 cursor-pointer">+ Texto</button>
                    <button type="button" onClick={() => agregarBloque('image')} className="px-4 py-2 bg-white text-[#1860FA] rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 cursor-pointer">+ Imagen</button>
                    <button type="button" onClick={() => agregarBloque('youtube')} className="px-4 py-2 bg-white text-[#D82727] rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 cursor-pointer">+ YouTube</button>
                    <button type="button" onClick={() => agregarBloque('instagram')} className="px-4 py-2 bg-white text-pink-600 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 cursor-pointer">+ Instagram</button>
                    <button type="button" onClick={() => agregarBloque('related')} className="px-4 py-2 bg-white text-emerald-600 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 cursor-pointer">+ Relacionado</button>
                  </div>

                  <div className="space-y-6">
                    {bloques.map((b, index) => (
                      <div key={b.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 relative shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-200">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 bg-white px-3 py-1 rounded shadow-sm border border-slate-100">
                            {b.type.toUpperCase()} {b.type === 'text' && `(${(b.valor || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim().length})`}
                          </span>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => moverBloque(index, 'up')} disabled={index === 0} className="text-xs text-slate-400 font-bold hover:text-slate-800 disabled:opacity-20 cursor-pointer">▲</button>
                            <button type="button" onClick={() => moverBloque(index, 'down')} disabled={index === bloques.length - 1} className="text-xs text-slate-400 font-bold hover:text-slate-800 disabled:opacity-20 cursor-pointer">▼</button>
                            <button type="button" onClick={() => eliminarBloque(b.id)} className="text-[10px] font-black text-[#D82727] ml-2 cursor-pointer hover:underline">BORRAR</button>
                          </div>
                        </div>

                        {b.type === 'text' && (
                          <div className="bg-white rounded-xl overflow-hidden border border-slate-100 h-44 mb-10">
                            <ReactQuill theme="snow" value={b.valor} onChange={(v) => updateBloque(b.id, { valor: v })} modules={{toolbar:[[{'header':[2,3,false]}],['bold','italic','underline'],[{'list':'ordered'},{'list':'bullet'}],['link','clean']]}} className="h-full" />
                          </div>
                        )}

                        {b.type === 'image' && (
                          <div className="space-y-4">
                            <div className="flex gap-2 mb-2">
                              <button type="button" onClick={() => updateBloque(b.id, { method: 'file' })} className={`text-[9px] font-black uppercase px-3 py-1 rounded cursor-pointer ${b.method === 'file' ? 'bg-[#1860FA] text-white' : 'bg-slate-200 text-slate-600'}`}>Archivo</button>
                              <button type="button" onClick={() => updateBloque(b.id, { method: 'url' })} className={`text-[9px] font-black uppercase px-3 py-1 rounded cursor-pointer ${b.method === 'url' ? 'bg-[#1860FA] text-white' : 'bg-slate-200 text-slate-600'}`}>URL</button>
                            </div>
                            {b.method === 'file' ? (
                              <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files[0]; if(f) updateBloque(b.id, { file: f, preview: URL.createObjectURL(f) }); }} className="w-full text-xs bg-white border border-slate-200 p-2 rounded-xl cursor-pointer" />
                            ) : (
                              <input type="url" value={b.url || ''} onChange={(e) => updateBloque(b.id, { url: e.target.value })} placeholder="URL de la imagen" className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm focus:border-[#1860FA] outline-none" />
                            )}
                            {(b.preview || b.url) && (
                              <img src={b.method === 'file' ? b.preview : b.url} className="h-32 object-contain bg-white rounded-xl border border-slate-100 p-1" alt="preview" />
                            )}
                            <input type="text" value={b.epigrafe || ''} onChange={(e) => updateBloque(b.id, { epigrafe: e.target.value })} placeholder="Epígrafe o pie de foto (opcional)" className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm italic outline-none focus:border-[#1860FA]" />
                          </div>
                        )}

                        {(b.type === 'youtube' || b.type === 'instagram') && (
                          <div>
                            <input type="url" value={b.url || ''} onChange={(e) => updateBloque(b.id, { url: e.target.value })} placeholder={`Pegar enlace de ${b.type}`} className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#D82727]" />
                          </div>
                        )}

                        {b.type === 'related' && (
                          <div className="space-y-2">
                            {b.articleId ? (
                              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex justify-between items-center">
                                <div>
                                  <span className="text-[10px] font-black text-emerald-600 block uppercase tracking-widest">Noticia Vinculada</span>
                                  <p className="text-sm font-bold text-slate-800">{b.articleTitle}</p>
                                </div>
                                <button type="button" onClick={() => updateBloque(b.id, { articleId: null, articleTitle: '', articleImage: '' })} className="text-[10px] font-black text-[#D82727] bg-white px-3 py-1 rounded shadow-sm border border-red-100 cursor-pointer">CAMBIAR</button>
                              </div>
                            ) : (
                              <>
                                <div className="flex gap-2">
                                  <input type="text" value={b.busqueda || ''} onChange={(e) => updateBloque(b.id, { busqueda: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarNoticiaRelacionada(b.id, b.busqueda))} placeholder="Buscar noticia por título..." className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm outline-none focus:border-[#1860FA]" />
                                  <button type="button" onClick={() => buscarNoticiaRelacionada(b.id, b.busqueda)} className="bg-[#0F172A] text-white px-4 rounded-xl text-xs font-black tracking-widest uppercase cursor-pointer">Buscar</button>
                                </div>
                                {resultadosBusqueda[b.id] && (
                                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden mt-2">
                                    {resultadosBusqueda[b.id].length === 0 ? <p className="text-xs p-3 text-slate-400 font-bold">Sin resultados</p> : resultadosBusqueda[b.id].map(res => (
                                      <div key={res.id} onClick={() => updateBloque(b.id, { articleId: res.id, articleTitle: res.titulo, articleImage: res.imagen_url })} className="p-3 hover:bg-slate-50 cursor-pointer border-b border-slate-100 text-xs font-bold text-slate-700">
                                        <span className="text-[9px] text-[#1860FA] mr-2 tracking-widest">{res.categoria}</span> {res.titulo}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        )}

                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-8 border-t border-slate-100">
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 block">Etiquetas (Tags)</label>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {etiquetas.map(tag => (
                        <span key={tag} className="bg-[#1860FA] text-white text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg flex items-center gap-2 shadow-sm">
                          {tag}
                          <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-300 font-bold text-sm leading-none cursor-pointer">×</button>
                        </span>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={handleTagKeyDown}
                      placeholder="Escribí una etiqueta y presioná Enter o coma (,)"
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-[#1860FA] text-sm transition-colors"
                    />
                  </div>
                </div>

                <button type="submit" disabled={loading} className="w-full bg-[#1860FA] text-white font-black py-6 rounded-2xl hover:bg-blue-700 hover:-translate-y-1 transition-all mt-10 uppercase tracking-[0.2em] text-sm shadow-xl cursor-pointer">
                  {loading ? "PROCESANDO..." : modoEdicionId ? "GUARDAR EDICIÓN" : "PUBLICAR EN HUMOR PARANAENSE"}
                </button>
              </form>
            )}
          </div>
        )}

        {activeTab === 'publicidad' && (
          <div className="animate-fade-in space-y-12">
            <h2 className="text-3xl font-black inline-block tracking-tighter pb-2" style={{ color: '#D82727', borderBottom: '5px solid #1860FA' }}>GESTIÓN DE PUBLICIDADES</h2>
            <form onSubmit={handleAdUpload} className="bg-slate-50 p-8 rounded-4xl border-2 border-dashed border-slate-200 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div><label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block ml-1 mb-2">Subir Archivo</label><input type="file" accept="image/*" onChange={(e) => setAdFile(e.target.files[0])} className="w-full text-xs text-slate-500 bg-white rounded-2xl border border-slate-100 p-2 cursor-pointer" /></div>
                <div><label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block ml-1 mb-2">URL de imagen (opcional)</label><input type="url" value={adLink} onChange={(e) => setAdLink(e.target.value)} className="w-full bg-white border border-slate-100 rounded-2xl px-6 py-4 outline-none text-sm font-bold focus:border-[#D82727]" /></div>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-[#D82727] text-white font-black py-5 rounded-2xl hover:bg-red-700 uppercase tracking-widest text-xs cursor-pointer">{loading ? "SUBIENDO..." : "AÑADIR A PUBLICIDADES"}</button>
            </form>
            <div className="space-y-6">
              <div className="flex items-center gap-4"><span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em]">Anuncios Activos</span><div className="h-px bg-slate-100 grow"></div></div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {adsList.map((ad) => (
                  <div key={ad.id} className="group relative aspect-square rounded-3xl overflow-hidden border border-slate-100 bg-slate-50">
                    <img src={ad.imagen_url} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="Ad" />
                    <div className="absolute inset-0 bg-linear-to-t from-black/90 to-transparent opacity-0 group-hover:opacity-100 transition-all flex flex-col justify-end p-5">
                      <button onClick={() => deleteAd(ad.id, ad.imagen_url)} className="w-full bg-white text-[#D82727] font-black py-3 rounded-xl text-[10px] uppercase cursor-pointer">Eliminar</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'principales' && (
          <div className="animate-fade-in">
             <div className="mb-10"><h2 className="text-3xl font-black inline-block tracking-tighter pb-2" style={{ color: '#D82727', borderBottom: '5px solid #1860FA' }}>GESTIÓN DE PRINCIPALES</h2></div>
            <AdminPrincipales />
          </div>
        )}
      </div>
    </section>
  );
};

export default Admin;