import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient'; 

const NoticiaDetalle = () => {
  const { seccion, slug } = useParams();
  
  const [noticia, setNoticia] = useState(null);
  const [noticiasRelacionadas, setNoticiasRelacionadas] = useState([]);
  const [anuncios, setAnuncios] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [adIndex, setAdIndex] = useState(0);
  const [mostrarOpcionesCompartir, setMostrarOpcionesCompartir] = useState(false);


  useEffect(() => {
    const fetchAnuncios = async () => {
      const { data, error } = await supabase
        .from('ads')
        .select('*')
        .eq('activo', true);
      
      if (!error && data) setAnuncios(data);
    };
    fetchAnuncios();
  }, []);


  useEffect(() => {
    if (anuncios.length > 0) {
      const intervaloAd = setInterval(() => {
        setAdIndex((prevIndex) => (prevIndex + 1) % anuncios.length);
      }, 8000);
      return () => clearInterval(intervaloAd);
    }
  }, [anuncios]);

  const getVisibleAds = () => {
    if (anuncios.length === 0) return [];
    const ads = [];
    for (let i = 0; i < 3; i++) {
      ads.push(anuncios[(adIndex + i) % anuncios.length]);
    }
    return ads;
  };


  useEffect(() => {
    window.scrollTo(0, 0);

    const fetchDatos = async () => {
      setLoading(true);
      

      let { data: articulo, error: errArticulo } = await supabase
        .from('articles') 
        .select('*')
        .eq('slug', slug) 
        .maybeSingle(); 

      // Si no encuentra por slug, intentamos buscar por ID 
      if (!articulo && !isNaN(slug)) {
        const { data: retryArticulo } = await supabase
          .from('articles')
          .select('*')
          .eq('id', parseInt(slug))
          .maybeSingle();
        
        if (retryArticulo) articulo = retryArticulo;
      }

      if (articulo) {
        setNoticia(articulo);
        
        // Cargar relacionadas
        const { data: relacionadas } = await supabase
          .from('articles')
          .select('*')
          .neq('id', articulo.id) 
          .order('id', { ascending: false })
          .limit(6);
          
        if (relacionadas) setNoticiasRelacionadas(relacionadas);
      } else {
        console.error("No se encontró la noticia");
      }
      
      setLoading(false);
    };

    if (slug) fetchDatos();
  }, [seccion, slug]);

  const copiarEnlace = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      alert("Enlace copiado al portapapeles.");
    } catch (error) {
      console.error("Error al copiar:", error);
    }
  };

  if (loading) return <div className="flex justify-center py-20 font-black text-slate-400 animate-pulse">CARGANDO NOTICIA...</div>;
  if (!noticia) return <div className="text-center py-20 font-bold text-slate-500">Noticia no encontrada.</div>;

  const currentUrl = encodeURIComponent(window.location.href);
  const currentTitle = encodeURIComponent(noticia.titulo || "Humor Paranaense");
  const claseBotonCircular = "flex items-center justify-center w-8 h-8 rounded-full border-[1.5px] border-[#1860FA] text-[#1860FA] hover:bg-[#1860FA] hover:text-white transition-all duration-300 shrink-0 cursor-pointer";

  return (
    <article className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12 animate-fade-in-up">
      <Link 
        to="/" 
        className="group flex items-center gap-2 text-[#1860FA] font-black text-[10px] tracking-[0.3em] uppercase mb-10 hover:-translate-x-1 transition-transform duration-300 w-fit"
      >
        <span>←</span> VOLVER AL INICIO
      </Link>
      
      <header className="mb-4 w-full">
        <div className="flex items-center gap-3 mb-6">
          <span className="bg-[#D82727] text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-sm">
            {noticia.categoria || "SIN CATEGORÍA"}
          </span>
        </div>

        <h1 className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tighter leading-[1.05] mb-6 max-w-4xl text-black">
          {noticia.titulo}
        </h1>

        {noticia.subtitulo && (
          <p className="text-xl md:text-2xl text-slate-600 leading-relaxed font-medium mb-6 max-w-4xl">
            {noticia.subtitulo}
          </p>
        )}

        <div className="flex items-center gap-4 text-slate-400 font-bold text-[11px] uppercase tracking-widest border-t border-slate-100 pt-4 mt-2 max-w-4xl">
          <span>
            {new Date(noticia.fecha_creacion || noticia.created_at).toLocaleDateString('es-AR', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
          </span>
          <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
          <span>Humor Paranaense</span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 relative">
        <div className="lg:col-span-8 min-w-0">
          <div className="mb-6 relative group">
            <img 
              src={noticia.imagen_url || 'https://via.placeholder.com/800x450'} 
              className="w-full aspect-video object-cover rounded-3xl shadow-lg"
              alt={noticia.titulo}
            />
          </div>

  
          <div className="flex items-center mb-10 pl-4 border-l-[1.5px] border-slate-200 h-8">
            <div className={`flex items-center gap-3 transition-all duration-500 ${mostrarOpcionesCompartir ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
              <button onClick={() => setMostrarOpcionesCompartir(true)} className={claseBotonCircular}>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
              </button>
              <span className="text-[#1860FA] text-sm font-bold cursor-pointer" onClick={() => setMostrarOpcionesCompartir(true)}>Compartir</span>
            </div>

        
            <div className={`flex items-center gap-2 transition-all duration-500 ${mostrarOpcionesCompartir ? 'opacity-100' : 'opacity-0 pointer-events-none hidden'}`}>
              <button onClick={() => setMostrarOpcionesCompartir(false)} className={claseBotonCircular}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
         
              <a href={`https://api.whatsapp.com/send?text=${currentTitle}%20${currentUrl}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular}>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
              </a>
            </div>
          </div>

          <div 
            className="text-lg text-slate-800 leading-loose space-y-6 font-normal mb-16
                       [&>p]:mb-6 [&>h2]:text-2xl [&>h2]:font-black [&>h2]:mt-10
                       [&_a]:text-[#1860FA] [&_a]:underline [&_strong]:font-black"
            dangerouslySetInnerHTML={{ __html: noticia.contenido }}
          />
        </div>

       
        <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-8 pt-8 lg:pt-0">
          <div className="sticky top-32 flex flex-col space-y-6">
            {getVisibleAds().map((ad, index) => (
              <a 
                key={`${ad.id}-${index}`}
                href={ad.link_url} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="block w-full overflow-hidden rounded-2xl border border-slate-100 hover:-translate-y-1 transition-all duration-500"
              >
                <img src={ad.imagen_url} alt="Publicidad" className="w-full h-auto object-cover aspect-square" />
              </a>
            ))}
          </div>
        </aside>
      </div>
    </article>
  );
};

export default NoticiaDetalle;