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
  
  const [noticia, setNoticia] = useState({
    titulo: '',
    subtitulo: '',
    contenido: '',
    categoria: ''
  });
  const [noticiaFile, setNoticiaFile] = useState(null);

  const [adFile, setAdFile] = useState(null);
  const [adLink, setAdLink] = useState('');
  const [adsList, setAdsList] = useState([]);

  useEffect(() => {
    if (activeTab === 'publicidad') {
      fetchAds();
    }
  }, [activeTab]);

  const fetchAds = async () => {
    const { data } = await supabase
      .from('ads')
      .select('*')
      .order('created_at', { ascending: false });
    setAdsList(data || []);
  };

  const getHtmlCharCount = (html) => {
    if (!html) return 0;
    const text = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    return text.length;
  };

  const handleEditorChange = (value) => setNoticia({ ...noticia, contenido: value });
  const handleChange = (e) => setNoticia({ ...noticia, [e.target.name]: e.target.value });

  const handleSubmitNoticia = async (e) => {
    e.preventDefault();
    if (!noticia.categoria) return alert("Elegí una sección");
    if (!noticiaFile) return alert("Seleccioná una imagen destacada");
    
    setLoading(true);
    try {
      const fileExt = noticiaFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `noticias/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('publicidades')
        .upload(filePath, noticiaFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('publicidades')
        .getPublicUrl(filePath);

      const slugGenerado = generarSlug(noticia.titulo);

      const { error } = await supabase.from('articles').insert([{
        titulo: noticia.titulo,
        subtitulo: noticia.subtitulo,
        contenido: noticia.contenido,
        categoria: noticia.categoria,
        imagen_url: publicUrl,
        slug: slugGenerado,
        orden_categoria: 0, // Nacen en 0, se ordenan desde el panel Drag & Drop
        orden_home: 0
      }]);

      if (!error) {
        alert("¡Noticia publicada!");
        setNoticia({ titulo: '', subtitulo: '', contenido: '', categoria: '' });
        setNoticiaFile(null);
        navigate('/');
      } else throw error;
    } catch (error) {
      alert("Error al publicar la noticia.");
    } finally { setLoading(false); }
  };

  const handleAdUpload = async (e) => {
    e.preventDefault();
    if (!adFile) return alert("Seleccioná una imagen");
    setLoading(true);

    try {
      const fileExt = adFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `anuncios/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('publicidades')
        .upload(filePath, adFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('publicidades')
        .getPublicUrl(filePath);

      const { error: dbError } = await supabase.from('ads').insert([{
        imagen_url: publicUrl,
        link_url: adLink || '#',
        activo: true
      }]);

      if (dbError) throw dbError;

      alert("Publicidad cargada con éxito");
      setAdFile(null);
      setAdLink('');
      fetchAds();
    } catch (err) {
      alert("Error al subir publicidad");
    } finally { setLoading(false); }
  };

  const deleteAd = async (id, url) => {
    if (!confirm("¿Estás seguro de que quieres eliminar este anuncio de la biblioteca?")) return;
    setLoading(true);
    try {
      const fileName = url.split('/').pop();
      await supabase.storage.from('publicidades').remove([`anuncios/${fileName}`]);
      await supabase.from('ads').delete().eq('id', id);
      fetchAds();
    } catch (error) {
      alert("Error al eliminar");
    } finally { setLoading(false); }
  };

  const modules = {
    toolbar: [[{ 'font': [] }], [{ 'header': [1, 2, false] }], ['bold', 'italic', 'underline', 'strike'], [{ 'list': 'ordered'}, { 'list': 'bullet' }], ['link', 'image', 'video'], ['clean']],
  };

  const formats = ['font', 'header', 'bold', 'italic', 'underline', 'strike', 'list', 'bullet', 'link', 'image', 'video'];

  return (
    <section className="max-w-5xl mx-auto px-6 py-12">
      {/* Pestañas de Navegación */}
      <div className="flex flex-wrap gap-4 mb-8">
        <button 
          onClick={() => setActiveTab('principales')}
          className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all ${activeTab === 'principales' ? 'bg-slate-800 text-white shadow-xl -translate-y-0.5' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
        >
          Principales
        </button>
        <button 
          onClick={() => setActiveTab('noticia')}
          className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all ${activeTab === 'noticia' ? 'bg-[#1860FA] text-white shadow-xl -translate-y-0.5' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
        >
          Publicaciones
        </button>
        <button 
          onClick={() => setActiveTab('publicidad')}
          className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all ${activeTab === 'publicidad' ? 'bg-[#D82727] text-white shadow-xl -translate-y-0.5' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
        >
          Publicidades
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] p-10 shadow-2xl border border-slate-50">
        
        {/* VISTA 1: CREAR NOTICIA */}
        {activeTab === 'noticia' && (
          <div className="animate-fade-in">
            <div className="mb-10">
              <h2 className="text-3xl font-black inline-block tracking-tighter pb-2" style={{ color: '#1860FA', borderBottom: '5px solid #D82727' }}>
                NUEVA PUBLICACIÓN
              </h2>
            </div>

            <form onSubmit={handleSubmitNoticia} className="space-y-8">
              <div className="grid grid-cols-1 gap-8">
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Título</label>
                    <span className="text-[10px] font-bold text-slate-300">{noticia.titulo.length} caracteres</span>
                  </div>
                  <input type="text" name="titulo" value={noticia.titulo} onChange={handleChange} placeholder="Escribe el título..." className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-5 outline-none focus:border-[#1860FA] transition-all font-black text-xl text-slate-800" required />
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Subtítulo</label>
                    <span className="text-[10px] font-bold text-slate-300">{noticia.subtitulo.length} caracteres</span>
                  </div>
                  <textarea name="subtitulo" value={noticia.subtitulo} onChange={handleChange} placeholder="Escribe un subtítulo descriptivo..." rows="2" className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 outline-none focus:border-[#1860FA] transition-all text-slate-600 resize-none font-medium" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                   <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2 mb-2 block">Sección</label>
                   <select 
                    name="categoria" 
                    required 
                    className={`w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-5 outline-none cursor-pointer appearance-none transition-all ${!noticia.categoria ? 'font-medium text-slate-400' : 'font-black text-slate-700'}`} 
                    onChange={handleChange} 
                    value={noticia.categoria}
                  >
                    <option value="" disabled hidden>Elegir sección...</option>
                    <option value="NOTICIAS">NOTICIAS</option>
                    <option value="MEMES">MEMES</option>
                    <option value="PARANA">PARANÁ</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2 mb-2 block">Imagen de Portada</label>
                  <div className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 flex items-center h-16.5">
                    <input 
                      type="file" 
                      accept="image/*" 
                      required 
                      onChange={(e) => setNoticiaFile(e.target.files[0])} 
                      className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-[#1860FA] file:text-white hover:file:bg-blue-700 cursor-pointer" 
                    />
                  </div>
                </div>
              </div>

              <div> 
                <div className="flex justify-between mb-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cuerpo de la nota</label>
                  <span className="text-[10px] font-bold text-slate-300">{getHtmlCharCount(noticia.contenido)} caracteres</span>
                </div>
                <div className="bg-white rounded-2xl overflow-hidden border border-slate-100 focus-within:border-[#1860FA] transition-all">
                  <ReactQuill theme="snow" value={noticia.contenido} onChange={handleEditorChange} modules={modules} formats={formats} className="h-96" />
                </div>
              </div>

              <button type="submit" disabled={loading} className="w-full bg-[#1860FA] text-white font-black py-6 rounded-2xl hover:bg-blue-700 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 mt-10 uppercase tracking-[0.2em] text-sm cursor-pointer">
                {loading ? "PROCESANDO..." : "PUBLICAR EN HUMOR PARANAENSE"}
              </button>
            </form>
          </div>
        )}

        {/* VISTA 2: PUBLICIDADES */}
        {activeTab === 'publicidad' && (
          <div className="animate-fade-in space-y-12">
            <div className="mb-10">
              <h2 className="text-3xl font-black inline-block tracking-tighter pb-2" style={{ color: '#D82727', borderBottom: '5px solid #1860FA' }}>
                GESTIÓN DE PUBLICIDADES
              </h2>
            </div>

            <form onSubmit={handleAdUpload} className="bg-slate-50 p-8 rounded-4xl border-2 border-dashed border-slate-200 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block ml-1">Subir Archivo</label>
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => setAdFile(e.target.files[0])} 
                    className="w-full text-xs text-slate-500 file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:bg-[#D82727] file:text-white hover:file:bg-red-700 cursor-pointer bg-white rounded-2xl border border-slate-100 p-2" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block ml-1">URL de imagen (opcional)</label>
                  <input 
                    type="url" 
                    value={adLink} 
                    onChange={(e) => setAdLink(e.target.value)} 
                    placeholder="https://ejemplo.com" 
                    className="w-full bg-white border border-slate-100 rounded-2xl px-6 py-4 outline-none text-sm font-bold focus:border-[#D82727] transition-all" 
                  />
                </div>
              </div>
              <button 
                type="submit" 
                disabled={loading} 
                className="w-full bg-[#D82727] text-white font-black py-5 rounded-2xl hover:bg-red-700 hover:shadow-xl transition-all disabled:bg-slate-200 uppercase tracking-widest text-xs cursor-pointer"
              >
                {loading ? "SUBIENDO..." : "AÑADIR A PUBLICIDADES"}
              </button>
            </form>

            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em]">Anuncios Activos</span>
                <div className="h-px bg-slate-100 grow"></div>
              </div>

              {adsList.length === 0 ? (
                <div className="text-center py-20 bg-slate-50 rounded-4xl border border-slate-100">
                   <p className="text-slate-400 font-black uppercase tracking-widest text-xs">La biblioteca está vacía</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {adsList.map((ad) => (
                    <div key={ad.id} className="group relative aspect-square rounded-3xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50 transition-all hover:shadow-2xl">
                      <img 
                        src={ad.imagen_url} 
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                        alt="Ad" 
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-5">
                        <p className="text-[9px] text-white/60 font-bold truncate mb-4">{ad.link_url}</p>
                        <button 
                          onClick={() => deleteAd(ad.id, ad.imagen_url)} 
                          className="w-full bg-white text-[#D82727] font-black py-3 rounded-xl text-[10px] uppercase tracking-widest hover:bg-red-50 transition-colors flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VISTA 3: PRINCIPALES (DRAG & DROP) */}
        {activeTab === 'principales' && (
          <div className="animate-fade-in">
             <div className="mb-10">
              <h2 className="text-3xl font-black inline-block tracking-tighter pb-2" style={{ color: '#0F172A', borderBottom: '5px solid #1860FA' }}>
                GESTIÓN DE PORTADAS
              </h2>
            </div>
            <AdminPrincipales />
          </div>
        )}

      </div>
    </section>
  );
};

export default Admin;