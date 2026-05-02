import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

const Admin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [noticia, setNoticia] = useState({
    titulo: '',
    subtitulo: '',
    contenido: '',
    categoria: '',
    imagenUrl: ''
  });

  const getHtmlCharCount = (html) => {
    if (!html) return 0;
    const text = html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
    return text.length;
  };

  const modules = {
    toolbar: [
      [{ 'font': [] }],
      [{ 'header': [1, 2, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['link', 'image', 'video'],
      ['clean']
    ],
  };

  const formats = [
    'font', 'header', 'bold', 'italic', 'underline', 'strike', 
    'list', 'bullet', 'link', 'image', 'video'
  ];

  const handleEditorChange = (value) => {
    setNoticia({ ...noticia, contenido: value });
  };

  const handleChange = (e) => {
    setNoticia({ ...noticia, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!noticia.categoria) return alert("Elegí una sección");
    setLoading(true);

    try {
      const respuesta = await fetch("http://localhost:8081/api/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(noticia)
      });

      if (respuesta.ok) {
        alert("¡Noticia publicada!");
        navigate('/');
      }
    } catch (error) {
      alert("Error al conectar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-6 py-12">
      <div className="bg-white rounded-3xl p-10 shadow-xl border border-slate-100">
        
        <div className="mb-10">
          <h2 
            className="text-3xl font-black inline-block tracking-tighter pb-2"
            style={{ color: '#1860FA', borderBottom: '4px solid #D82727' }}
          >
            NUEVA PUBLICACIÓN
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-400">Título</label>
              <span className="text-xs font-bold text-slate-500">{noticia.titulo.length} caracteres</span>
            </div>
            <input 
              type="text" 
              name="titulo"
              value={noticia.titulo}
              onChange={handleChange}
              placeholder="Escribe el título de la publicación..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-5 py-4 outline-none focus:border-[#1860FA] focus:ring-2 focus:ring-[#1860FA]/20 transition-all font-bold text-lg text-slate-800"
              required
            />
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-400">Subtítulo</label>
              <span className="text-xs font-bold text-slate-500">{noticia.subtitulo.length} caracteres</span>
            </div>
            <textarea 
              name="subtitulo"
              value={noticia.subtitulo}
              onChange={handleChange}
              placeholder="Escribe un subtítulo para la publicación..."
              rows="2"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-5 py-4 outline-none focus:border-[#1860FA] focus:ring-2 focus:ring-[#1860FA]/20 transition-all text-slate-600 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <select 
              name="categoria" required
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-5 py-4 outline-none focus:border-[#1860FA] focus:ring-2 focus:ring-[#1860FA]/20 transition-all font-bold text-slate-700 cursor-pointer"
              onChange={handleChange} value={noticia.categoria}
            >
              <option value="" disabled hidden>Elegir sección...</option>
              <option value="NOTICIAS">Noticias</option>
              <option value="MEMES">Memes</option>
              <option value="PARANA">Paraná</option>
            </select>
            <input 
              type="url" name="imagenUrl" placeholder="URL de la imagen destacada" required
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-5 py-4 outline-none focus:border-[#1860FA] focus:ring-2 focus:ring-[#1860FA]/20 transition-all text-slate-700"
              onChange={handleChange} value={noticia.imagenUrl}
            />
          </div>

          <div> 
            <div className="flex justify-between mb-2">
              <label className="text-xs font-black uppercase tracking-widest text-slate-400">Cuerpo de la noticia</label>
              <span className="text-xs font-bold text-slate-500">{getHtmlCharCount(noticia.contenido)} caracteres</span>
            </div>
            <div className="bg-white rounded-xl overflow-hidden border border-slate-200 focus-within:border-[#1860FA] focus-within:ring-2 focus-within:ring-[#1860FA]/20 transition-all">
              <ReactQuill 
                theme="snow"
                value={noticia.contenido}
                onChange={handleEditorChange}
                modules={modules}
                formats={formats}
                className="h-80 [&_.ql-toolbar]:border-none [&_.ql-toolbar]:bg-slate-50 [&_.ql-toolbar]:border-b [&_.ql-toolbar]:border-slate-200 [&_.ql-container]:border-none [&_.ql-editor]:text-slate-700 [&_.ql-editor]:text-base"
              />
            </div>
          </div>

          <button 
            type="submit" disabled={loading}
            className="w-full bg-[#1860FA] text-white font-black py-5 rounded-xl hover:bg-blue-700 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 mt-8"
          >
            {loading ? "ENVIANDO..." : "PUBLICAR"}
          </button>
        </form>
      </div>
    </section>
  );
};

export default Admin;