import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { supabase } from '../lib/supabaseClient'; 
import AdminPrincipales from '../components/AdminPrincipales';
import AdminMetricas from '../components/AdminMetricas';
import { mostrarAlerta, mostrarConfirmacion } from '../utils/alertas';
import { sanitizarHTML } from '../lib/sanitize';
import { COLUMNAS_ARTICULO } from '../lib/consultas';
import { invalidarAnuncios } from '../lib/anuncios';

const generarSlug = (texto) => {
  return texto.toString().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, "") 
    .replace(/\s+/g, '-')          
    .replace(/[^\w-]+/g, '')        
    .replace(/--+/g, '-')         
    .replace(/^-+|-+$/g, '');        
};

const Admin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  
  const [activeTab, setActiveTab] = useState('metricas'); 
  const [noticiaSubTab, setNoticiaSubTab] = useState('crear');
  const [activeAdTab, setActiveAdTab] = useState('home'); 
  
  const [listaNoticias, setListaNoticias] = useState([]);
  const [modoEdicionId, setModoEdicionId] = useState(null);
  const [slugOriginal, setSlugOriginal] = useState(null);
  const [busquedaGestion, setBusquedaGestion] = useState(''); 
  const busquedaGestionRef = useRef('');
  const [emailAdmin, setEmailAdmin] = useState('');

  const [noticia, setNoticia] = useState({ titulo: '', subtitulo: '', categoria: '', epigrafe_portada: '' });
  const [portadaMethod, setPortadaMethod] = useState('file');
  const [noticiaFile, setNoticiaFile] = useState(null);
  const [portadaUrl, setPortadaUrl] = useState('');
  
  const [etiquetas, setEtiquetas] = useState([]);
  const [tagInput, setTagInput] = useState('');
  
  const [bloques, setBloques] = useState([{ id: Date.now(), type: 'text', valor: '' }]);
  const [resultadosBusqueda, setResultadosBusqueda] = useState({});

  const [adsList, setAdsList] = useState([]);
  const [adConfigMap, setAdConfigMap] = useState({});
  const [selectedSlot, setSelectedSlot] = useState(null); 
  
  const [adMethod, setAdMethod] = useState('file');
  const [adFile, setAdFile] = useState(null);
  const [adImageUrl, setAdImageUrl] = useState('');
  const [adTargetUrl, setAdTargetUrl] = useState(''); 

  useEffect(() => {
    busquedaGestionRef.current = busquedaGestion;
  }, [busquedaGestion]);

  useEffect(() => {
    if (activeTab === 'publicidad') fetchAds();
    // Se lee el término desde un ref para no recargar la lista en cada tecla.
    if (activeTab === 'noticia' && noticiaSubTab === 'gestionar') fetchNoticias(busquedaGestionRef.current);
  }, [activeTab, noticiaSubTab]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setEmailAdmin(data?.session?.user?.email || '');
    });
  }, []);

  const handleLogout = async () => {
    const { isConfirmed } = await mostrarConfirmacion(
      'Cerrar sesión',
      '¿Querés salir del panel de administración?',
      'SALIR',
      true
    );
    if (!isConfirmed) return;
    await supabase.auth.signOut();
    navigate('/panel-hparanaense-teo');
  };

  const fetchAds = async () => {
    setLoading(true);
    const [resAds, resConfig] = await Promise.all([
      supabase.from('ads').select('*'),
      supabase.from('ad_config').select('*')
    ]);
    
    setAdsList(resAds.data || []);
    
    if (resConfig.data) {
      const configMap = {};
      resConfig.data.forEach(c => configMap[c.ubicacion] = c.aleatorio);
      setAdConfigMap(configMap);
    }
    setLoading(false);
  };

  const toggleRandom = async (ubicacion) => {
    const currentState = adConfigMap[ubicacion] || false;
    const newState = !currentState;
    
    setAdConfigMap(prev => ({ ...prev, [ubicacion]: newState }));
    
    try {
      const { error } = await supabase.from('ad_config').upsert({ ubicacion, aleatorio: newState });
      if (error) throw error;
    } catch (err) {
      console.error("Error al actualizar configuración:", err.message);
      setAdConfigMap(prev => ({ ...prev, [ubicacion]: currentState }));
      mostrarAlerta('Error', 'No se pudo actualizar el modo de orden.', 'error');
    }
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
    // 🔥 Ahora soporta youtube, instagram, twitter, facebook y tiktok
    if (['youtube', 'instagram', 'twitter', 'facebook', 'tiktok'].includes(type)) base.url = '';
    if (type === 'related') { base.busqueda = ''; base.articleId = null; base.articleTitle = ''; base.articleImage = ''; }
    setBloques([...bloques, base]);
  };

  const eliminarBloque = (id) => {
    if (bloques.length === 1) return mostrarAlerta('Acción denegada', 'Debe quedar al menos un bloque de contenido.', 'warning');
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

  // 🔥 Búsqueda a prueba de Tildes y Mayúsculas/Minúsculas
  const buscarNoticiaRelacionada = async (idBloque, query) => {
    if (!query.trim()) return;

    // Normalizamos lo que tipeó el usuario
    const searchTermNormalized = query.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    // Cambiamos vocales por "_" para que Supabase busque ampliamente y sortee las tildes nativas
    const queryComodin = query.replace(/[aáAÁäÄeéEÉëËiíIÍïÏoóOÓöÖuúUÚüÜ]/g, '_');

    const { data } = await supabase.from('articles')
      .select('id, titulo, categoria, imagen_url')
      .ilike('titulo', `%${queryComodin}%`)
      .limit(30);

    if (data) {
      // Filtro exacto en Javascript (donde sí podemos ignorar tildes a la perfección)
      const filtered = data.filter(item => {
        const titleNormalized = item.titulo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return titleNormalized.includes(searchTermNormalized);
      }).slice(0, 5); // Nos quedamos solo con los 5 mejores resultados

      setResultadosBusqueda({ ...resultadosBusqueda, [idBloque]: filtered });
    }
  };

  const cargarParaEditar = async (id) => {
    setLoading(true);
    const { data, error } = await supabase.from('articles').select(COLUMNAS_ARTICULO).eq('id', id).single();
    if (error) {
      mostrarAlerta('Error', 'No se pudo cargar la noticia para edición.', 'error');
      setLoading(false);
      return;
    }

    setModoEdicionId(data.id);
    setSlugOriginal(data.slug || null);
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
    } catch {
      setBloques([{ id: Date.now(), type: 'text', valor: data.contenido }]);
    }

    setNoticiaSubTab('crear');
    setLoading(false);
  };

  const borrarNoticia = async (id) => {
    const { isConfirmed } = await mostrarConfirmacion('¿Eliminar Noticia?', 'Esta acción la quitará de forma definitiva, incluyendo la portada si estuviera ahí.', 'ELIMINAR', true);
    if (!isConfirmed) return;
    
    setLoading(true);
    await supabase.from('articles').delete().eq('id', id);
    fetchNoticias(busquedaGestion); 
  };

  const resetEditor = () => {
    setModoEdicionId(null);
    setSlugOriginal(null);
    setNoticia({ titulo: '', subtitulo: '', categoria: '', epigrafe_portada: '' });
    setPortadaMethod('file');
    setNoticiaFile(null);
    setPortadaUrl('');
    setEtiquetas([]);
    setTagInput('');
    setBloques([{ id: Date.now(), type: 'text', valor: '' }]);
  };

  // Genera un slug libre: si ya existe, prueba con -2, -3...
  const resolverSlugUnico = async (base) => {
    const limpio = base || `noticia-${Date.now()}`;
    let candidato = limpio;

    for (let intento = 2; intento <= 50; intento += 1) {
      const { data, error } = await supabase
        .from('articles')
        .select('id')
        .eq('slug', candidato)
        .limit(1);

      // Si la consulta falla no bloqueamos la publicación.
      if (error) return candidato;
      if (!data || data.length === 0) return candidato;

      candidato = `${limpio}-${intento}`;
    }

    return `${limpio}-${Date.now()}`;
  };

  const handleSubmitNoticia = async (e) => {
    e.preventDefault();
    if (!noticia.categoria) return mostrarAlerta('Faltan datos', 'Elegí una sección para la noticia.', 'warning');
    if (portadaMethod === 'file' && !noticiaFile && !modoEdicionId) return mostrarAlerta('Faltan datos', 'Seleccioná una imagen de portada.', 'warning');
    if (portadaMethod === 'url' && !portadaUrl.trim()) return mostrarAlerta('Faltan datos', 'Ingresá la URL de la portada.', 'warning');
    
    setLoading(true);
    try {
      let urlPortadaFinal = portadaUrl;

      if (portadaMethod === 'file' && noticiaFile) {
        const fileExt = noticiaFile.name.split('.').pop();
        const filePath = `portadas/${Math.random()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('publicaciones').upload(filePath, noticiaFile);
        if (uploadError) throw uploadError;
        urlPortadaFinal = supabase.storage.from('publicaciones').getPublicUrl(filePath).data.publicUrl;
      }

      const bloquesLimpios = await Promise.all(bloques.map(async (b) => {
        const base = { type: b.type };
        
        if (b.type === 'text') base.valor = sanitizarHTML(b.valor);
        // 🔥 Se añadió twitter a las validaciones de URL
        if (['youtube', 'instagram', 'twitter', 'facebook', 'tiktok'].includes(b.type)) base.url = b.url;
        if (b.type === 'related') { 
          base.articleId = b.articleId; 
          base.articleTitle = b.articleTitle; 
          base.articleImage = b.articleImage; 
        }
        
        if (b.type === 'image') {
          base.epigrafe = b.epigrafe;
          if (b.method === 'file' && b.file) {
            const filePath = `cuerpo/${Math.random()}.${b.file.name.split('.').pop()}`;
            await supabase.storage.from('publicaciones').upload(filePath, b.file);
            base.url = supabase.storage.from('publicaciones').getPublicUrl(filePath).data.publicUrl;
          } else {
            base.url = b.url;
          }
        }
        return base;
      }));

      const contenidoFinalJSON = JSON.stringify(bloquesLimpios);
      // En edición el slug se conserva: si cambiara, se romperían los links ya compartidos.
      const slugGenerado = modoEdicionId
        ? (slugOriginal || await resolverSlugUnico(generarSlug(noticia.titulo)))
        : await resolverSlugUnico(generarSlug(noticia.titulo));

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
        mostrarAlerta('¡Actualizada!', 'La noticia se actualizó correctamente.', 'success');
      } else {
        payload.orden_categoria = 0;
        payload.orden_home = 0;
        const { error } = await supabase.from('articles').insert([payload]);
        if (error) throw error;
        mostrarAlerta('¡Publicada!', 'La noticia ya está en Humor Paranaense.', 'success');
      }

      resetEditor();
      if (modoEdicionId) setNoticiaSubTab('gestionar');
    } catch (error) {
      console.error(error);
      mostrarAlerta('Error', 'Ocurrió un problema en la operación.', 'error');
    } finally { setLoading(false); }
  };

  const handleAdUpload = async (e) => {
    e.preventDefault();
    if (adMethod === 'file' && !adFile) return mostrarAlerta('Faltan datos', 'Seleccioná un archivo de imagen.', 'warning');
    if (adMethod === 'url' && !adImageUrl.trim()) return mostrarAlerta('Faltan datos', 'Ingresá la URL de la imagen.', 'warning');
    if (!selectedSlot) return mostrarAlerta('Faltan datos', 'Ningún slot seleccionado.', 'warning');

    setLoading(true);
    try {
      let finalImageUrl = adImageUrl;

      if (adMethod === 'file' && adFile) {
        const filePath = `media/${Math.random()}.${adFile.name.split('.').pop()}`;
        const { error: storageError } = await supabase.storage.from('sponsors').upload(filePath, adFile);
        if (storageError) throw storageError;

        finalImageUrl = supabase.storage.from('sponsors').getPublicUrl(filePath).data.publicUrl;
      }


      const { data: existingAd } = await supabase
        .from('ads')
        .select('id')
        .eq('ubicacion', selectedSlot.ubicacion)
        .eq('slot_index', selectedSlot.slot_index)
        .eq('es_banner', selectedSlot.es_banner)
        .maybeSingle();

      const adPayload = {
        imagen_url: finalImageUrl,
        link_url: adTargetUrl.trim() || '#',
        activo: true,
        ubicacion: selectedSlot.ubicacion,
        slot_index: selectedSlot.slot_index,
        es_banner: selectedSlot.es_banner
      };

      if (existingAd) {
        const { error: updateError } = await supabase.from('ads').update(adPayload).eq('id', existingAd.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from('ads').insert([adPayload]);
        if (insertError) throw insertError;
      }

      mostrarAlerta('¡Anuncio Guardado!', 'La publicidad se subió con éxito.', 'success');
      invalidarAnuncios();
      setAdFile(null);
      setAdImageUrl('');
      setAdTargetUrl('');
      setSelectedSlot(null);
      fetchAds();
      setAdsList(prev => prev.filter(a => !a._temp));
    } catch (err) {
      console.error("Error al guardar anuncio:", err);
      mostrarAlerta('Error', 'No se pudo guardar la publicidad.', 'error');
    } finally { setLoading(false); }
  };

  const deleteAd = async (id, url) => {
    const { isConfirmed } = await mostrarConfirmacion('¿Quitar Anuncio?', 'El espacio quedará disponible para nueva publicidad.', 'QUITAR', true);
    if (!isConfirmed) return;

    setLoading(true);
    try {
      if (typeof url === 'string' && !url.startsWith('data:image')) {
        try {
          const fileName = url.split('/').pop();
          if (fileName) {
            let bucketName = 'sponsors';
            let fullPath = `media/${fileName}`;
            if (url.includes('/public/publicidades/')) {
              bucketName = 'publicidades';
              fullPath = `anuncios/${fileName}`;
            }
            await supabase.storage.from(bucketName).remove([fullPath]);
          }
        } catch (storageError) {
          console.warn("Aviso: No se pudo borrar el archivo del Storage.", storageError);
        }
      }

      const { error: dbError } = await supabase.from('ads').delete().eq('id', id);
      if (dbError) throw dbError;
      invalidarAnuncios();

      fetchAds();
    } catch (error) {
      console.error("Error completo al eliminar:", error);
      mostrarAlerta('Error', 'Hubo un problema al quitar el anuncio.', 'error');
    } finally { setLoading(false); }
  };

  const renderHeaderPublicidad = (ubicacion, descripcion) => {
    const isRandom = adConfigMap[ubicacion] || false;
    return (
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{descripcion}</p>
        <button 
          onClick={() => toggleRandom(ubicacion)}
          className={`px-4 py-2 font-black text-[10px] tracking-widest uppercase rounded-lg transition-all shadow-sm cursor-pointer border ${isRandom ? 'bg-[#1860FA] text-white border-[#1860FA]' : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-100'}`}
        >
          {isRandom ? 'ORDEN: ALEATORIO' : 'ORDEN: FIJO'}
        </button>
      </div>
    );
  };

  const openSlotForUpload = (ubicacion, slot_index, es_banner) => {
    setSelectedSlot({ ubicacion, slot_index, es_banner });
    setAdMethod('file');
    setAdFile(null);
    setAdImageUrl('');
    setAdTargetUrl('');
  };

  const closeSelectedSlot = () => {
    if (selectedSlot) {
      setAdsList(prev => prev.filter(ad => (
        !(ad._temp
          && ad.ubicacion === selectedSlot.ubicacion
          && Number(ad.slot_index) === Number(selectedSlot.slot_index)
          && ad.es_banner === selectedSlot.es_banner)
      )));
    }
    setSelectedSlot(null);
  };

const renderSlotsContainer = (ubicacion, cantidadSlots, tieneBanner = false, bannerLabel = `Banner ${ubicacion}`) => {
  const ubicacionesBannersDinamicos = [
    'home_actualidad',
    'noticias_actualidad',
    'memes_actualidad',
    'parana_actualidad'
  ];
  const bannersDinamicos = ubicacionesBannersDinamicos.includes(ubicacion);
  // Slots existentes en BD para esta ubicación
  const slotsExistentes = adsList.filter(a => a.ubicacion === ubicacion && !a.es_banner);
  const bannersExistentes = adsList.filter(a => a.ubicacion === ubicacion && a.es_banner);
  const bannerExistente = bannersExistentes[0];

  // Calcular cuántos slots mostrar: el máximo entre cantidadSlots base y los que ya existen
  const maxSlotIndex = slotsExistentes.length > 0 
    ? Math.max(...slotsExistentes.map(a => a.slot_index)) 
    : -1;
  const totalSlots = Math.max(cantidadSlots, maxSlotIndex + 1);

  const slotsMap = [];
  if (ubicacion === 'header') {
    for (let i = 0; i < 5; i++) {
      const match = adsList.find(a =>
        a.ubicacion === ubicacion && a.es_banner && Number(a.slot_index) === i
      );
      slotsMap.push({
        slot_index: i,
        es_banner: true,
        data: match || null,
        label: `Banner Header ${i + 1}`
      });
    }
  } else {
    if (bannersDinamicos) {
      const maxBannerIndex = bannersExistentes.length > 0
        ? Math.max(...bannersExistentes.map(a => Number(a.slot_index)))
        : 0;

      for (let i = 0; i <= maxBannerIndex; i++) {
        const match = bannersExistentes.find(a => Number(a.slot_index) === i);
        slotsMap.push({
          slot_index: i,
          es_banner: true,
          data: match || null,
          label: `${bannerLabel} ${i + 1}`
        });
      }
    } else if (['home', 'noticias', 'memes', 'parana', 'noticia_detalle'].includes(ubicacion)) {
      for (let i = 0; i < 5; i++) {
        const match = adsList.find(a =>
          a.ubicacion === ubicacion && a.es_banner && Number(a.slot_index) === i
        );
        slotsMap.push({
          slot_index: i,
          es_banner: true,
          data: match || null,
          label: `${bannerLabel} ${i + 1}`
        });
      }
    }

    for (let i = 0; i < totalSlots; i++) {
      const match = slotsExistentes.find(a => Number(a.slot_index) === i);
      slotsMap.push({ slot_index: i, es_banner: false, data: match || null });
    }
  }

  if (tieneBanner && ubicacion !== 'header' && !bannersDinamicos && !['home', 'noticias', 'memes', 'parana', 'noticia_detalle'].includes(ubicacion)) {
    slotsMap.unshift({ slot_index: 0, es_banner: true, data: bannerExistente || null, label: bannerLabel });
  }

  const agregarNuevoSlot = () => {
    if (bannersDinamicos) {
      const nuevoIndex = bannersExistentes.length > 0
        ? Math.max(...bannersExistentes.map(a => Number(a.slot_index))) + 1
        : 1;
      openSlotForUpload(ubicacion, nuevoIndex, true);
      setAdsList(prev => [...prev, {
        id: `temp-${ubicacion}-${nuevoIndex}`,
        ubicacion,
        slot_index: nuevoIndex,
        es_banner: true,
        imagen_url: null,
        activo: false,
        _temp: true
      }]);
      return;
    }

    const nuevoIndex = totalSlots; // siguiente slot disponible
    openSlotForUpload(ubicacion, nuevoIndex, false);
    // Forzar re-render agregando un slot vacío visual
    setAdsList(prev => [...prev, { 
      id: `temp-${nuevoIndex}`, 
      ubicacion, 
      slot_index: nuevoIndex, 
      es_banner: false, 
      imagen_url: null, 
      activo: false,
      _temp: true 
    }]);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {slotsMap.map((slot, idx) => {
          const isSelected = selectedSlot?.ubicacion === ubicacion 
            && selectedSlot?.slot_index === slot.slot_index 
            && selectedSlot?.es_banner === slot.es_banner;

          return (
            <div
              key={idx}
              className={`p-5 rounded-3xl border transition-all ${
                slot.es_banner ? 'md:col-span-3 bg-slate-50' : 'bg-white'
              } ${isSelected ? 'border-[#1860FA] ring-2 ring-[#1860FA]/10' : 'border-slate-200'}`}
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                  {slot.es_banner 
                    ? `📐 ${slot.label} (971 × 91px)`
                    : `📦 Ranura ${slot.slot_index + 1} (280px × 280px aprox)`}
                </span>
                {slot.data && !slot.data._temp && (
                  <button
                    type="button"
                    onClick={() => deleteAd(slot.data.id, slot.data.imagen_url)}
                    className="text-[9px] font-black tracking-wider uppercase text-[#D82727] hover:bg-red-50 px-2 py-1 rounded transition-colors cursor-pointer"
                  >
                    Quitar
                  </button>
                )}
              </div>

              {slot.data && !slot.data._temp ? (
                <div className="space-y-3">
                  {/* Preview con proporciones reales */}
                  <div className={`w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center ${
                    slot.es_banner ? 'mx-auto aspect-[971/91] max-w-[971px]' : 'aspect-[4/3]'
                  }`}>
                    <img 
                      src={slot.data.imagen_url} 
                      className={`w-full h-full ${slot.es_banner ? 'object-contain' : 'object-cover'}`}
                      alt="Anuncio" 
                    />
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 truncate">
                    Destino: <span className="text-slate-800">{slot.data.link_url}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => openSlotForUpload(ubicacion, slot.slot_index, slot.es_banner)}
                    className="w-full bg-slate-800 text-white font-bold py-2.5 rounded-xl text-[10px] uppercase hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Reemplazar Imagen o GIF
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-xl p-6 bg-slate-50">
                  <span className="text-xs font-bold text-slate-400 italic mb-4">Vacío / Sin publicidad</span>
                  <button
                    type="button"
                    onClick={() => openSlotForUpload(ubicacion, slot.slot_index, slot.es_banner)}
                    className="bg-[#1860FA] text-white font-black px-5 py-2.5 rounded-xl text-[10px] uppercase tracking-wider hover:bg-blue-700 transition-colors shadow-sm cursor-pointer"
                  >
                    Cargar Espacio
                  </button>
                </div>
              )}

              {isSelected && (
                <form onSubmit={handleAdUpload} className="mt-5 pt-5 border-t border-slate-200 space-y-4 animate-fade-in text-left">
                  {/* Guía de tamaño */}
                  <div className={`text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-lg ${
                    slot.es_banner 
                      ? 'bg-blue-50 text-[#1860FA]' 
                      : 'bg-amber-50 text-amber-700'
                  }`}>
                    {slot.es_banner 
                      ? '📐 Tamaño: 971 × 91px. Se acepta imagen o GIF.'
                      : '📐 Tamaño recomendado: 600 × 600px o 4:3 (cuadrada/vertical)'}
                  </div>

                  <div className="flex gap-2 mb-2">
                    <button type="button" onClick={() => setAdMethod('file')} className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded cursor-pointer transition-colors ${adMethod === 'file' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 bg-slate-100'}`}>Archivo</button>
                    <button type="button" onClick={() => setAdMethod('url')} className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded cursor-pointer transition-colors ${adMethod === 'url' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 bg-slate-100'}`}>URL</button>
                  </div>

                  <div>
                    <label className="text-[9px] font-black uppercase text-slate-500 block mb-1.5">Imagen del Anuncio</label>
                    {adMethod === 'file' ? (
                      <input type="file" accept="image/*,.gif" required onChange={(e) => setAdFile(e.target.files[0])} className="w-full text-xs text-slate-600 bg-slate-50 rounded-lg border border-slate-200 p-2 cursor-pointer outline-none focus:border-[#1860FA]" />
                    ) : (
                      <input type="text" placeholder="Pega el enlace de la imagen..." value={adImageUrl} onChange={(e) => setAdImageUrl(e.target.value)} required className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium outline-none focus:border-[#1860FA]" />
                    )}
                  </div>

                  <div>
                    <label className="text-[9px] font-black uppercase text-slate-500 block mb-1.5">Enlace de Redirección</label>
                    <input type="url" placeholder="https://ejemplo.com" value={adTargetUrl} onChange={(e) => setAdTargetUrl(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium outline-none focus:border-[#1860FA]" />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button type="submit" className="grow bg-[#D82727] text-white font-black py-2.5 rounded-lg text-[10px] uppercase tracking-widest hover:bg-red-700 transition-colors shadow-sm cursor-pointer">Guardar</button>
                    <button type="button" onClick={closeSelectedSlot} className="bg-slate-200 text-slate-600 font-black px-4 py-2.5 rounded-lg text-[10px] uppercase tracking-widest hover:bg-slate-300 transition-colors cursor-pointer">Cerrar</button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>

      {/* BOTÓN AGREGAR NUEVO SLOT */}
      {ubicacion !== 'header' && !slotsMap.some(s => s._temp) && (
        (!bannersDinamicos && ubicacion !== 'home_actualidad') ||
        (bannersDinamicos && bannersExistentes.length < 5)
      ) && (
        <button
          type="button"
          onClick={agregarNuevoSlot}
          className="w-full py-4 rounded-2xl border-2 border-dashed border-slate-300 text-slate-400 font-black text-[10px] uppercase tracking-widest hover:border-[#1860FA] hover:text-[#1860FA] hover:bg-blue-50 transition-all cursor-pointer"
        >
          {bannersDinamicos ? '+ Agregar otro banner' : '+ Agregar nuevo slot de publicidad'}
        </button>
      )}
    </div>
  );
};

  return (
    <section className="max-w-5xl mx-auto px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Panel de administración</p>
          <p className="text-sm font-bold text-slate-600 truncate">{emailAdmin || 'Sesión activa'}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="shrink-0 px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-[#D82727] hover:border-[#D82727] hover:bg-red-50 transition-colors cursor-pointer"
        >
          Cerrar sesión
        </button>
      </div>

      <div className="flex flex-wrap gap-3 mb-10 border-b border-slate-200 pb-4">
        <button onClick={() => setActiveTab('metricas')} className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all cursor-pointer ${activeTab === 'metricas' ? 'bg-[#1860FA] text-white shadow-md transform -translate-y-0.5' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700'}`}>MÉTRICAS</button>
        <button onClick={() => setActiveTab('principales')} className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all cursor-pointer ${activeTab === 'principales' ? 'bg-[#1860FA] text-white shadow-md transform -translate-y-0.5' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700'}`}>PRINCIPALES</button>
        <button onClick={() => { setActiveTab('noticia'); if(modoEdicionId) resetEditor(); }} className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all cursor-pointer ${activeTab === 'noticia' ? 'bg-[#1860FA] text-white shadow-md transform -translate-y-0.5' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700'}`}>PUBLICACIONES</button>
        <button onClick={() => setActiveTab('publicidad')} className={`px-8 py-3 rounded-2xl font-black text-xs tracking-widest uppercase transition-all cursor-pointer ${activeTab === 'publicidad' ? 'bg-[#1860FA] text-white shadow-md transform -translate-y-0.5' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700'}`}>PUBLICIDADES</button>
      </div>

      <div className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-slate-100">
        
        {activeTab === 'noticia' && (
          <div className="animate-fade-in">
            <div className="relative flex justify-center items-center border-b border-slate-100 pb-6 mb-8">
              <h2 className="text-3xl font-black inline-block tracking-tighter text-slate-800 border-b-[4px] border-[#1860FA] pb-2 text-center">
                GESTIÓN DE PUBLICACIONES
              </h2>
            </div>

            <div className="flex gap-2 mb-8 border-b border-slate-100 pb-4">
              <button onClick={() => setNoticiaSubTab('crear')} className={`px-5 py-2 font-black text-[10px] tracking-widest uppercase rounded-xl transition-all shadow-sm cursor-pointer ${noticiaSubTab === 'crear' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700'}`}>
                {modoEdicionId ? 'EDITANDO NOTICIA' : 'CREAR NOTICIA'}
              </button>
              <button onClick={() => setNoticiaSubTab('gestionar')} className={`px-5 py-2 font-black text-[10px] tracking-widest uppercase rounded-xl transition-all shadow-sm cursor-pointer ${noticiaSubTab === 'gestionar' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700'}`}>
                GESTIONAR EXISTENTES
              </button>
              {modoEdicionId && (
                <button onClick={resetEditor} className="px-5 py-2 font-black text-[10px] tracking-widest uppercase rounded-xl text-[#D82727] hover:bg-red-50 ml-auto transition-colors cursor-pointer border border-transparent hover:border-red-100">
                  CANCELAR EDICIÓN
                </button>
              )}
            </div>

            {noticiaSubTab === 'gestionar' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-black text-xs uppercase tracking-widest text-slate-500">Archivo de Noticias</h3>
                  {loading && <span className="text-[10px] font-black text-[#1860FA] animate-pulse">CARGANDO...</span>}
                </div>

                <div className="flex gap-3 mb-6">
                  <input
                    type="text"
                    value={busquedaGestion}
                    onChange={(e) => setBusquedaGestion(e.target.value)}
                    onKeyDown={handleBuscarGestion}
                    placeholder="Buscar noticia por título..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-5 py-3 text-sm outline-none focus:border-[#1860FA] transition-colors"
                  />
                  <button
                    onClick={() => fetchNoticias(busquedaGestion)}
                    className="bg-slate-800 text-white px-6 rounded-xl text-xs font-black tracking-widest uppercase cursor-pointer hover:bg-slate-700 transition-colors shadow-sm"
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
                    <div key={n.id} className="p-4 rounded-xl border border-slate-200 flex justify-between items-center bg-slate-50 hover:border-slate-300 transition-colors">
                      <div className="overflow-hidden pr-4 flex flex-col justify-center">
                        <span className="text-[9px] font-black bg-slate-800 text-white px-2 py-0.5 rounded tracking-widest mr-2 inline-block w-fit mb-1.5">{n.categoria}</span>
                        <span className="font-bold text-sm text-slate-800 truncate block">{n.titulo}</span>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => cargarParaEditar(n.id)} className="bg-slate-800 text-white text-[9px] font-black px-4 py-2 rounded-lg hover:bg-slate-700 uppercase tracking-widest cursor-pointer shadow-sm transition-colors">Editar</button>
                        <button onClick={() => borrarNoticia(n.id)} className="bg-[#D82727] text-white text-[9px] font-black px-4 py-2 rounded-lg hover:bg-red-700 uppercase tracking-widest cursor-pointer shadow-sm transition-colors">Borrar</button>
                      </div>
                    </div>
                  ))}
                  {listaNoticias.length === 0 && !loading && (
                    <div className="text-center py-10 text-slate-400 font-bold text-xs uppercase tracking-widest">No se encontraron resultados</div>
                  )}
                </div>
              </div>
            )}

            {noticiaSubTab === 'crear' && (
              <form onSubmit={handleSubmitNoticia} className="space-y-8 animate-fade-in">
                <div className="grid grid-cols-1 gap-8">
                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Título ({noticia.titulo.length})</label>
                    </div>
                    <input type="text" name="titulo" value={noticia.titulo} onChange={handleChange} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 outline-none focus:border-[#1860FA] font-black text-xl text-slate-800 transition-colors" required />
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Subtítulo ({noticia.subtitulo.length})</label>
                    </div>
                    <textarea name="subtitulo" value={noticia.subtitulo} onChange={handleChange} rows="2" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 outline-none focus:border-[#1860FA] font-medium text-slate-700 resize-none transition-colors" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2 mb-2 block">Sección</label>
                    <select name="categoria" required value={noticia.categoria} onChange={handleChange} className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 outline-none focus:border-[#1860FA] font-black text-slate-700 transition-colors cursor-pointer">
                      <option value="" disabled hidden>Elegir sección...</option>
                      <option value="NOTICIAS">NOTICIAS</option>
                      <option value="MEMES">MEMES</option>
                      <option value="PARANA">PARANÁ</option>
                    </select>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
                    <div className="flex justify-between items-center mb-4">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Imagen de Portada</label>
                      <div className="flex gap-1.5 bg-slate-200 p-1 rounded-lg">
                        <button type="button" onClick={() => setPortadaMethod('file')} className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded cursor-pointer transition-colors ${portadaMethod === 'file' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Archivo</button>
                        <button type="button" onClick={() => setPortadaMethod('url')} className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded cursor-pointer transition-colors ${portadaMethod === 'url' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>URL</button>
                      </div>
                    </div>
                    <div className="flex flex-col gap-3">
                      <div className="h-12 flex items-center">
                        {portadaMethod === 'file' ? (
                          <input type="file" accept="image/*" onChange={(e) => setNoticiaFile(e.target.files[0])} className="w-full text-xs text-slate-600 bg-white border border-slate-200 p-2.5 rounded-xl cursor-pointer outline-none focus:border-[#1860FA]" />
                        ) : (
                          <input type="url" value={portadaUrl} onChange={(e) => setPortadaUrl(e.target.value)} placeholder="https://..." className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1860FA] transition-colors" />
                        )}
                      </div>
                      <input 
                        type="text" 
                        name="epigrafe_portada" 
                        value={noticia.epigrafe_portada} 
                        onChange={handleChange} 
                        placeholder="Epígrafe o pie de foto (opcional)" 
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm italic outline-none focus:border-[#1860FA] transition-colors" 
                      />
                    </div>
                  </div>
                </div>

                {/* 🔥 MAQUETACIÓN MODIFICADA: La botonera Sticky ahora se ubica a la izquierda (Desktop) */}
                <div className="pt-8 border-t border-slate-100 flex flex-col lg:flex-row gap-8 relative items-start">
                  
                  {/* BARRA LATERAL STICKY (Izquierda en Desktop, Arriba en Celular) */}
                  <div className="w-full lg:w-56 shrink-0 sticky top-4 lg:top-8 bg-slate-50 border border-slate-200 p-4 lg:p-5 rounded-2xl shadow-sm z-30 order-1 lg:order-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center mb-3 hidden lg:block">Añadir bloque:</span>
                    
                    {/* Lista de botones */}
                    <div className="flex flex-row lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
                      <button type="button" onClick={() => agregarBloque('text')} className="shrink-0 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 hover:text-[#1860FA] transition-colors shadow-sm cursor-pointer">+ Texto</button>
                      <button type="button" onClick={() => agregarBloque('image')} className="shrink-0 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 hover:text-[#1860FA] transition-colors shadow-sm cursor-pointer">+ Imagen</button>
                      <button type="button" onClick={() => agregarBloque('youtube')} className="shrink-0 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 hover:text-[#1860FA] transition-colors shadow-sm cursor-pointer">+ YouTube</button>
                      <button type="button" onClick={() => agregarBloque('instagram')} className="shrink-0 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 hover:text-[#1860FA] transition-colors shadow-sm cursor-pointer">+ Instagram</button>
                      {/* 🔥 Bloque de Twitter agregado aquí, justo después de Instagram */}
                      <button type="button" onClick={() => agregarBloque('twitter')} className="shrink-0 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 hover:text-[#1860FA] transition-colors shadow-sm cursor-pointer">+ Twitter</button>
                      <button type="button" onClick={() => agregarBloque('facebook')} className="shrink-0 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 hover:text-[#1860FA] transition-colors shadow-sm cursor-pointer">+ Facebook</button>
                      <button type="button" onClick={() => agregarBloque('tiktok')} className="shrink-0 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 hover:text-[#1860FA] transition-colors shadow-sm cursor-pointer">+ TikTok</button>
                      <button type="button" onClick={() => agregarBloque('related')} className="shrink-0 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 hover:text-[#1860FA] transition-colors shadow-sm cursor-pointer">+ Relacionado</button>
                    </div>
                  </div>

                  {/* ZONA PRINCIPAL DE EDICIÓN DE BLOQUES */}
                  <div className="flex-1 w-full space-y-6 min-w-0 order-2 lg:order-2">
                    {bloques.map((b, index) => (
                      <div key={b.id} className="bg-white border border-slate-200 rounded-2xl p-6 relative shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-100">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 bg-slate-50 px-3 py-1 rounded shadow-sm border border-slate-200">
                            {b.type.toUpperCase()} {b.type === 'text' && `(${(b.valor || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim().length})`}
                          </span>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => moverBloque(index, 'up')} disabled={index === 0} className="text-xs text-slate-400 font-bold hover:text-slate-800 disabled:opacity-20 cursor-pointer p-1">▲</button>
                            <button type="button" onClick={() => moverBloque(index, 'down')} disabled={index === bloques.length - 1} className="text-xs text-slate-400 font-bold hover:text-slate-800 disabled:opacity-20 cursor-pointer p-1">▼</button>
                            <button type="button" onClick={() => eliminarBloque(b.id)} className="text-[10px] font-black text-[#D82727] ml-3 cursor-pointer hover:bg-red-50 px-2 py-1 rounded transition-colors">BORRAR</button>
                          </div>
                        </div>

                        {b.type === 'text' && (
                          <div className="bg-slate-50 rounded-xl overflow-hidden border border-slate-200 h-44 mb-10">
                            <ReactQuill theme="snow" value={b.valor} onChange={(v) => updateBloque(b.id, { valor: v })} modules={{toolbar:[[{'header':[2,3,false]}],['bold','italic','underline'],[{'list':'ordered'},{'list':'bullet'}],['link','clean']]}} className="h-full border-none" />
                          </div>
                        )}

                        {b.type === 'image' && (
                          <div className="space-y-4">
                            <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg w-fit mb-3">
                              <button type="button" onClick={() => updateBloque(b.id, { method: 'file' })} className={`text-[9px] font-black uppercase px-3 py-1.5 rounded cursor-pointer transition-colors ${b.method === 'file' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Archivo</button>
                              <button type="button" onClick={() => updateBloque(b.id, { method: 'url' })} className={`text-[9px] font-black uppercase px-3 py-1.5 rounded cursor-pointer transition-colors ${b.method === 'url' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>URL</button>
                            </div>
                            {b.method === 'file' ? (
                              <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files[0]; if(f) updateBloque(b.id, { file: f, preview: URL.createObjectURL(f) }); }} className="w-full text-xs text-slate-600 bg-slate-50 border border-slate-200 p-2.5 rounded-xl cursor-pointer outline-none focus:border-[#1860FA]" />
                            ) : (
                              <input type="url" value={b.url || ''} onChange={(e) => updateBloque(b.id, { url: e.target.value })} placeholder="URL de la imagen" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#1860FA] outline-none transition-colors" />
                            )}
                            {(b.preview || b.url) && (
                              <img src={b.method === 'file' ? b.preview : b.url} className="h-32 object-contain bg-slate-50 rounded-xl border border-slate-200 p-1 shadow-sm mt-2" alt="preview" />
                            )}
                            <input type="text" value={b.epigrafe || ''} onChange={(e) => updateBloque(b.id, { epigrafe: e.target.value })} placeholder="Epígrafe o pie de foto (opcional)" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm italic outline-none focus:border-[#1860FA] transition-colors mt-2" />
                          </div>
                        )}

                        {/* 🔥 Redes sociales compartiendo mismo input (incluye Twitter) */}
                        {['youtube', 'instagram', 'twitter', 'facebook', 'tiktok'].includes(b.type) && (
                          <div>
                            <input type="url" value={b.url || ''} onChange={(e) => updateBloque(b.id, { url: e.target.value })} placeholder={`Pegar enlace de ${b.type.charAt(0).toUpperCase() + b.type.slice(1)}`} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1860FA] transition-colors" />
                          </div>
                        )}

                        {b.type === 'related' && (
                          <div className="space-y-3">
                            {b.articleId ? (
                              <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl flex justify-between items-center shadow-sm">
                                <div>
                                  <span className="text-[10px] font-black text-slate-500 block uppercase tracking-widest mb-1">Noticia Vinculada</span>
                                  <p className="text-sm font-bold text-slate-800">{b.articleTitle}</p>
                                </div>
                                <button type="button" onClick={() => updateBloque(b.id, { articleId: null, articleTitle: '', articleImage: '' })} className="text-[10px] font-black text-[#D82727] bg-white px-3 py-1.5 rounded shadow-sm border border-slate-200 cursor-pointer hover:bg-red-50 transition-colors">CAMBIAR</button>
                              </div>
                            ) : (
                              <>
                                <div className="flex gap-2">
                                  <input type="text" value={b.busqueda || ''} onChange={(e) => updateBloque(b.id, { busqueda: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), buscarNoticiaRelacionada(b.id, b.busqueda))} placeholder="Buscar noticia por título..." className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1860FA] transition-colors" />
                                  <button type="button" onClick={() => buscarNoticiaRelacionada(b.id, b.busqueda)} className="bg-slate-800 text-white px-5 rounded-xl text-xs font-black tracking-widest uppercase cursor-pointer hover:bg-slate-700 transition-colors shadow-sm">Buscar</button>
                                </div>
                                {resultadosBusqueda[b.id] && (
                                  <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden mt-3 shadow-sm">
                                    {resultadosBusqueda[b.id].length === 0 ? <p className="text-xs p-4 text-slate-400 font-bold text-center">Sin resultados</p> : resultadosBusqueda[b.id].map(res => (
                                      <div key={res.id} onClick={() => updateBloque(b.id, { articleId: res.id, articleTitle: res.titulo, articleImage: res.imagen_url })} className="p-4 hover:bg-slate-100 cursor-pointer border-b border-slate-200 text-xs font-bold text-slate-700 transition-colors">
                                        <span className="text-[9px] text-white bg-slate-800 px-2 py-0.5 rounded mr-2 tracking-widest">{res.categoria}</span> {res.titulo}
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
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-3 block">Etiquetas (Tags)</label>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {etiquetas.map(tag => (
                        <span key={tag} className="bg-slate-800 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg flex items-center gap-2 shadow-sm">
                          {tag}
                          <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-400 font-bold text-sm leading-none cursor-pointer transition-colors">×</button>
                        </span>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={handleTagKeyDown}
                      placeholder="Escribí una etiqueta y presioná Enter o coma (,)"
                      className="w-full bg-white border border-slate-200 rounded-xl px-5 py-3 outline-none focus:border-[#1860FA] text-sm transition-colors shadow-sm"
                    />
                  </div>
                </div>

                <button type="submit" disabled={loading} className="w-full bg-[#D82727] text-white font-black py-5 rounded-2xl hover:bg-red-700 transition-all mt-10 uppercase tracking-[0.2em] text-sm shadow-xl cursor-pointer">
                  {loading ? "PROCESANDO..." : modoEdicionId ? "GUARDAR EDICIÓN" : "PUBLICAR EN HUMOR PARANAENSE"}
                </button>
              </form>
            )}
          </div>
        )}

        {activeTab === 'publicidad' && (
          <div className="animate-fade-in space-y-8">
            <div className="relative flex justify-center items-center border-b border-slate-100 pb-6">
              <h2 className="text-3xl font-black inline-block tracking-tighter text-slate-800 border-b-[4px] border-[#1860FA] pb-2 text-center">
                GESTIÓN DE PUBLICIDADES
              </h2>
              {loading && <span className="absolute right-0 text-xs font-black text-[#1860FA] animate-pulse">SINCRONIZANDO...</span>}
            </div>

            <div className="flex flex-wrap gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-200 shadow-inner">
              {['header', 'home', 'noticias', 'memes', 'parana', 'publicaciones'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => { setActiveAdTab(tab); setSelectedSlot(null); }}
                  className={`px-6 py-2.5 rounded-xl font-black text-[10px] tracking-widest uppercase transition-all shadow-sm cursor-pointer ${activeAdTab === tab ? 'bg-slate-800 text-white' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-100 hover:text-slate-700'}`}
                >
                  {tab === 'header' ? 'BANNER HEADER' : tab.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="pt-4">
              {activeAdTab === 'header' && (
                <div className="space-y-5">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Banner superior visible en Home, Noticias, Memes y Paraná
                  </p>
                  {renderSlotsContainer('header', 0, true, 'Banner Header')}
                </div>
              )}

              {activeAdTab === 'home' && (
                <div className="space-y-5">
                  {renderHeaderPublicidad('home', 'Distribución: 4 Ranuras Estándar + hasta 5 banners de sección')}
                  {renderSlotsContainer('home', 4, true, 'Banner Home')}
                  <div className="space-y-3 border-t border-slate-200 pt-6">
                    <h3 className="font-black text-sm uppercase tracking-widest text-slate-700">
                      Banners de Más Actualidad
                    </h3>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Se muestran en orden, después de cada dos filas de tarjetas. Si no cargás banners, la sección queda como está.
                    </p>
                    {renderSlotsContainer('home_actualidad', 0, true, 'Banner Más Actualidad')}
                  </div>
                </div>
              )}

              {activeAdTab === 'noticias' && (
                <div className="space-y-5">
                  {renderHeaderPublicidad('noticias', 'Distribución: 4 Ranuras Estándar + hasta 5 banners de sección')}
                  {renderSlotsContainer('noticias', 4, true, 'Banner Noticias')}
                  <div className="space-y-3 border-t border-slate-200 pt-6">
                    <h3 className="font-black text-sm uppercase tracking-widest text-slate-700">Banners de Más Actualidad</h3>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Se muestran en orden, después de cada dos filas. Si no cargás banners, el listado queda como está.</p>
                    {renderSlotsContainer('noticias_actualidad', 0, true, 'Banner Más Actualidad Noticias')}
                  </div>
                </div>
              )}

              {activeAdTab === 'memes' && (
                <div className="space-y-5">
                  {renderHeaderPublicidad('memes', 'Distribución: 4 Ranuras Estándar + hasta 5 banners de sección')}
                  {renderSlotsContainer('memes', 4, true, 'Banner Memes')}
                  <div className="space-y-3 border-t border-slate-200 pt-6">
                    <h3 className="font-black text-sm uppercase tracking-widest text-slate-700">Banners de Más Actualidad</h3>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Se muestran en orden, después de cada dos filas. Si no cargás banners, el listado queda como está.</p>
                    {renderSlotsContainer('memes_actualidad', 0, true, 'Banner Más Actualidad Memes')}
                  </div>
                </div>
              )}

              {activeAdTab === 'parana' && (
                <div className="space-y-5">
                  {renderHeaderPublicidad('parana', 'Distribución: 4 Ranuras Estándar + hasta 5 banners de sección')}
                  {renderSlotsContainer('parana', 4, true, 'Banner Paraná')}
                  <div className="space-y-3 border-t border-slate-200 pt-6">
                    <h3 className="font-black text-sm uppercase tracking-widest text-slate-700">Banners de Más Actualidad</h3>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Se muestran en orden, después de cada dos filas. Si no cargás banners, el listado queda como está.</p>
                    {renderSlotsContainer('parana_actualidad', 0, true, 'Banner Más Actualidad Paraná')}
                  </div>
                </div>
              )}

              {activeAdTab === 'publicaciones' && (
                <div className="space-y-5">
                  {renderHeaderPublicidad('noticia_detalle', 'Distribución: 5 Ranuras Estándar + hasta 5 banners de publicaciones')}
                  {renderSlotsContainer('noticia_detalle', 5, true, 'Banner Publicaciones')}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'metricas' && (
          <div className="animate-fade-in">
            <AdminMetricas />
          </div>
        )}

        {activeTab === 'principales' && (
          <div className="animate-fade-in">
            <div className="relative flex justify-center items-center border-b border-slate-100 pb-6 mb-8">
              <h2 className="text-3xl font-black inline-block tracking-tighter text-slate-800 border-b-[4px] border-[#1860FA] pb-2 text-center">
                GESTIÓN DE PRINCIPALES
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