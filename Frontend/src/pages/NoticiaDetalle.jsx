import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient'; 

const NoticiaDetalle = () => {
  // 1. CAPTURA DE NUEVAS VARIABLES DE URL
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
      
      if (!error && data && data.length > 0) {
        setAnuncios(data);
      }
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

  // 2. NUEVA LÓGICA DE BÚSQUEDA POR SLUG
  useEffect(() => {
    window.scrollTo(0, 0);

    const fetchDatos = async () => {
      setLoading(true);
      
      const { data: articulo, error: errArticulo } = await supabase
        .from('articles') 
        .select('*')
        .ilike('categoria', seccion) // Busca la categoría sin importar mayúsculas
        .ilike('slug', slug)         // Busca el slug sin importar mayúsculas
        .single(); 

      if (errArticulo) {
        console.error("Error al cargar la noticia:", errArticulo.message);
      } else if (articulo) {
        setNoticia(articulo);
        
        // Búsqueda de relacionadas excluyendo el ID de la noticia actual
        const { data: relacionadas, error: errRelacionadas } = await supabase
          .from('articles')
          .select('*')
          .neq('id', articulo.id) 
          .order('id', { ascending: false })
          .limit(6);
          
        if (!errRelacionadas) {
          setNoticiasRelacionadas(relacionadas);
        }
      }
      setLoading(false);
    };

    if (seccion && slug) {
      fetchDatos();
    }
  }, [seccion, slug]);

  const copiarEnlace = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      alert("Enlace copiado al portapapeles.");
    } catch (error) {
      console.error("Error al copiar:", error);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20 font-black text-slate-400">CARGANDO NOTICIA...</div>;
  }

  if (!noticia) {
    return <div className="text-center py-20 font-bold text-slate-500">Noticia no encontrada.</div>;
  }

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

        <h1 
          className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tighter leading-[1.05] mb-6 max-w-4xl break-words"
          style={{ color: '#000000' }}
        >
          {noticia.titulo}
        </h1>

        {noticia.subtitulo && (
          <p className="text-xl md:text-2xl text-slate-600 leading-relaxed font-medium mb-6 max-w-4xl break-words">
            {noticia.subtitulo}
          </p>
        )}

        <div className="flex items-center gap-4 text-slate-400 font-bold text-[11px] uppercase tracking-widest border-t border-slate-100 pt-4 mt-2 max-w-4xl">
          <span>
            {new Date(noticia.fecha_creacion || noticia.fechaCreacion || noticia.created_at).toLocaleDateString('es-AR', {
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
              src={noticia.imagen_url || noticia.imagenUrl || noticia.imagen} 
              className="w-full aspect-[16/9] object-cover rounded-3xl shadow-lg relative z-10"
              alt={noticia.titulo}
            />
          </div>

          <div className="flex items-center mb-10 pl-4 border-l-[1.5px] border-slate-200 h-8">
            
            <div className={`flex items-center gap-3 transition-all duration-500 ease-out origin-left ${mostrarOpcionesCompartir ? 'max-w-0 opacity-0 scale-50 pointer-events-none' : 'max-w-[200px] opacity-100 scale-100'}`}>
              <button 
                onClick={() => setMostrarOpcionesCompartir(true)}
                className={claseBotonCircular}
                aria-label="Compartir noticia"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
              </button>
              <span className="text-[#1860FA] text-sm font-bold cursor-pointer" onClick={() => setMostrarOpcionesCompartir(true)}>
                Compartir
              </span>
            </div>

            <div className={`flex items-center gap-2 overflow-hidden transition-all duration-500 ease-out origin-left ${mostrarOpcionesCompartir ? 'max-w-[400px] opacity-100 scale-100' : 'max-w-0 opacity-0 scale-50 pointer-events-none'}`}>
              
              <button onClick={() => setMostrarOpcionesCompartir(false)} className={claseBotonCircular}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular}>
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"></path>
                </svg>
              </a>
              
              <a href={`https://twitter.com/intent/tweet?url=${currentUrl}&text=${currentTitle}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular}>
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                </svg>
              </a>
              
              <button onClick={copiarEnlace} className={claseBotonCircular}>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path>
                </svg>
              </button>
              
              <a href={`https://api.whatsapp.com/send?text=${currentTitle}%20${currentUrl}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular}>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"></path>
                </svg>
              </a>
              
              <a href={`https://t.me/share/url?url=${currentUrl}&text=${currentTitle}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular}>
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M21.543 3.513c-.22-.163-.51-.214-.77-.134L2.096 9.176c-.46.15-.758.58-.737 1.05.02.47.355.867.828.98L6.8 12.333l1.883 5.86c.14.44.544.737 1.006.737.135 0 .27-.027.398-.08l3.05-1.28 4.6 3.84c.184.154.417.236.653.236.19 0 .382-.054.55-.164.33-.217.514-.6.486-1.002L19.434 2.6c.218-.558.12-1.2-.284-1.523l-1.077-.1zM8.508 13.565l-2.92-1.03 12.1-4.83-9.18 5.86zm1.18 4.095l-1.02-3.176 8.7-5.552-7.68 8.728z"></path>
                </svg>
              </a>
            </div>

          </div>

          <div 
            className="text-lg text-slate-800 leading-loose space-y-6 font-normal mb-16 break-words overflow-hidden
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
                {noticiasRelacionadas.map((relacionada) => {
                  // 3. RUTAS DINÁMICAS PARA NOTICIAS RELACIONADAS
                  const seccionRelUrl = relacionada.categoria ? relacionada.categoria.toLowerCase() : 'noticias';
                  const slugRelUrl = relacionada.slug || relacionada.id;
                  
                  return (
                    <Link key={relacionada.id} to={`/${seccionRelUrl}/${slugRelUrl}`} className="block h-full">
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
                              {new Date(relacionada.fecha_creacion || relacionada.fechaCreacion || relacionada.created_at).toLocaleDateString('es-AR', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric'
                              })}
                            </span>
                            
                            <div className="text-[#1860FA] font-black text-[10px] flex items-center gap-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300">
                              LEER <span>→</span>
                            </div>
                          </div>
                        </div>

                      </article>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>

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
                  className="w-full h-auto object-cover animate-fade-in aspect-square" 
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