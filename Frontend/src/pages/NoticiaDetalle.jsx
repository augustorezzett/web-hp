import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient'; 
import Interacciones from '../components/Interacciones';
import NoticiaCard from '../components/NoticiaCard';
import BannerPublicidad from '../components/BannerPublicidad';

const fallbackImg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='450' viewBox='0 0 800 450'%3E%3Crect width='800' height='450' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='24px' font-weight='bold' fill='%2394a3b8'%3EIMAGEN NO DISPONIBLE%3C/text%3E%3C/svg%3E";
const fallbackImgSmall = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150' viewBox='0 0 150 150'%3E%3Crect width='150' height='150' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='14px' font-weight='bold' fill='%2394a3b8'%3ESIN FOTO%3C/text%3E%3C/svg%3E";

const shuffleArray = (array) => {
  let shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const NoticiaDetalle = () => {
  const { seccion, slug } = useParams();
  
  const [noticia, setNoticia] = useState(null);
  const [ads, setAds] = useState({}); 
  const [bannerAd, setBannerAd] = useState(null);
  const bannerPublicacionId = useRef(null);
  const [brokenAds, setBrokenAds] = useState({});
  const [brokenBanner, setBrokenBanner] = useState(false);
  
  const [masActualidad, setMasActualidad] = useState([]);
  const [actualidadPage, setActualidadPage] = useState(0); 
  const [mobileActualidadIndex, setMobileActualidadIndex] = useState(0); 
  const [animatingActualidad, setAnimatingActualidad] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mostrarOpcionesCompartirTop, setMostrarOpcionesCompartirTop] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);

    const fetchDatosSincronizados = async () => {
      setLoading(true);
      
      const pArticulo = supabase.from('articles').select('*').eq('slug', slug).maybeSingle();
      const pAds = supabase.from('ads').select('*').eq('activo', true).eq('ubicacion', 'noticia_detalle');
      const pConfig = supabase.from('ad_config').select('aleatorio').eq('ubicacion', 'noticia_detalle').maybeSingle();
      const pActualidad = supabase.from('articles').select('*').neq('slug', slug).order('id', { ascending: false }).limit(9);

      const [resArticulo, resAds, resConfig, resActualidad] = await Promise.all([pArticulo, pAds, pConfig, pActualidad]);

      let articulo = resArticulo.data;

      if (!articulo && !isNaN(slug)) {
        const { data: retryArticulo } = await supabase.from('articles').select('*').eq('id', parseInt(slug)).maybeSingle();
        if (retryArticulo) articulo = retryArticulo;
      }

      if (articulo) setNoticia(articulo);
      else console.error("No se encontró la noticia");

      if (resAds.data) {
        const isRandom = resConfig.data?.aleatorio || false;
        const adsMap = {};
        const bannersPublicacion = [];
        let regularAds = [];

        resAds.data.forEach(ad => {
          if (ad.es_banner) bannersPublicacion.push(ad);
          else regularAds.push(ad);
        });
        bannersPublicacion.sort((a, b) => Number(a.slot_index) - Number(b.slot_index));

        let banner = null;
        if (bannersPublicacion.length > 0) {
          const claveRotacion = 'banner-publicaciones-siguiente';
          let indice = 0;

          if (bannerPublicacionId.current) {
            banner = bannersPublicacion.find(ad => ad.id === bannerPublicacionId.current) || null;
          } else {
            try {
              const indiceGuardado = Number(window.localStorage.getItem(claveRotacion));
              if (Number.isInteger(indiceGuardado) && indiceGuardado >= 0) {
                indice = indiceGuardado % bannersPublicacion.length;
              }
              window.localStorage.setItem(
                claveRotacion,
                String((indice + 1) % bannersPublicacion.length)
              );
            } catch (storageError) {
              console.warn('No se pudo guardar la rotación de banners de publicaciones:', storageError);
            }

            banner = bannersPublicacion[indice];
            bannerPublicacionId.current = banner.id;
          }
        }

        const occupiedSlots = regularAds.map(ad => Number(ad.slot_index));
        
        if (isRandom) {
          regularAds = shuffleArray(regularAds);
        }

        regularAds.forEach((ad, i) => {
          const targetSlot = isRandom ? occupiedSlots[i] : Number(ad.slot_index);
          adsMap[targetSlot] = ad;
        });

        setAds(adsMap);
        setBannerAd(banner);
      }
      
      setBrokenAds({});
      setBrokenBanner(false);

      if (resActualidad.data) setMasActualidad(resActualidad.data);

      setLoading(false);
    };

    if (slug) fetchDatosSincronizados();
  }, [slug]);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // --- Lógica de Navegación "Más Actualidad" ---
  const animatePageChange = (callback) => {
    setAnimatingActualidad(true);
    setTimeout(() => {
      callback();
      setAnimatingActualidad(false);
    }, 250);
  };

  const nextActualidadDesktop = () => {
    const totalPages = Math.ceil(masActualidad.length / 3);
    if (totalPages <= 1) return;
    animatePageChange(() => {
      setActualidadPage((prev) => (prev + 1) % totalPages);
    });
  };

  const prevActualidadDesktop = () => {
    const totalPages = Math.ceil(masActualidad.length / 3);
    if (totalPages <= 1) return;
    animatePageChange(() => {
      setActualidadPage((prev) => (prev - 1 + totalPages) % totalPages);
    });
  };

  const nextActualidadMobile = () => {
    if (masActualidad.length <= 1) return;
    animatePageChange(() => {
      setMobileActualidadIndex((prev) => (prev + 1) % masActualidad.length);
    });
  };

  const prevActualidadMobile = () => {
    if (masActualidad.length <= 1) return;
    animatePageChange(() => {
      setMobileActualidadIndex((prev) => (prev - 1 + masActualidad.length) % masActualidad.length);
    });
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
  const currentTitle = encodeURIComponent(noticia?.titulo || "Humor Paranaense");
  const claseBotonCircular = "flex items-center justify-center w-8 h-8 rounded-full border-[1.5px] border-[#1860FA] text-[#1860FA] hover:bg-[#1860FA] hover:text-white transition-all duration-300 shrink-0 cursor-pointer bg-white";

  const obtenerRutaSeccion = (categoria) => {
    if (!categoria) return '/noticias';

    const normalizada = categoria
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

    if (!normalizada) return '/noticias';
    if (normalizada.includes('ultima')) return '/ultimas-noticias';
    if (normalizada.includes('meme')) return '/memes';
    if (normalizada.includes('parana')) return '/parana';
    return '/noticias';
  };

  const renderContenido = () => {
    let bloques = [];
    let isRawHtml = false;

    try {
      bloques = JSON.parse(noticia.contenido);
      if (!Array.isArray(bloques)) isRawHtml = true;
    } catch (e) {
      isRawHtml = true;
    }

    // 🔥 FILTRO SANADOR: Destruye los espacios irrompibles que arruinaban el texto al copiar y pegar
    const sanearHTML = (html) => {
      if (!html) return '';
      return html.replace(/&nbsp;|&amp;nbsp;|&#160;|\u00A0/gi, ' ');
    };

    if (isRawHtml) {
      return (
        <div 
          className="text-base text-slate-800 leading-loose space-y-6 font-normal mb-8 max-w-full break-words text-left
                     [&>p]:mb-6 [&>p]:text-left [&>h2]:text-xl [&>h2]:font-black [&>h2]:mt-10
                     [&_a]:text-[#1860FA] [&_a]:underline [&_a]:break-all [&_strong]:font-black [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg [&_iframe]:max-w-full"
          dangerouslySetInnerHTML={{ __html: sanearHTML(noticia.contenido) }}
        />
      );
    }

    return (
      <div className="text-base text-slate-800 leading-loose font-normal mb-8 space-y-2 max-w-full text-left">
        {bloques.map((b, index) => {
          const adIndex = Math.floor(index / 2);
          const showMobileAd = (index + 1) % 2 === 0 && ads[adIndex] && !brokenAds[adIndex];

          return (
            <React.Fragment key={index}>
              {(() => {
                switch (b.type) {
                  case 'text':
                    return (
                      <div 
                        className="break-words text-left [&>p]:mb-6 [&>p]:text-left [&>h2]:text-xl [&>h2]:font-black [&>h2]:mt-10 [&>h3]:text-lg [&>h3]:font-bold [&>h3]:mt-8
                                   [&_a]:text-[#1860FA] [&_a]:underline [&_a]:break-all [&_strong]:font-black max-w-full"
                        dangerouslySetInnerHTML={{ __html: sanearHTML(b.valor) }}
                      />
                    );
                  
                  case 'image':
                    if (!b.url) return null;
                    return (
                      <figure className="my-10 w-full flex flex-col justify-start">
                        <img 
                          src={b.url} 
                          alt={b.epigrafe || 'Imagen adjunta'} 
                          className="w-full h-auto object-cover rounded-lg shadow-lg border border-slate-100 bg-slate-50 max-w-full" 
                          onError={(e) => { e.target.onerror = null; e.target.src = fallbackImg; }}
                        />
                        {b.epigrafe && (
                          <figcaption className="text-[13px] text-slate-500 italic mt-4 text-left font-medium border-l-[1.5px] border-slate-200 pl-3 w-full break-words">
                            {b.epigrafe}
                          </figcaption>
                        )}
                      </figure>
                    );
                  
                  case 'youtube':
                    const ytId = b.url?.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/)?.[1];
                    return ytId ? (
                      <div className="my-10 relative w-full aspect-video rounded-lg overflow-hidden shadow-lg border border-slate-100 bg-slate-50 max-w-full">
                        <iframe src={`https://www.youtube.com/embed/${ytId}`} className="absolute top-0 left-0 w-full h-full" allowFullScreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe>
                      </div>
                    ) : null;
                  
                  case 'instagram':
                    if(!b.url) return null;
                    const igUrl = b.url.split('?')[0].replace(/\/$/, '') + '/embed';
                    return (
                      <div className="my-10 flex justify-center w-full max-w-full overflow-hidden">
                        <iframe src={igUrl} className="w-full max-w-md h-[600px] border border-slate-200 rounded-lg shadow-sm bg-white" scrolling="no" allowTransparency="true" allowFullScreen></iframe>
                      </div>
                    );

                  case 'related':
                    if (!b.articleId) return null;
                    return (
                      <div className="my-8 w-full">
                        <Link to={`/noticia/${b.articleId}`} className="group flex flex-row items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-all duration-300 h-28 w-full">
                          <div className="w-28 h-full shrink-0 border-r border-slate-200 bg-slate-100">
                            <img 
                              src={b.articleImage || fallbackImgSmall} 
                              alt={b.articleTitle} 
                              className="w-full h-full object-cover" 
                              onError={(e) => { e.target.onerror = null; e.target.src = fallbackImgSmall; }}
                            />
                          </div>
                          <div className="p-4 grow flex items-center min-w-0">
                            <h3 className="text-lg font-black text-slate-800 group-hover:text-[#1860FA] transition-colors leading-tight line-clamp-3 break-words text-left">
                              {b.articleTitle}
                            </h3>
                          </div>
                        </Link>
                      </div>
                    );

                  default:
                    return null;
                }
              })()}

              {showMobileAd && (
                <div className="block lg:hidden my-10 w-full relative">
                  <a 
                    href={ads[adIndex].link_url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="block w-full overflow-hidden rounded-2xl shadow-lg hover:shadow-xl transition-all duration-500 hover:-translate-y-1 bg-white border border-slate-100"
                  >
                    <img 
                      src={ads[adIndex].imagen_url} 
                      alt={`Publicidad Móvil ${adIndex + 1}`} 
                      className="w-full h-auto object-cover aspect-square" 
                      onError={() => handleImageError(adIndex)}
                    />
                  </a>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  const handleImageError = (idx) => setBrokenAds(prev => ({ ...prev, [idx]: true }));

  const renderSidebarAds = (startIdx, endIdx) => {
    const slots = [];
    for (let i = startIdx; i <= endIdx; i++) slots.push(i);

    return slots.map(idx => {
      if (!ads[idx] || brokenAds[idx]) {
        return (
          <div 
            key={`empty-${idx}`} 
            className="w-full aspect-square bg-transparent"
          ></div>
        );
      }

      return (
        <a 
          key={ads[idx].id}
          href={ads[idx].link_url} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="block w-full overflow-hidden rounded-2xl border border-slate-100 hover:-translate-y-1 transition-transform duration-500 bg-slate-100"
        >
          <img 
            src={ads[idx].imagen_url} 
            alt={`Publicidad ${idx + 1}`} 
            className="w-full h-auto object-cover aspect-square" 
            onError={() => handleImageError(idx)}
          />
        </a>
      );
    });
  };

  if (loading) return <div className="flex justify-center py-20 font-black text-slate-400 animate-pulse">CARGANDO...</div>;
  if (!noticia) return <div className="text-center py-20 font-bold text-slate-500">Noticia no encontrada.</div>;

  return (
    <>
      <article className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-0 mb-0 block animate-fade-in-up">
        <Link 
          to="/" 
          className="group flex items-center gap-2 text-[#1860FA] font-black text-[10px] tracking-[0.3em] uppercase mb-6 hover:-translate-x-1 transition-transform duration-300 w-fit"
        >
          <span>←</span> VOLVER AL INICIO
        </Link>
        
        <header className="mb-4 w-full">
          <div className="flex items-center gap-3 mb-6">
            <Link
              to={obtenerRutaSeccion(noticia.categoria)}
              className="bg-[#D82727] text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-sm inline-block hover:bg-[#b71d1d] transition-colors duration-300"
            >
              {noticia.categoria || "SIN CATEGORÍA"}
            </Link>
          </div>

          <h1 className="text-3xl md:text-4xl lg:text-5xl font-black tracking-tighter leading-[1.05] mb-6 max-w-4xl text-black break-words text-left">
            {noticia.titulo}
          </h1>

          {noticia.subtitulo && (
            <p className="text-lg md:text-xl text-slate-600 leading-relaxed font-medium mb-6 max-w-4xl break-words text-left">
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
          <div className="lg:col-span-8 min-w-0 overflow-hidden">
            
            <div className="mb-6 relative group flex flex-col items-start w-full">
              <img 
                src={noticia.imagen_url || fallbackImg} 
                className="w-full aspect-video object-cover rounded-lg shadow-lg bg-slate-50"
                alt={noticia.titulo}
                onError={(e) => { e.target.onerror = null; e.target.src = fallbackImg; }}
              />
              {noticia.epigrafe_portada && (
                <span className="text-[13px] text-slate-500 italic mt-4 text-left font-medium border-l-[1.5px] border-slate-200 pl-3 w-full break-words">
                  {noticia.epigrafe_portada}
                </span>
              )}
            </div>

            <div className="flex items-center mb-10 pl-4 border-l-[1.5px] border-slate-200 h-8">
              <div className={`flex items-center gap-3 transition-all duration-500 ${mostrarOpcionesCompartirTop ? 'opacity-0 pointer-events-none absolute' : 'opacity-100 relative'}`}>
                <button onClick={() => setMostrarOpcionesCompartirTop(true)} className={claseBotonCircular}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </button>
                <span className="text-[#1860FA] text-sm font-bold cursor-pointer" onClick={() => setMostrarOpcionesCompartirTop(true)}>Compartir</span>
              </div>

              <div className={`flex items-center gap-2 transition-all duration-500 ${mostrarOpcionesCompartirTop ? 'opacity-100 relative' : 'opacity-0 pointer-events-none absolute'}`}>
                <button onClick={() => setMostrarOpcionesCompartirTop(false)} className={claseBotonCircular}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                
                <a href={`https://api.whatsapp.com/send?text=${currentTitle}%20${currentUrl}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular} title="WhatsApp">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.013 0A12.013 12.013 0 000 12.013c0 2.122.553 4.195 1.603 6.014L.103 24l6.14-1.614A11.965 11.965 0 0012.013 24c6.628 0 12.013-5.385 12.013-12.014S18.641 0 12.013 0zm0 20.015a9.98 9.98 0 01-5.093-1.39l-.364-.216-3.784.99 1.01-3.684-.236-.376A9.977 9.977 0 012.03 12.013c0-5.508 4.474-9.982 9.983-9.982 5.508 0 9.982 4.474 9.982 9.982 0 5.509-4.474 9.983-9.982 9.983zm5.422-7.426c-.297-.149-1.758-.87-2.03-.97-.272-.1-.47-.149-.669.15-.198.298-.767.97-1.164 1.169-.198.199-.396.223-.693.075-1.255-.626-2.39-1.475-3.27-2.909-.272-.446-.347-.644-.198-.94.1-.198.297-.346.446-.544.148-.198.198-.346.297-.544.099-.198.05-.396-.025-.545-.074-.149-.669-1.613-.916-2.207-.242-.58-.487-.5-.669-.51h-.57c-.198 0-.52.074-.792.371-.272.298-1.04 1.016-1.04 2.479 0 1.463 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.084 1.758-.718 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  </svg>
                </a>
                <a href={`https://t.me/share/url?url=${currentUrl}&text=${currentTitle}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular} title="Telegram">
                  <svg className="w-4 h-4 pl-0.5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.56 8.16l-1.92 9c-.14.61-.5.76-1.02.47l-2.81-2.07-1.35 1.3c-.15.15-.28.28-.58.28l.2-2.88 5.25-4.74c.23-.2-.05-.31-.35-.11L8.47 13.5l-2.79-.87c-.6-.19-.61-.6.13-.9l10.9-4.2c.5-.19.95.11.85.63z" />
                  </svg>
                </a>
                <a href={`https://www.facebook.com/sharer/sharer.php?u=${currentUrl}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular} title="Facebook">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/></svg>
                </a>
                <a href={`https://twitter.com/intent/tweet?url=${currentUrl}&text=${currentTitle}`} target="_blank" rel="noopener noreferrer" className={claseBotonCircular} title="X (Twitter)">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 2.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
                </a>
                <button onClick={copiarEnlace} className={claseBotonCircular} title="Copiar Enlace">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                </button>
              </div>
            </div>

            {renderContenido()}

          </div>

          <aside className="hidden lg:block lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-8 pt-8 lg:pt-0">
            <div className="sticky top-32 flex flex-col space-y-6">
              {renderSidebarAds(0, 2)}
            </div>
          </aside>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mt-10">
          <div className="lg:col-span-8">
            
            {Array.isArray(noticia.etiquetas) && noticia.etiquetas.length > 0 && (
              <div className="mb-12 w-full text-left">
                <div className="mb-6 border-b border-slate-200 flex justify-start">
                  <h3 className="text-xl font-black text-slate-800 border-b-[3px] border-[#1860FA] pb-2 mb-[-2px]">
                    Temas de la nota
                  </h3>
                </div>
                <div className="flex flex-wrap gap-3 justify-start">
                  {noticia.etiquetas.map((tag, idx) => (
                    <Link 
                      to={`/busqueda?q=${tag}`}
                      key={idx} 
                      className="px-5 py-2 rounded-full border-[2px] border-[#1860FA] text-[#1860FA] font-bold text-sm hover:bg-[#1860FA] hover:text-white transition-colors duration-300 cursor-pointer"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <Interacciones articleId={noticia.id} />
            
            <div className="mt-8 w-full">
              <BannerPublicidad
                anuncio={brokenBanner ? null : bannerAd}
                alt="Publicidad Horizontal"
                onError={() => setBrokenBanner(true)}
              />
            </div>
            
          </div>

          <aside className="hidden lg:block lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-8 pt-8 lg:pt-0">
            <div className="sticky top-32 flex flex-col space-y-6">
              {renderSidebarAds(3, 4)}
            </div>
          </aside>
        </div>

        {masActualidad.length > 0 && (
          <section className="w-full mt-6 pb-0 mb-0 block relative">
            <style dangerouslySetInnerHTML={{ __html: `
              @keyframes pulseColor {
                0%, 100% { background-color: #D82727; }
                50% { background-color: #1860FA; }
              }
            `}} />

            <div className="flex items-center mb-3">
              <div className="relative flex mr-4">
                <span className="h-3 w-3 rounded-full bg-[#D82727] animate-[pulseColor_3s_infinite]"></span>
                <span className="absolute inline-flex h-full w-full rounded-full bg-[#D82727] opacity-75 animate-ping"></span>
              </div>
              <h3 className="text-lg md:text-xl font-bold text-slate-800 tracking-tighter uppercase break-words text-left">
                Más Actualidad
              </h3>
            </div>

            <div className="relative w-full flex items-center px-10 md:px-12">
              
              <button 
                onClick={prevActualidadMobile}
                className="md:hidden absolute left-0 z-20 w-9 h-9 rounded-xl border border-slate-200 bg-white/90 shadow-sm flex items-center justify-center text-slate-600 hover:bg-[#1860FA] hover:text-white hover:border-[#1860FA] transition-all duration-200 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
              </button>
              
              <button 
                onClick={prevActualidadDesktop}
                className="hidden md:flex absolute left-0 z-20 w-9 h-9 rounded-xl border border-slate-200 bg-white/90 shadow-sm items-center justify-center text-slate-600 hover:bg-[#1860FA] hover:text-white hover:border-[#1860FA] transition-all duration-200 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
              </button>

              <div className={`w-full transition-all duration-300 ${animatingActualidad ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}>
                
                <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-5 w-full">
                  {masActualidad.slice(actualidadPage * 3, (actualidadPage * 3) + 3).map((art) => (
                    <NoticiaCard key={art.id} noticia={art} />
                  ))}
                </div>

                <div className="block md:hidden w-full flex justify-center px-2">
                  <NoticiaCard 
                    key={masActualidad[mobileActualidadIndex]?.id || mobileActualidadIndex} 
                    noticia={masActualidad[mobileActualidadIndex]} 
                  />
                </div>
              </div>

              <button 
                onClick={nextActualidadMobile}
                className="md:hidden absolute right-0 z-20 w-9 h-9 rounded-xl border border-slate-200 bg-white/90 shadow-sm flex items-center justify-center text-slate-600 hover:bg-[#1860FA] hover:text-white hover:border-[#1860FA] transition-all duration-200 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
              
              <button 
                onClick={nextActualidadDesktop}
                className="hidden md:flex absolute right-0 z-20 w-9 h-9 rounded-xl border border-slate-200 bg-white/90 shadow-sm items-center justify-center text-slate-600 hover:bg-[#1860FA] hover:text-white hover:border-[#1860FA] transition-all duration-200 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          </section>
        )}
      </article>

      <button
        onClick={scrollToTop}
        className={`fixed bottom-8 right-6 md:right-10 xl:right-16 z-50 flex items-center justify-center w-12 h-12 rounded-full bg-[#1860FA] text-white shadow-xl transition-all duration-300 hover:scale-110 cursor-pointer ${
          showScrollTop 
            ? 'opacity-60 hover:opacity-100 translate-y-0 scale-100' 
            : 'opacity-0 translate-y-4 scale-75 pointer-events-none'
        }`}
        title="Volver arriba"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>
    </>
  );
};

export default NoticiaDetalle;