import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

const Admin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [noticia, setNoticia] = useState({
    titulo: '',
    contenido: '',
    categoria: '',
    imagenUrl: ''
  });

  // Configuración de la barra de herramientas (Toolbar)
  const modules = {
    toolbar: [
      [{ 'header': [1, 2, false] }],
      ['bold', 'italic', 'underline', 'strike'], // Negrita, cursiva, subrayado, tachado
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['link', 'clean'] // Links y borrar formato
    ],
  };

  const handleChange = (e) => {
    setNoticia({ ...noticia, [e.target.name]: e.target.value });
  };

  // Función especial para el editor (porque no usa e.target)
  const handleEditorChange = (value) => {
    setNoticia({ ...noticia, contenido: value });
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

        <form onSubmit={handleSubmit} className="space-y-6">
          <input 
            type="text" name="titulo" placeholder="Título de la noticia" required
            className="w-full bg-slate-50 rounded-2xl px-6 py-4 outline-none font-bold"
            onChange={handleChange}
          />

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
              type="text" name="imagenUrl" placeholder="URL de la imagen" required
              className="bg-slate-50 rounded-2xl px-6 py-4 outline-none font-bold"
              onChange={handleChange}
            />
          </div>

          {/* El Editor de Texto Enriquecido */}
          <div className="pb-12"> 
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Cuerpo de la noticia</label>
            <ReactQuill 
              theme="snow"
              value={noticia.contenido}
              onChange={handleEditorChange}
              modules={modules}
              className="h-64 rounded-2xl"
            />
          </div>

          <button 
            type="submit" disabled={loading}
            className="w-full bg-[#1860FA] text-white font-black py-5 rounded-2xl hover:bg-blue-700 transition-all"
          >
            {loading ? "ENVIANDO..." : "PUBLICAR NOTICIA"}
          </button>
        </form>
      </div>
    </section>
  );
};

export default Admin;