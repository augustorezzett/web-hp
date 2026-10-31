export const config = {
  runtime: 'edge',
};

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

const BOT_PATTERNS = [
  'whatsapp', 'facebookexternalhit', 'twitterbot', 'telegrambot',
  'linkedinbot', 'googlebot', 'bingbot', 'slurp', 'duckduckbot',
  'baiduspider', 'yandexbot', 'sogou', 'exabot', 'crawler', 'spider'
];

const esBot = (userAgent = '') => {
  const ua = userAgent.toLowerCase();
  return BOT_PATTERNS.some(p => ua.includes(p));
};

const extraerSlug = (pathname) => {
  const match = pathname.match(/^\/[^/]+\/([^/]+)\/?$/);
  return match ? match[1] : null;
};

// #5 — Escape XSS para meta tags
const escapeHtml = (str = '') =>
  str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// Evita open redirect: solo se aceptan rutas internas absolutas.
// Se descartan caracteres de control (pueden partir el header Location).
const sinControl = (texto) =>
  Array.from(texto)
    .filter((ch) => ch.charCodeAt(0) > 31 && ch.charCodeAt(0) !== 127)
    .join('');

const normalizarRuta = (ruta) => {
  if (typeof ruta !== 'string') return '/';
  const limpia = sinControl(ruta).trim();
  if (!limpia.startsWith('/')) return '/';
  if (limpia.startsWith('//') || limpia.startsWith('/\\')) return '/';
  return limpia;
};

const obtenerNoticia = async (slug) => {
  const resBySlug = await fetch(
    `${SUPABASE_URL}/rest/v1/articles?slug=eq.${encodeURIComponent(slug)}&select=titulo,subtitulo,imagen_url,categoria,created_at&limit=1`,
    {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      }
    }
  );

  const dataSlug = await resBySlug.json();
  if (dataSlug.length > 0) return dataSlug[0];

  if (/^\d+$/.test(slug)) {
    const resById = await fetch(
      `${SUPABASE_URL}/rest/v1/articles?id=eq.${encodeURIComponent(slug)}&select=titulo,subtitulo,imagen_url,categoria,created_at&limit=1`,
      {
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        }
      }
    );
    const dataById = await resById.json();
    if (dataById.length > 0) return dataById[0];
  }

  return null;
};

const construirHTML = (noticia, url) => {
  // #5 — todos los valores escapados antes de insertarlos en el HTML
  const tituloRaw = noticia
    ? `${noticia.titulo} | Humor Paranaense`
    : 'Humor Paranaense — Noticias y humor de Paraná';

  const descripcionRaw = noticia?.subtitulo
    || 'Noticias, memes y humor de Paraná, Entre Ríos.';

  const imagenRaw = noticia?.imagen_url
    || 'https://humorparanaense.com.ar/og-default.jpg';

  const titulo = escapeHtml(tituloRaw);
  const imagen = escapeHtml(imagenRaw);

  const descCruda = descripcionRaw.length > 160
    ? descripcionRaw.slice(0, 157) + '...'
    : descripcionRaw;
  const desc = escapeHtml(descCruda);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${titulo}</title>
  <meta name="description" content="${desc}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Humor Paranaense" />
  <meta property="og:title" content="${titulo}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:image" content="${imagen}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:url" content="${escapeHtml(url)}" />
  <meta property="og:locale" content="es_AR" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${titulo}" />
  <meta name="twitter:description" content="${desc}" />
  <meta name="twitter:image" content="${imagen}" />
</head>
<body>
  <h1>${titulo}</h1>
  <p>${desc}</p>
</body>
</html>`;
};

export default async function handler(req) {
  const url = new URL(req.url);
  const userAgent = req.headers.get('user-agent') || '';

  const slugDirecto = url.searchParams.get('slug');
  const seccion = url.searchParams.get('seccion');
  // normalizarRuta bloquea el open redirect vía ?path=https://otro-sitio
  const realPath = normalizarRuta(
    slugDirecto && seccion
      ? `/${seccion}/${slugDirecto}`
      : (url.searchParams.get('path') || url.pathname)
  );

  if (!esBot(userAgent)) {
    return new Response(null, {
      status: 302,
      headers: { Location: realPath }
    });
  }

  const slug = slugDirecto || extraerSlug(realPath);
  let noticia = null;

  if (slug) {
    try {
      noticia = await obtenerNoticia(slug);
    } catch {
      // silencioso en producción
    }
  }

  const canonicalUrl = `https://humorparanaense.com.ar${realPath}`;
  const html = construirHTML(noticia, canonicalUrl);

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    }
  });
}