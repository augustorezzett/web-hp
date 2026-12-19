# Humor Paranaense

Portal de noticias, memes y humor de Paraná y Entre Ríos.

**En producción:** [humorparanaense.com.ar](https://humorparanaense.com.ar)

> Proyecto real para un cliente. El código se publica con su autorización.

### Publicación y seguridad

Esta copia pública preserva la historia original del proyecto (autores, fechas y mensajes de commit). Antes de publicarla se auditó el historial completo:

- **Sin credenciales en el repo:** `.env` nunca estuvo versionado; solo está la plantilla `.env.example`. La URL y la anon key de Supabase son públicas por diseño (viajan al navegador); la protección de los datos vive en las policies de RLS y en Supabase Auth.
- **Emails personales anonimizados:** los commits de colaboradores con email personal se reescribieron a un alias `noreply` de GitHub.
- **Sin ruido ajeno a la app:** se retiraron artefactos que no forman parte del producto.
- **Los datos del negocio no están en el repo:** artículos, anuncios, comentarios y métricas viven en Supabase.

---

## Qué es

Un diario digital con:

- Home con portada editable y secciones (Noticias, Memes, Paraná).
- Detalle de nota con contenido enriquecido (editor Quill), comentarios con moderación y likes.
- Búsqueda sin tildes.
- Últimas noticias con scroll infinito.
- Panel de administración para publicar notas, gestionar anuncios y ver métricas.
- SEO para buscadores y redes: meta tags Open Graph por nota, `sitemap.xml` dinámico y prerender para bots.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7 |
| Datos y auth | Supabase (Postgres, Auth, Storage) |
| Deploy | Vercel (SPA + funciones edge en `api/`) |
| Contenido | react-quill-new, DOMPurify |
| UI | lucide-react, sweetalert2 |

## Arquitectura

```
Navegador
   │
   ├─ /, /noticias, /memes, /parana ... ──► index.html (SPA React)
   │
   ├─ /:seccion/:slug  (si es un bot)  ──► /api/prerender  ──► Supabase
   │                                         meta tags OG
   ├─ /sitemap.xml                     ──► /api/sitemap     ──► Supabase
   │
   └─ Consultas del cliente ──────────────► Supabase (PostgREST + RLS)
```

Los rewrites viven en `Frontend/vercel.json`: los bots que piden una nota reciben
HTML con los meta tags correctos; el resto recibe la SPA.

## Desafíos técnicos

- **SEO en una SPA.** `Frontend/api/prerender.js` detecta bots por user-agent y responde
  Open Graph por nota; el cliente React sigue siendo una SPA normal. Incluye validación
  de la ruta de redirect y `encodeURIComponent` en las consultas.
- **Búsqueda sin tildes en Postgres.** `supabase/migrations/...busqueda_articulos.sql`:
  función `buscar_articulos` sobre una columna normalizada, en vez de filtrar en el navegador.
- **Moderación de comentarios en el servidor.** Trigger `moderar_comentario`: el cliente
  propone, la base decide. El campo `aprobado` no se puede subir desde el navegador.
- **HTML enriquecido seguro.** `Frontend/src/lib/sanitize.js` usa DOMPurify con allowlist
  de tags y atributos, bloqueo de `javascript:` y de iframes fuera de una lista de hosts
  (YouTube, Instagram, X, TikTok, Facebook, Vimeo).
- **Rendimiento.** Consultas con columnas explícitas (sin traer el cuerpo completo en las
  tarjetas), code splitting del panel y del editor con `React.lazy`, caché compartida de
  anuncios y del clima.

## Calidad y proceso

[`AUDITORIA.md`](./AUDITORIA.md) documenta una auditoría propia del proyecto: 10 hallazgos
priorizados (5 de seguridad), las mediciones que los respaldan y un plan de 3 PRs con su
estado de ejecución.

Resultados medidos en la auditoría:

- Bundle inicial: **−40% de JS** y **−34% de CSS** (gzip) por code splitting y limpieza.
- Consultas de tarjetas: **−56% a −68% de bytes** al pedir solo las columnas necesarias.
- `npm run lint`: de 16 errores a **0**.
- CI en GitHub Actions: lint + build en cada push.

## Estructura

```
Frontend/            App React (Vite)
  src/pages/         Home, Noticias, NoticiaDetalle, Memes, Parana, Busqueda,
                     UltimasNoticias, Admin, LoginAdmin, NotFound
  src/components/    Navbar, NoticiaCard, Interacciones, WidgetClima, banners...
  src/lib/           supabaseClient, consultas, anuncios (caché), sanitize
  api/prerender.js   meta tags para bots
  api/sitemap.js     sitemap.xml desde Supabase
supabase/            migraciones SQL (moderación, búsqueda, slug único, métricas...)
docs/                informe de PRs
.github/workflows/   CI
```

## Desarrollo local

Requisitos: Node 20+, un proyecto de Supabase y las variables de `Frontend/.env.example`.

```bash
cd Frontend
npm install
cp .env.example .env   # completar con las claves de tu proyecto
npm run dev
```

Más detalle en [`Frontend/README.md`](./Frontend/README.md).

## Pendientes conocidos

- Sin tests automatizados; el candidato natural es `api/prerender.js`.
- `article_likes` permite leer `user_fingerprint` con la clave anónima (dato
  pseudónimo, no una credencial). Endurecerlo requiere mover las lecturas y el
  borrado a RPCs y revocar `SELECT`.
- Algunas migraciones se aplican a mano en el SQL Editor porque el repo no tiene
  el CLI de Supabase enlazado.

## Autor

Augusto Rezzett — [github.com/augustorezzett](https://github.com/augustorezzett)
