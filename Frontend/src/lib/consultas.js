// Listas de columnas para las consultas a Supabase.
//
// `contenido` es el JSON con el cuerpo completo de la nota y pesa más que todas
// las demás columnas juntas. Las tarjetas no lo usan, así que se pide solo lo
// necesario (medido: 11 filas pasan de 11.331 B a 3.566 B).

export const COLUMNAS_TARJETA =
  'id, titulo, subtitulo, categoria, imagen_url, created_at, slug, etiquetas, epigrafe_portada, orden_home, orden_categoria';

// Artículo completo: solo para la página de detalle y el editor del admin.
export const COLUMNAS_ARTICULO = `${COLUMNAS_TARJETA}, contenido, fecha_creacion`;

// Anuncios: lo que usan los banners y los slots.
export const COLUMNAS_ANUNCIO =
  'id, ubicacion, slot_index, es_banner, activo, imagen_url, link_url, banner_position, created_at';
