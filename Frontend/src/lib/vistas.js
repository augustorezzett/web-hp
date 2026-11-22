import { supabase } from './supabaseClient';

const CLAVE_SESION = 'hp_vistas_sesion';
const CLAVE_VISITANTE = 'hp_visitante';
const CLAVE_ORIGEN = 'hp_origen';

// Clasifica de dónde llega la visita. Se guarda solo la etiqueta, nunca la URL
// completa: la tabla de métricas no debe tener datos personales.
const clasificarOrigen = (referrer) => {
  if (!referrer) return 'directo';

  let host = '';
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return 'otros';
  }

  if (host.includes('whatsapp') || host.includes('wa.me') || host === 'l.wl.co') return 'whatsapp';
  if (host.includes('instagram')) return 'instagram';
  if (host.includes('facebook') || host.includes('fb.')) return 'facebook';
  if (host.includes('google')) return 'google';
  if (host.includes('t.co') || host.includes('twitter') || host === 'x.com') return 'x';
  if (host.includes('bing') || host.includes('yahoo') || host.includes('duckduckgo')) return 'buscadores';
  return 'otros';
};

const detectarDispositivo = () => {
  if (typeof window === 'undefined') return 'desconocido';
  // Mismo corte que usa el diseño (Tailwind `md`).
  return window.matchMedia('(max-width: 767px)').matches ? 'movil' : 'escritorio';
};

// Identificador aleatorio del navegador. No es una huella del dispositivo:
// se genera al azar la primera vez y sirve para contar visitantes distintos.
const obtenerVisitante = () => {
  try {
    let id = localStorage.getItem(CLAVE_VISITANTE);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(CLAVE_VISITANTE, id);
    }
    return id;
  } catch {
    return null;
  }
};

// El `document.referrer` solo trae el origen externo en la primera página que
// se abre. Si alguien entra por WhatsApp a la portada y después abre una nota,
// en la nota el referrer ya viene vacío. Por eso el origen se guarda en la
// sesión de la pestaña y se reutiliza para todas las notas de esa visita.
const obtenerOrigen = () => {
  try {
    const guardado = sessionStorage.getItem(CLAVE_ORIGEN);
    if (guardado) return guardado;

    const origen = clasificarOrigen(document.referrer);
    sessionStorage.setItem(CLAVE_ORIGEN, origen);
    return origen;
  } catch {
    return clasificarOrigen(document.referrer);
  }
};

// Registra una visita por nota y por sesión de pestaña. La marca se guarda en
// sessionStorage antes de la petición, así que las recargas, el doble efecto de
// StrictMode y la vuelta atrás del historial no inflan el contador.
export const registrarVista = async (articleId) => {
  if (!articleId) return;

  try {
    const vistas = JSON.parse(sessionStorage.getItem(CLAVE_SESION) || '[]');
    if (vistas.includes(String(articleId))) return;
    vistas.push(String(articleId));
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(vistas));
  } catch {
    // Sin sessionStorage se registra igual: es preferible una visita de más.
  }

  const { error } = await supabase.from('article_views').insert([{
    article_id: articleId,
    visitor_hash: obtenerVisitante(),
    referrer: obtenerOrigen(),
    dispositivo: detectarDispositivo(),
  }]);

  if (error) console.warn('No se pudo registrar la vista:', error.message);
};
