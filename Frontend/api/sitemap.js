export const config = {
  runtime: 'edge',
};

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

const SITIO = 'https://humorparanaense.com.ar';

// Páginas fijas del sitio (las que no dependen de la base).
const PAGINAS_FIJAS = [
  { ruta: '/', prioridad: '1.0', frecuencia: 'daily' },
  { ruta: '/ultimas-noticias', prioridad: '0.9', frecuencia: 'daily' },
  { ruta: '/noticias', prioridad: '0.8', frecuencia: 'daily' },
  { ruta: '/memes', prioridad: '0.8', frecuencia: 'daily' },
  { ruta: '/parana', prioridad: '0.8', frecuencia: 'daily' },
];

const escapeXml = (texto = '') =>
  String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const obtenerArticulos = async () => {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/articles?select=categoria,slug,id,created_at&order=created_at.desc&limit=5000`,
    {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
    }
  );

  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
};

const urlDeArticulo = (articulo) => {
  const seccion = (articulo.categoria || 'noticias').toLowerCase();
  const slug = articulo.slug || articulo.id;
  return `${SITIO}/${encodeURIComponent(seccion)}/${encodeURIComponent(slug)}`;
};

const construirSitemap = (articulos) => {
  const fijas = PAGINAS_FIJAS.map(
    ({ ruta, prioridad, frecuencia }) => `  <url>
    <loc>${escapeXml(SITIO + ruta)}</loc>
    <changefreq>${frecuencia}</changefreq>
    <priority>${prioridad}</priority>
  </url>`
  ).join('\n');

  const notas = articulos
    .map((articulo) => {
      const lastmod = articulo.created_at
        ? `\n    <lastmod>${new Date(articulo.created_at).toISOString()}</lastmod>`
        : '';
      return `  <url>
    <loc>${escapeXml(urlDeArticulo(articulo))}</loc>${lastmod}
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${fijas}
${notas}
</urlset>`;
};

export default async function handler() {
  let articulos = [];

  try {
    articulos = await obtenerArticulos();
  } catch {
    // Si Supabase no responde, igual devolvemos las páginas fijas.
  }

  return new Response(construirSitemap(articulos), {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
