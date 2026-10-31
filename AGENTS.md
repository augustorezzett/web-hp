# AGENTS.md — Proyecto WEB-HP (Humor Paranaense)

Portal web de noticias/humor ("Humor Paranaense"). UI en español. Repo: `github.com/gabagit/WEB-HP`, rama `main`.

## Mapa del repo

```
Frontend/            # App real en producción (React + Vite + Tailwind + Supabase)
  src/pages/         # Home, Noticias, NoticiaDetalle, Memes, Parana, Busqueda, UltimasNoticias, Admin, LoginAdmin, NotFound
  src/components/    # Navbar, BigHeader, BannerHeader, BannerSeccion, BannerPublicidad, NoticiaCard, TopNoticias,
                     # MasActualidad, Interacciones, WidgetClima, SkeletonCard, ProtectedRoute, AdminPrincipales
  src/lib/supabaseClient.js   # cliente Supabase (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
  src/utils/alertas.js        # wrapper de SweetAlert2
  api/prerender.js   # función edge de Vercel: meta tags para bots (WhatsApp, Twitter, Google...)
  vercel.json        # rewrites: bots → /api/prerender, resto → index.html
supabase/            # config del CLI + migrations (la carpeta migrations está vacía hoy)
Backend/demo/        # Spring Boot 3.5.13 / Java 21 / JPA / PostgreSQL. NO lo usa el frontend.
```

## Stack

- React 19, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), react-router-dom 7, react-helmet-async (SEO), lucide-react (iconos), sweetalert2 (alertas), react-quill-new (editor del admin), @dnd-kit (reordenar en admin).
- Datos: Supabase (Postgres + Auth + Storage). El frontend habla **directo** con Supabase; no hay API propia en uso.
- Deploy: Vercel (`Frontend` como root).

## Comandos (ejecutar dentro de `Frontend/`)

```powershell
npm install       # dependencias
npm run dev       # dev server Vite
npm run build     # build de producción
npm run lint      # ESLint
npm run preview   # servir el build
```

Variables de entorno: `Frontend/.env` (no versionado) con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
En Vercel, `api/prerender.js` usa además `SUPABASE_URL` y `SUPABASE_ANON_KEY` (sin prefijo `VITE_`).

## Convenciones

- JSX + JavaScript (no TypeScript). Componentes en PascalCase, archivos `.jsx`.
- Estilos con clases utilitarias de Tailwind directamente en el JSX; paleta basada en `#1860FA` y `#F8FAFC`. Colores/tamaños existentes se reutilizan, no se inventan.
- Textos de UI, nombres de variables de dominio y comentarios en español.
- Rutas declaradas en `Frontend/src/App.jsx`. `Admin` está protegida por `ProtectedRoute` (Supabase Auth).
- Comentarios con numeración `// #5`, `// #10`… son marcas de revisiones anteriores: respetarlas, no renumerar.

## Reglas para trabajar acá

1. Tocá solo lo que el pedido requiere; no refactorices archivos no relacionados.
2. Antes de dar por terminado un cambio: `npm run build` (y `npm run lint` si tocaste lógica).
3. Nunca commitees `.env`, claves de Supabase ni `node_modules/`.
4. No rompas el prerender de bots: si cambiás rutas (`/:seccion/:slug`) o los campos de la noticia usados en meta tags, revisá `api/prerender.js` y `vercel.json`.
5. `Backend/demo` es legado/experimento (tiene su propio `pom.xml` y `application.properties`). No lo modifiques ni lo arranques salvo que se pida explícitamente.
6. Las migraciones de `supabase/migrations` están vacías: el esquema real vive en el proyecto remoto de Supabase. Si hace falta un cambio de base, pedí el SQL o el acceso antes de inventar tablas.
7. Encoding: hay caracteres mojibake (`�?"`) en algunos comentarios de `App.jsx` y `api/prerender.js`. Si editás esas líneas, normalizá a UTF-8 sin expandir el cambio a todo el archivo.

## Pendientes conocidos

- Sin tests automatizados.
- Esquema de Supabase sin versionar (migrations vacías).
- Mojibake en comentarios y en algunos textos largos.
