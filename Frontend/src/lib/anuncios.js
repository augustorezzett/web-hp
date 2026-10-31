import { supabase } from './supabaseClient';
import { COLUMNAS_ANUNCIO } from './consultas';

// Caché compartida de anuncios.
//
// Antes, una sola carga de la home pedía `ads` cuatro veces (BannerHeader,
// BannerSeccion, TopNoticias y MasActualidad). Ahora se descarga una vez y se
// reparte por ubicación; el TTL corto evita mostrar cambios del admin por mucho
// tiempo, y `enCurso` deduplica pedidos simultáneos (varios componentes montan
// a la vez).
const TTL_MS = 60 * 1000;

let cache = { datos: null, expira: 0 };
let enCurso = null;

const descargar = async () => {
  const { data, error } = await supabase
    .from('ads')
    .select(COLUMNAS_ANUNCIO)
    .eq('activo', true)
    .order('slot_index', { ascending: true });

  if (error) throw error;
  return data || [];
};

/**
 * Devuelve los anuncios activos filtrados en memoria.
 * Mantiene la forma `{ data, error }` de Supabase para no cambiar los llamadores.
 */
export const obtenerAnuncios = async ({ ubicacion, esBanner, limite } = {}) => {
  try {
    if (!cache.datos || Date.now() > cache.expira) {
      if (!enCurso) {
        enCurso = descargar()
          .then((datos) => {
            cache = { datos, expira: Date.now() + TTL_MS };
            return datos;
          })
          .finally(() => {
            enCurso = null;
          });
      }
      await enCurso;
    }

    let filtrados = cache.datos || [];
    if (ubicacion) filtrados = filtrados.filter((ad) => ad.ubicacion === ubicacion);
    if (typeof esBanner === 'boolean') filtrados = filtrados.filter((ad) => ad.es_banner === esBanner);
    if (limite) filtrados = filtrados.slice(0, limite);

    return { data: filtrados, error: null };
  } catch (error) {
    return { data: null, error };
  }
};

// El admin modifica anuncios: al guardar conviene invalidar para ver los cambios.
export const invalidarAnuncios = () => {
  cache = { datos: null, expira: 0 };
};
