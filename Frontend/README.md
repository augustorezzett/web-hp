# Humor Paranaense — Frontend

Portal de noticias, memes y actualidad de Paraná y Entre Ríos.
React + Vite + Tailwind CSS 4 + Supabase. Deploy en Vercel.

## Requisitos

- Node.js 20 o superior
- Una cuenta/proyecto de Supabase con las tablas `articles`, `ads`, `ad_config`, `comments` y `article_likes`

## Puesta en marcha

```bash
cd Frontend
npm install
cp .env.example .env   # completar con las claves del proyecto
npm run dev
```

Variables de entorno necesarias en `Frontend/.env`:

| Variable | Uso |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase (cliente) |
| `VITE_SUPABASE_ANON_KEY` | Anon key de Supabase (cliente) |

En Vercel, además, las funciones de `api/` usan `SUPABASE_URL` y `SUPABASE_ANON_KEY`
(sin el prefijo `VITE_`, porque corren en el servidor).

## Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo (Vite) |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Sirve el build localmente |
| `npm run lint` | ESLint sobre todo el proyecto |

## Estructura

```
src/
  pages/          Home, Noticias, NoticiaDetalle, Memes, Parana, Busqueda,
                  UltimasNoticias, Admin, LoginAdmin, NotFound
  components/     Navbar, BigHeader, BannerHeader, BannerSeccion, NoticiaCard,
                  TopNoticias, MasActualidad, Interacciones, WidgetClima, ...
  lib/            supabaseClient, consultas (columnas), anuncios (caché), sanitize (DOMPurify)
  hooks/          useScrollTop
  utils/          alertas (SweetAlert2)
api/
  prerender.js    Meta tags para bots (WhatsApp, Twitter, Google...)
  sitemap.js      sitemap.xml generado desde Supabase
```

## Rutas

| Ruta | Página |
|---|---|
| `/` | Home |
| `/ultimas-noticias` | Últimas noticias (scroll infinito) |
| `/noticias`, `/memes`, `/parana` | Secciones |
| `/busqueda?q=...` | Resultados de búsqueda |
| `/:seccion/:slug` | Detalle de una nota |
| `/panel-hparanaense-teo` | Login del panel |
| `/admin-dashboard` | Panel de administración (protegido con Supabase Auth) |

## SEO y bots

`vercel.json` redirige a los bots que piden `/:seccion/:slug` hacia `api/prerender`,
que devuelve los meta tags Open Graph de la nota. El resto de las visitas recibe
`index.html` y la app de React.

`/sitemap.xml` lo genera `api/sitemap.js` a partir de los artículos de Supabase.

## Base de datos

Las migraciones están en `supabase/migrations`. Se aplican con el CLI de Supabase
o pegándolas en el SQL Editor del proyecto:

- `comments_moderation.sql` — moderación de comentarios
- `articles_slug_unico.sql` — slug único y estable
- `busqueda_articulos.sql` — búsqueda en Postgres sin tildes (`buscar_articulos`)
