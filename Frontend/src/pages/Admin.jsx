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

  // Función para contar caracteres reales (ignora etiquetas HTML como <p>, <strong>, etc.)
  const getCharCount = (html) => {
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

  const handleEditorChange = (field, value) => {
    setNoticia({ ...noticia, [field]: value });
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
      <div className="bg-white rounded-4xl p-10 shadow-2xl border border-slate-100">
        <h2 className="text-3xl font-black text-slate-800 mb-8 tracking-tighter">NUEVA PUBLICACIÓN</h2>

        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Título con Editor */}
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Título</label>
              <span className="text-[10px] font-bold text-slate-500">{getCharCount(noticia.titulo)} caracteres</span>
            </div>
            <ReactQuill 
              theme="snow"
              value={noticia.titulo}
              onChange={(val) => handleEditorChange('titulo', val)}
              modules={modules}
              formats={formats}
              className="h-32 rounded-2xl"
            />
          </div>

          {/* Subtítulo con Editor */}
          <div>
            <div className="flex justify-between mb-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Subtítulo</label>
              <span className="text-[10px] font-bold text-slate-500">{getCharCount(noticia.subtitulo)} caracteres</span>
            </div>
            <ReactQuill 
              theme="snow"
              value={noticia.subtitulo}
              onChange={(val) => handleEditorChange('subtitulo', val)}
              modules={modules}
              formats={formats}
              className="h-32 rounded-2xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <select 
              name="categoria" required
              className="bg-slate-50 rounded-2xl px-6 py-4 outline-none font-bold"
              onChange={handleChange} value={noticia.categoria}
            >
              <option value="" disabled hidden>Elegir sección...</option>
              <option value="NOTICIAS">Noticias</option>
              <option value="MEMES">Memes</option>
              <option value="PARANA">Paraná</option>
            </select>
            <input 
              type="text" name="imagenUrl" placeholder="URL de la imagen destacada" required
              className="bg-slate-50 rounded-2xl px-6 py-4 outline-none font-bold"
              onChange={handleChange}
            />
          </div>

          {/* Cuerpo con Editor */}
          <div> 
            <div className="flex justify-between mb-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Cuerpo de la noticia</label>
              <span className="text-[10px] font-bold text-slate-500">{getCharCount(noticia.contenido)} caracteres</span>
            </div>
            <ReactQuill 
              theme="snow"
              value={noticia.contenido}
              onChange={(val) => handleEditorChange('contenido', val)}
              modules={modules}
              formats={formats}
              className="h-96 rounded-2xl"
            />
          </div>

          <button 
            type="submit" disabled={loading}
            className="w-full bg-[#1860FA] text-white font-black py-5 rounded-2xl hover:bg-blue-700 transition-all mt-12"
          >
            {loading ? "ENVIANDO..." : "PUBLICAR NOTICIA"}
          </button>
        </form>
      </div>
    </section>
  );
};

export default Admin;