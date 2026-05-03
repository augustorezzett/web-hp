import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient'; 

const NoticiaDetalle = () => {
  const { id } = useParams();
  const [noticia, setNoticia] = useState(null);
  const [noticiasRelacionadas, setNoticiasRelacionadas] = useState([]);
  const [anuncios, setAnuncios] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [adIndex, setAdIndex] = useState(0);

  // 1. Efecto para cargar Publicidades dinámicas
  useEffect(() => {
    const fetchAnuncios = async () => {
      const { data, error } = await supabase
        .from('ads')
        .select('*')
        .eq('activo', true);
      
      if (!error && data && data.length > 0) {
        setAnuncios(data);
      }
    };
    fetchAnuncios();
  }, []);

  // 2. Rotación de ads (Mostrando 3 a la vez)
  useEffect(() => {
    if (anuncios.length > 0) {
      const intervaloAd = setInterval(() => {
        setAdIndex((prevIndex) => (prevIndex + 1) % anuncios.length);
      }, 8000);
      return () => clearInterval(intervaloAd);
    }
  }, [anuncios]);

  // Función auxiliar para obtener los 3 anuncios a mostrar
  const getVisibleAds = () => {
    if (anuncios.length === 0) return [];
    const ads = [];
    for (let i = 0; i < 3; i++) {
      ads.push(anuncios[(adIndex + i) % anuncios.length]);
    }
    return ads;
  };

  // 3. Carga de noticia y relacionadas
  useEffect(() => {
    window.scrollTo(0, 0);

    const fetchDatos = async () => {
      setLoading(true);
      
      const { data: articulo, error: errArticulo } = await supabase
        .from('articles') 
        .select('*')
        .eq('id', id)
        .single(); 

      if (errArticulo) {
        console.error("Error al cargar la noticia:", errArticulo);
      } else {
        setNoticia(articulo);
        
        const { data: relacionadas, error: errRelacionadas } = await supabase
          .from('articles')
          .select('*')
          .neq('id', id)
          .order('id', { ascending: false })
          .limit(6);
          
        if (!errRelacionadas) {
          setNoticiasRelacionadas(relacionadas);
        }
      }
      setLoading(false);
    };

    fetchDatos();
  }, [id]);

  if (loading) {
    return <div className="flex justify-center py-20 font-black text-slate-400">CARGANDO NOTICIA...</div>;
  }

  if (!noticia) {
    return <div className="text-center py-20 font-bold text-slate-500">Noticia no encontrada.</div>;
  }

  return (
    <article className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 animate-fade-in-up">
      
      <Link 
        to="/" 
        className="group flex items-center gap-2 text-[#1860FA] font-black text-[10px] tracking-[0.3em] uppercase mb-10 hover:-translate-x-1 transition-transform duration-300 w-fit"
      >
        <span>←</span> VOLVER AL INICIO
      </Link>
      
      <header className="mb-8 w-full">
        <div className="flex items-center gap-3 mb-6">
          <span className="bg-[#D82727] text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-sm">
            {noticia.categoria || "SIN CATEGORÍA"}
          </span>
        </div>

        <h1 
          className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tighter leading-[1.05] mb-6 max-w-4xl"
          style={{ color: '#000000' }}
        >
          {noticia.titulo}
        </h1>

        {noticia.subtitulo && (
          <p className="text-xl md:text-2xl text-slate-600 leading-relaxed font-medium mb-6 max-w-4xl">
            {noticia.subtitulo}
          </p>
        )}

        <div className="flex items-center gap-4 text-slate-400 font-bold text-[11px] uppercase tracking-widest border-t border-slate-100 pt-4 mt-2 max-w-4xl">
          <span>{new Date(noticia.fecha_creacion || noticia.fechaCreacion || noticia.created_at).toLocaleDateString('es-AR')}</span>
          <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
          <span>Humor Paranaense</span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 relative">
        
        <div className="lg:col-span-8">
          
          <div className="mb-10 relative group">
            <img 
              src={noticia.imagen_url || noticia.imagenUrl || noticia.imagen} 
              className="w-full aspect-[16/9] object-cover rounded-3xl shadow-lg relative z-10"
              alt={noticia.titulo}
            />
          </div>

          <div 
            className="text-lg text-slate-800 leading-loose space-y-6 font-normal mb-16
                       [&>p]:mb-6
                       [&>h2]:text-2xl [&>h2]:font-black [&>h2]:text-black [&>h2]:mt-10 [&>h2]:mb-4
                       [&>h3]:text-xl [&>h3]:font-black [&>h3]:text-black [&>h3]:mt-8 [&>h3]:mb-4
                       [&>ul]:list-disc [&>ul]:ml-6 [&>ul]:mb-6
                       [&>ol]:list-decimal [&>ol]:ml-6 [&>ol]:mb-6
                       [&_a]:text-[#1860FA] [&_a]:underline [&_a]:font-semibold hover:[&_a]:text-blue-800
                       [&_strong]:text-black [&_strong]:font-black
                       [&_img]:rounded-2xl [&_img]:my-8 [&_img]:w-full [&_img]:shadow-md"
            dangerouslySetInnerHTML={{ __html: noticia.contenido }}
          />

          {noticiasRelacionadas.length > 0 && (
            <div className="pt-8 border-t border-slate-200">
              
              <h3 className="text-lg md:text-xl font-black text-black mb-6 tracking-tighter uppercase flex items-center">
                <div className="flex mr-3">
                  <span className="w-1.5 h-5 bg-[#1860FA]"></span>
                  <span className="w-1.5 h-5 bg-[#D82727]"></span>
                </div>
                Por si no lo viste...
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {noticiasRelacionadas.map((relacionada) => (
                  <Link key={relacionada.id} to={`/noticia/${relacionada.id}`} className="block h-full">
                    <article className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-500 border border-slate-100 cursor-pointer flex flex-col h-full">
                      
                      <div className="relative overflow-hidden aspect-video">
                        <img 
                          src={relacionada.imagen_url || relacionada.imagenUrl || relacionada.imagen || 'https://via.placeholder.com/400x225'} 
                          alt={relacionada.titulo}
                          className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700 ease-in-out"
                        />
                        <div className="absolute inset-0 bg-[#1860FA]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                        
                        <span className="absolute top-3 left-3 bg-[#D82727] text-white text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest shadow-lg">
                          {relacionada.categoria || "SIN CATEGORÍA"}
                        </span>
                      </div>

                      <div className="p-4 flex flex-col grow">
                        <h4 className="text-base font-black text-slate-800 leading-tight group-hover:text-[#1860FA] transition-colors duration-300 break-words text-left">
                          {relacionada.titulo}
                        </h4>
                        
                        <div className="mt-auto pt-4 border-t border-slate-50 flex items-center justify-between">
                          <span className="text-[9px] font-bold text-slate-400 uppercase">
                            {new Date(relacionada.fecha_creacion || relacionada.fechaCreacion || relacionada.created_at).toLocaleDateString('es-AR')}
                          </span>
                          
                          <div className="text-[#1860FA] font-black text-[10px] flex items-center gap-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300">
                            LEER <span>→</span>
                          </div>
                        </div>
                      </div>

                    </article>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Dinámico con 3 anuncios verticales */}
        <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-8 pt-8 lg:pt-0">
          <div className="sticky top-32 flex flex-col space-y-6">
            {getVisibleAds().map((ad, index) => (
              <a 
                key={`${ad.id}-${index}`}
                href={ad.link_url} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="block w-full overflow-hidden rounded-2xl shadow-sm hover:shadow-md transition-all duration-500 bg-slate-50 border border-slate-100 hover:-translate-y-1"
              >
                <img 
                  src={ad.imagen_url} 
                  alt="Publicidad HP"
                  className="w-full h-auto object-cover animate-fade-in aspect-[4/5]" 
                />
              </a>
            ))}
          </div>
        </aside>

      </div>
    </article>
  );
};

export default NoticiaDetalle;