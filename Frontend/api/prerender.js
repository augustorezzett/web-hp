export const config = {
  runtime: 'edge',
};

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

// Bots que interceptamos
const BOT_PATTERNS = [
  'whatsapp', 'facebookexternalhit', 'twitterbot', 'telegrambot',
  'linkedinbot', 'googlebot', 'bingbot', 'slurp', 'duckduckbot',
  'baiduspider', 'yandexbot', 'sogou', 'exabot', 'crawler', 'spider'
];

const esBot = (userAgent = '') => {
  const ua = userAgent.toLowerCase();
  return BOT_PATTERNS.some(p => ua.includes(p));
};

// Extrae el slug de la URL — solo aplica a rutas de detalle
const extraerSlug = (pathname) => {
  // Rutas tipo /:seccion/:slug
  const match = pathname.match(/^\/[^/]+\/([^/]+)\/?$/);
  return match ? match[1] : null;
};

const obtenerNoticia = async (slug) => {
  // Primero intentar por slug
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

  // Fallback: intentar por id numérico
  if (!isNaN(slug)) {
    const resById = await fetch(
      `${SUPABASE_URL}/rest/v1/articles?id=eq.${slug}&select=titulo,subtitulo,imagen_url,categoria,created_at&limit=1`,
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
  const titulo = noticia
    ? `${noticia.titulo} | Humor Paranaense`
    : 'Humor Paranaense — Noticias y humor de Paraná';

  const descripcion = noticia?.subtitulo
    || 'Noticias, memes y humor de Paraná, Entre Ríos.';

  const imagen = noticia?.imagen_url
    || 'https://humorparanaense.com.ar/og-default.jpg';

  const desc = descripcion.length > 160
    ? descripcion.slice(0, 157) + '...'
    : descripcion;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${titulo}</title>
  <meta name="description" content="${desc}" />

  <!-- Open Graph -->
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Humor Paranaense" />
  <meta property="og:title" content="${titulo}" />
  <meta property="og:description" content="${desc}" />
  <meta property="og:image" content="${imagen}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:url" content="${url}" />
  <meta property="og:locale" content="es_AR" />

  <!-- Twitter Card -->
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

  // Si no es bot, redirigir al sitio normal
  if (!esBot(userAgent)) {
    return new Response(null, {
      status: 302,
      headers: { Location: url.pathname + url.search }
    });
  }

  const slug = extraerSlug(url.pathname);
  let noticia = null;

  if (slug) {
    try {
      noticia = await obtenerNoticia(slug);
    } catch (e) {
      console.error('Error obteniendo noticia:', e);
    }
  }

  const html = construirHTML(noticia, req.url);

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    }
  });
}