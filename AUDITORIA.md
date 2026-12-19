# Auditoría técnica — Proyecto WEB-HP (Humor Paranaense)

Fecha: 2026-10-30
Alcance: `Frontend/` (app en producción), `api/prerender.js`, `vercel.json`, `supabase/`, `Backend/`.
Método: lectura completa del código, `npm run build`, `npm run lint`, y medición real de payloads contra la API de Supabase con la clave anon.

---

## Resumen ejecutivo

El proyecto está **funcional y ordenado para su tamaño** (32 artículos, 28 anuncios), pero acumula deuda de tres tipos: **consultas que traen columnas de más**, **código muerto del template de Vite**, y **puntos de seguridad que dependen 100% de RLS** sin nada que lo respalde en el cliente.

Lo más urgente no es la performance: son **5 hallazgos de seguridad** y **2 bugs de negocio** (no hay logout del admin; el slug cambia al editar una nota y rompe los links ya compartidos).

| # | Severidad | Tema | Impacto |
|---|---|---|---|
| 1 | 🔴 Alta | Sin botón de cerrar sesión en el admin | Cualquiera que use la PC queda logueado para siempre |
| 2 | 🔴 Alta | `aprobado` de comentarios se decide en el cliente | Moderación evitable llamando la API directo |
| 3 | 🔴 Alta | `dangerouslySetInnerHTML` sin sanitizar | XSS almacenado si se cuela HTML por el editor/BD |
| 4 | 🟠 Media | Open redirect en `/api/prerender?path=` | Phishing usando el dominio del diario |
| 5 | 🟠 Media | Slug regenerado al editar | Links compartidos mueren; slugs duplicados |
| 6 | 🟠 Media | `select('*')` en 6 lugares | 3,2× más bytes por carga (medido) |
| 7 | 🟠 Media | Búsqueda filtra 500 artículos en el navegador | Crece lineal: 500 notas ≈ 450 KB por búsqueda |
| 8 | 🟠 Media | Bundle único de 839 KB sin code splitting | Admin + editor Quill cargan en la home |
| 9 | 🟡 Baja | `npm run lint` falla (16 errores) | No se puede usar como gate de CI |
| 10 | 🟡 Baja | ~40 KB de CSS/JS muerto del template | Peso y ruido en el repo |

---

## 1. Seguridad

### 1.1 🔴 No existe forma de cerrar sesión

`ProtectedRoute.jsx` escucha `onAuthStateChange`, pero en todo el código **no hay una sola llamada a `supabase.auth.signOut()`**. El admin logueado no tiene botón de salida: solo se desloguea borrando el storage del navegador o esperando que expire el token.

- Archivos: `src/pages/Admin.jsx`, `src/pages/LoginAdmin.jsx`, `src/components/ProtectedRoute.jsx`
- Fix: botón "Salir" en el header del admin → `await supabase.auth.signOut()` + `navigate('/panel-hparanaense-teo')`.

### 1.2 🔴 La aprobación de comentarios se calcula en el cliente

```js
// src/components/Interacciones.jsx:97-104
const esAprobado = analizarComentario(texto);
await supabase.from('comments').insert([{ ..., aprobado: esAprobado }]);
```

El campo `aprobado` lo escribe el navegador. Cualquiera puede hacer un `POST` a `/rest/v1/comments` con `aprobado: true` y saltear el filtro de spam. Además `PATRONES_RECHAZO` (línea 25) es una lista negra trivialmente evitable.

- Fix real: policy de RLS que fuerce `with check (aprobado = false)` en `INSERT` para `anon`, y un trigger/Edge Function que aplique el filtro del lado servidor.
- Mínimo aceptable: no mandar `aprobado` desde el cliente y poner `default false` en la columna.
- Verificación pendiente: no pude inspeccionar las policies (la API no las expone). Con la anon key, `comments` devuelve 0 filas, lo cual es consistente con RLS activo, pero **no prueba** que el `INSERT` esté restringido.

### 1.3 🔴 HTML de la base inyectado sin sanitizar

```jsx
// src/pages/NoticiaDetalle.jsx:233 y 253
dangerouslySetInnerHTML={{ __html: sanearHTML(noticia.contenido) }}
```

`sanearHTML` (línea 222) solo reemplaza `&nbsp;`. Todo lo demás pasa crudo: `<script>`, `<iframe>`, `onerror=`. Hoy el contenido lo escribe el admin, así que el riesgo es "admin comprometido o cuenta filtrada" → escalada a XSS para todos los lectores. Con el punto 1.2 (comentarios) la superficie crece.

- Fix: `dompurify` al renderizar (allowlist de tags: `p, h2, h3, strong, em, a, ul, ol, li, img, iframe[youtube]`).
- Complementario: sanitizar al **guardar** en el admin, no solo al mostrar.

### 1.4 🟠 Open redirect en el prerender

```js
// api/prerender.js:117-126
const realPath = ... url.searchParams.get('path') || url.pathname;
if (!esBot(userAgent)) return new Response(null, { status: 302, headers: { Location: realPath } });
```

`/api/prerender?path=https://sitio-falso.com` devuelve un 302 a cualquier dominio, desde el dominio del diario. Es el patrón clásico de phishing por confianza.

- Fix: `if (!realPath.startsWith('/')) realPath = '/';` (y lo mismo antes de construir `canonicalUrl`).

### 1.5 🟠 Inyección de query en el prerender

```js
// api/prerender.js:46-48
const resById = await fetch(`${SUPABASE_URL}/rest/v1/articles?id=eq.${slug}&select=...`)
```

`slug` viene de `searchParams` (ya decodificado) y se concatena **sin `encodeURIComponent`** — a diferencia de la consulta por slug de la línea 34, que sí lo hace. Un `slug=1%26select%3D...` altera la query contra PostgREST.

- Fix: `encodeURIComponent(slug)` en las dos consultas.

### 1.6 🟡 El "panel secreto" es solo oscuridad

La ruta `/panel-hparanaense-teo` (`App.jsx:67`) no aporta seguridad: la protección real es RLS. Está bien como mitigación de ruido, pero conviene documentarlo y no confiar en ello. Revisar también que las policies de `articles`, `ads`, `ad_config` sean **solo lectura para `anon`** y escritura exclusiva para usuarios autenticados (hoy `ads` expone 28 filas y `ad_config` 5, correcto para lectura).

### 1.7 🟡 Headers y CSP

`vercel.json` no define headers. Faltan, como mínimo:

```json
"headers": [
  { "source": "/assets/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
  { "source": "/(.*)", "headers": [
    { "key": "X-Content-Type-Options", "value": "nosniff" },
    { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
    { "key": "X-Frame-Options", "value": "SAMEORIGIN" }
  ]}
]
```

CSP: empezar en `Report-Only` (la app usa `<style>` inline y varios CDNs de imágenes, así que una CSP estricta rompe cosas de entrada).

### 1.8 🟡 Uploads sin validación

`Admin.jsx:246-252, 268-271, 323-329` suben archivos sin límite de tamaño ni validación de MIME real. `accept="image/*"` es solo cosmético. Un admin (o una sesión robada) puede llenar el bucket. Mover el límite al bucket de Storage y validar tamaño antes de subir.

---

## 2. Performance y fluidez

### 2.1 🟠 `select('*')` — medido contra tu base real

| Consulta | Código | Bytes con `*` | Bytes con columnas necesarias |
|---|---|---|---|
| Top home (11 filas) | `TopNoticias.jsx:25` | **11.331** | 3.566 (**−68%**) |
| Más Actualidad (30 filas) | `MasActualidad.jsx:26` | **20.063** | 8.797 (**−56%**) |
| Búsqueda (500 filas) | `Busqueda.jsx:31` | 28.980 (hoy 32 filas) | ~1/3 |

La columna que infla todo es `contenido` (JSON con el cuerpo completo de la nota). Se descarga **entera** para pintar tarjetas que solo muestran título, subtítulo, imagen y fecha.

Ocurre en: `TopNoticias.jsx:25`, `MasActualidad.jsx:26`, `NoticiaDetalle.jsx:44,47`, `Busqueda.jsx:31`, `Interacciones.jsx:44`, `Admin.jsx:58`.

- Fix: reemplazar por listas explícitas, como ya hace bien `UltimasNoticias.jsx:42`:
  `select('id, titulo, subtitulo, categoria, imagen_url, created_at, slug, etiquetas, epigrafe_portada, orden_home, orden_categoria')`
- En `NoticiaDetalle` el artículo principal sí necesita `*`; la consulta de "Más Actualidad" (línea 47) no.

### 2.2 🟠 La búsqueda descarga la base y filtra en JS

`Busqueda.jsx:31-55`: trae hasta 500 artículos **con cuerpo incluido** y filtra con `normalizarTexto`. Con 32 notas son 29 KB; con 500 notas del cuerpo completo son ~450 KB y 500 objetos en memoria por búsqueda.

- Fix: mover el filtro a Postgres. Ya tenés el patrón en `Admin.jsx:95` (`ilike`) y la técnica de comodines para tildes en `Admin.jsx:166`. Ideal: columna generada `titulo_busqueda` + índice GIN `pg_trgm`, o `to_tsvector('spanish', ...)`.

### 2.3 🟠 Bundle único de 839 KB (237 KB gzip)

```
dist/assets/index-Bfl1n8mW.js   839.02 kB │ gzip: 236.99 kB
dist/assets/index-CzJOHWDh.css   77.58 kB │ gzip:  13.36 kB
```

Todo entra en un solo chunk: la home carga también `Admin.jsx` (60 KB de fuente), `react-quill-new` + `quill.snow.css` y `sweetalert2`, que solo se usan en `/admin-dashboard`.

- Fix (el de mejor relación esfuerzo/beneficio de toda la lista):

```jsx
const Admin = React.lazy(() => import('./pages/Admin'));
// y envolver <Routes> en <Suspense fallback={...}>
```

Sumar `manualChunks` para `supabase` y `quill` si se quiere separar por librería.

### 2.4 🟠 5 listeners de scroll duplicados, sin `passive`

El mismo bloque (~25 líneas) está copiado en 5 archivos: `Home.jsx:35-47`, `Noticias.jsx:46-58`, `Busqueda.jsx:110-120`, `UltimasNoticias.jsx:195-207`, `NoticiaDetalle.jsx:601-613`. Cada uno registra `scroll` sin `{ passive: true }` y hace `setState` en cada evento (`Home.jsx:14`, `Noticias.jsx:14`, `Busqueda.jsx:70`, `UltimasNoticias.jsx:88`, `NoticiaDetalle.jsx:130`).

- Fix: un componente `<BotonSubir />` + hook `useScrollThreshold(400)` con `requestAnimationFrame` y `passive: true`. Borra ~120 líneas duplicadas y evita 4 re-renders por frame.

### 2.5 🟠 `NoticiaCard` multiplica observadores y eventos globales

`NoticiaCard.jsx:16-58`: cada tarjeta crea su propio `IntersectionObserver` **y** escucha `window.addEventListener('noticiaActivada')`. Cuando una tarjeta entra al centro de la pantalla, dispara un evento global que hace `setState` en **todas** las demás (línea 44-48). Con 30 tarjetas en mobile son 30 observers y hasta 30 re-renders por cambio de tarjeta activa.

- Fix: un único observer a nivel de lista (o `IntersectionObserver` compartido vía contexto), o directamente resolverlo con CSS (`:hover` / scroll-snap) y eliminar el evento global.

### 2.6 🟡 El clima se pide en cada montaje

`WidgetClima.jsx:18-50` hace `fetch` a Open-Meteo cada vez que se monta `TopNoticias` (home + noticias + memes + paraná + cada visita a una nota). Sin cache ni abort.

- Fix: cachear en `sessionStorage` con TTL de 10-15 min y `AbortController` en el cleanup. Es una API gratuita: conviene no abusar.

### 2.7 🟡 4 consultas separadas a `ads` por página

En la home se piden anuncios 4 veces: `BannerHeader` (header), `BannerSeccion` (home), `TopNoticias` (home + `ad_config`), `MasActualidad` (home_actualidad). Son 28 filas en total.

- Fix: un `AdsProvider` (context) que traiga todo una vez y reparta por `ubicacion`. Reduce 4 round-trips a 1 y unifica la lógica de rotación, que hoy está triplicada (`BannerSeccion.jsx:37-57`, `BannerHeader.jsx:39-71`, `NoticiaDetalle.jsx:73-97`).

### 2.8 🟡 CSS inyectado en runtime

`<style>` inline dentro de componentes: `Navbar.jsx:64-80`, `MasActualidad.jsx:156-161`, `UltimasNoticias.jsx:98-103`, `NoticiaDetalle.jsx:534-539`. Además `@keyframes pulseColor` está duplicado en dos archivos.

- Fix: mover a `index.css`. Tailwind 4 ya permite `@theme` / `@keyframes` globales; se elimina el re-parseo de estilos y el riesgo de FOUC.

### 2.9 🟡 Imágenes

- No hay `width`/`height` en casi ningún `<img>` (el contenedor con `aspect-*` salva el CLS en las tarjetas, no en `UltimasNoticias` ni en el cuerpo de la nota).
- No hay `srcset`/`sizes`. Si el proyecto está en Supabase Pro, `imagen_url?width=600&quality=75` (transformaciones de imagen) ahorra mucho en mobile.
- `NoticiaCard.jsx:73` usa `https://via.placeholder.com/600x400` como fallback: servicio externo, lento y con historial de caídas. Ya tenés un data-URI SVG en `NoticiaDetalle.jsx:8` — reutilizarlo.
- `public/LOGO HP.PNG` (45 KB) se usa como favicon; hay un `public/favicon.svg` (9,5 KB) sin usar. El nombre con espacio además se URL-encodea feo.

### 2.10 🟡 `fetchpriority` en minúscula

`NoticiaCard.jsx:77` usa `fetchpriority="high"`. React 19 espera `fetchPriority` (camelCase); en minúscula puede no aplicarse de forma consistente entre navegadores.

---

## 3. Código muerto y deuda

### 3.1 Dependencias sin uso (se pueden borrar ya)

| Paquete | Evidencia |
|---|---|
| `react-helmet-async` | Solo se monta `<HelmetProvider>` (`App.jsx:3,47`); **no hay un solo `<Helmet>`** en el proyecto. La SEO la resuelve `api/prerender.js`. |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | Cero imports. El reordenamiento del admin se hace con botones ▲▼ (`Admin.jsx:144-152`). |
| `autoprefixer`, `postcss` | No hay `postcss.config.js`; Tailwind 4 vía `@tailwindcss/vite` los hace innecesarios. |

### 3.2 Archivos sin uso

- `src/assets/hero.png` (44 KB), `src/assets/react.svg`, `src/assets/vite.svg`
- `public/favicon.svg` (9,5 KB), `public/icons.svg` (5 KB)
- `Frontend/client` — archivo suelto de 2 bytes (basura)
- `Frontend/tailwind.config.js` — **Tailwind 4 no lo lee**; la config vive en el CSS (`@theme`). El archivo da falsa sensación de configuración.
- `src/App.css:1-184` — el 90% es el template de Vite (`.counter`, `.hero`, `#center`, `#next-steps`, `#docs`, `#spacer`, `.ticks`) y usa variables que ya no existen (`--accent-bg`, `--social-bg`). Solo se usan `.animate-fade-in-up` y `.animate-fade-in` (líneas 185-206).

### 3.3 Código muerto dentro de archivos vivos

- `UltimasNoticias.jsx:1` — `useCallback` importado y nunca usado (lo marca ESLint).
- `NoticiaDetalle.jsx:21` — `seccion` desestructurado de `useParams` y nunca usado.
- `Admin.jsx:19` — `navigate` asignado y nunca usado.
- `Admin.jsx:208` y `NoticiaDetalle.jsx:217` — `catch (e)` con `e` sin usar.
- `Interacciones.jsx:120-158` — la rama de **quitar** like es inalcanzable: el botón está `disabled={yaDioLike}` (línea 183). O se habilita el "unlike" o se borra el bloque.
- `App.jsx:20-34` — `SocialButton` recibe `color` pero hardcodea el icono de Instagram; el segundo botón (`@codigo_entrerriano`) muestra el mismo logo.
- `Admin.jsx:382-385` — rama muerta para el bucket `publicidades` (hoy todo sube a `sponsors`).
- `Admin.jsx:363` — `setAdsList(prev => prev.filter(a => !a._temp))` después de `fetchAds()`: `fetchAds` ya reemplaza el estado, es redundante.

### 3.4 Lógica duplicada

- Rotación de banners: 3 implementaciones casi idénticas (`BannerSeccion`, `BannerHeader`, `NoticiaDetalle`).
- `obtenerTiempoHace`: dos versiones distintas (`Interacciones.jsx:5`, `UltimasNoticias.jsx:5`) con criterios diferentes.
- `shuffleArray`: duplicado (`TopNoticias.jsx:6`, `NoticiaDetalle.jsx:11`).
- `normalizarTexto` / `generarSlug` / normalización de tildes: tres variantes (`Busqueda.jsx:8`, `Admin.jsx:9`, `Admin.jsx:163`).
- Bloques de render de `TopNoticias` repetidos 3 veces para `categoria` (líneas 151-210, 238-272): ~80 líneas que se pueden colapsar en un solo layout.

### 3.5 `Backend/demo` — 95 KB de código que no se usa

Spring Boot 3.5.13 / Java 21 con `Article`, `Categoria`, `Comment`, repositorios y controlador. **El frontend no lo referencia**: no hay un solo `fetch` a `:8080`, ni `VITE_API_URL`. Además `Backend/.agents/skills/` tiene 38 archivos de documentación de Supabase versionados en el repo.

- **Resuelto (2026-11-01):** `Backend/demo` eliminado del repo. Queda `Backend/.agents/skills/` (documentación de Supabase para agentes) y `skills-lock.json`.
- `supabase/migrations/20260422233341_remote_schema.sql` está **vacío (0 bytes)**: el esquema no está versionado. `supabase db pull` lo llenaría.

---

## 4. Bugs y comportamientos raros

| # | Dónde | Qué pasa |
|---|---|---|
| 1 | `Admin.jsx:280,289` | El `slug` se **regenera** desde el título en cada edición. Si corregís un título, la URL cambia y todos los links compartidos (WhatsApp, Google) mueren. Tampoco hay control de unicidad: dos notas con el mismo título generan el mismo slug y `prerender.js:44` devuelve la primera. |
| 2 | `Admin.jsx:216-223` | Borrar una noticia no borra sus imágenes de Storage → archivos huérfanos que se siguen pagando. |
| 3 | `AdminPrincipales.jsx:110-128` | El guardado del top hace `reset` + N updates en paralelo con `Promise.all`. Si uno falla, la portada queda a medio ordenar y no hay rollback. Debería ser una función RPC transaccional. |
| 4 | `Interacciones.jsx:59-61` | El fingerprint de like es `btoa(userAgent + screen.width)`: dos personas con el mismo navegador y ancho de pantalla comparten fingerprint (se pueden quitar likes entre sí), y `btoa` **lanza excepción** si el user-agent tiene caracteres no latinos. |
| 5 | `Interacciones.jsx:44-50` | Los comentarios se traen **sin `limit`**. El día que haya 2.000 comentarios aprobados en una nota viral, se descargan todos. |
| 6 | `NoticiaDetalle.jsx:296` | El bloque "relacionado" linkea a `/noticia/${id}`, pero la ruta real es `/:seccion/:slug`. Funciona de casualidad (cae en el fallback por id de la línea 53), pero genera URLs inconsistentes que Google indexa como duplicados. |
| 7 | `NoticiaDetalle.jsx:378-379` | "Noticia no encontrada" se renderiza con **HTTP 200** (soft 404). Igual el catch-all `*` de `App.jsx:77`. Google penaliza soft 404s. |
| 8 | `Home.jsx:24` | `<main>` anidado dentro del `<main>` de `App.jsx:58` → HTML inválido. |
| 9 | `Busqueda.jsx:26` | Si no hay `q`, no limpia `resultados` ni `loading`: al borrar el parámetro queda el estado anterior. |
| 10 | `MasActualidad.jsx:68-82` | `resize` sin debounce, y la cantidad de banners visibles depende de JS (`columnas`) en vez de CSS: al rotar el celular se recalculan tarjetas y banners. |
| 11 | `Navbar.jsx:22-31` | `requestAnimationFrame` dentro del handler sin cancelar el frame anterior: se encolan frames en scroll rápido. |
| 12 | `Navbar.jsx:54-57` | `setTimeout(50ms)` para scrollear después de navegar: frágil, se reemplaza por el `ScrollToTop` que ya existe en `App.jsx:36`. |
| 13 | `NoticiaDetalle.jsx:189` | `window.location.href` y `document.title` se leen **durante el render** (no en un handler). Hoy no hay SSR, pero bloquea cualquier intento futuro de prerender real. |
| 14 | `LoginAdmin.jsx:28` | Tras login no se espera a que `ProtectedRoute` reciba la sesión: funciona por el `onAuthStateChange`, pero es una carrera. |

---

## 5. SEO, accesibilidad y DX

### SEO
- `index.html:2` → `<html lang="en">` en un sitio en español.
- No hay `robots.txt` ni `sitemap.xml` en `public/`. Para un diario, el sitemap es lo que hace que Google descubra las notas nuevas.
- `index.html` no tiene `meta description` para humanos (los bots sí la reciben por `prerender.js`).
- Sin `<link rel="canonical">` en el HTML prerenderizado (solo `og:url`, línea 97).
- Dominio hardcodeado `https://humorparanaense.com.ar` en `prerender.js:139` — si algún día hay preview deploys, el canonical apunta a producción (aceptable, pero conviene leerlo de env).
- Soft 404s (ver 4.7).

### Accesibilidad
- Botones con solo ícono sin `aria-label` (`Navbar.jsx:105-110, 138-150`, `NoticiaDetalle.jsx:443`, `Home.jsx:35`); `title` no reemplaza el nombre accesible.
- El menú mobile no expone `aria-expanded`.
- Contraste: `text-slate-400` sobre blanco en textos de 9-10px (varias tarjetas y el footer) está por debajo de AA.
- Falta `prefers-reduced-motion`: hay animaciones infinitas (`animate-ping`, `animate-breathing`, `gradientShift` de 20s).

### DX
- `npm run lint` **falla hoy**: 16 errores, 4 warnings. Principales: `setState` síncrono en effect (`Navbar.jsx:34`), variables sin usar, `no-case-declarations` (`NoticiaDetalle.jsx:276,285`), escapes innecesarios (`Admin.jsx:13-14`).
- No hay CI (nada corre lint/build en cada push).
- No hay `.env.example`; las 2 variables necesarias solo se descubren leyendo `supabaseClient.js`.
- `Frontend/README.md` sigue siendo el del template de Vite.
- `package.json` `"name": "client"`.
- Cero tests (ni unitarios ni e2e). El candidato natural es `api/prerender.js` (función pura, alto impacto en SEO).

---

## 6. Lo que está bien (no tocar)

- `UltimasNoticias.jsx` es el mejor módulo del proyecto: columnas explícitas, paginación por `range`, estados de "hay más". Es el patrón a replicar.
- RLS aparentemente activo: con anon key, `comments` y `article_likes` devuelven 0 filas.
- `.env` y `dist/` correctamente ignorados; `node_modules` fuera del repo.
- `escapeHtml` en `prerender.js` cubre los 4 caracteres que importan en atributos entre comillas dobles.
- `BannerPublicidad` centraliza el manejo de error de imágenes de anuncios (evita íconos rotos).
- `ProtectedRoute` sí escucha `onAuthStateChange`, así que un logout en otra pestaña se propaga.
- El manejo de estados de carga/error en `MasActualidad` (`vigente`, reintento) es más prolijo que el resto.

---

## 7. Plan sugerido

### PR 1 — Seguridad y bugs (medio día)
1. Botón de logout + `signOut()`.
2. `aprobado` fuera del insert del cliente + verificar policy de RLS.
3. DOMPurify en `NoticiaDetalle` (render y guardado).
4. Validar `realPath` en `prerender.js` (open redirect) + `encodeURIComponent` en la consulta por id.
5. Slug estable al editar (no regenerar si ya existe) + índice único en `articles.slug`.
6. `limit` en comentarios y guard en `btoa`.

### PR 2 — Performance (un día)
1. `select()` con columnas explícitas en los 6 lugares (medible: −60% de bytes).
2. `React.lazy` para `/admin-dashboard` (−200/300 KB del bundle inicial).
3. Búsqueda server-side con `ilike` o `tsvector`.
4. `<BotonSubir />` + hook de scroll con rAF y `passive`.
5. Cache de clima y de anuncios (context).
6. Headers de cache para `/assets/*` en `vercel.json`.

### PR 3 — Limpieza (medio día)
1. Borrar dependencias y archivos muertos (lista 3.1 y 3.2).
2. `App.css` reducido a las 2 animaciones; keyframes a `index.css`.
3. Arreglar los 16 errores de lint y agregar GitHub Action `lint + build`.
4. `.env.example`, README real, `lang="es"`, `robots.txt`, `sitemap.xml`.
5. Decidir qué hacer con `Backend/demo` y versionar el esquema de Supabase (`supabase db pull`).

---

## 8. Estado de ejecución

### PR 1 — aplicado (2026-10-30)

| Ítem | Archivo | Estado |
|---|---|---|
| Logout del admin + email de sesión | `Frontend/src/pages/Admin.jsx` | ✅ |
| Slug estable al editar + resolución de colisiones | `Frontend/src/pages/Admin.jsx` | ✅ |
| Sanitizado al guardar (bloques de texto) | `Frontend/src/pages/Admin.jsx` + `src/lib/sanitize.js` | ✅ |
| DOMPurify al renderizar HTML de la BD | `Frontend/src/pages/NoticiaDetalle.jsx` | ✅ |
| Moderación server-side de comentarios | `supabase/migrations/20261030120000_comments_moderation.sql` | ⚠️ requiere aplicar |
| Índice único de slug | `supabase/migrations/20261030120100_articles_slug_unico.sql` | ⚠️ requiere aplicar |
| `limit(100)` en comentarios, guard de `btoa`, `maybeSingle` | `Frontend/src/components/Interacciones.jsx` | ✅ |
| "Quitar like" habilitado (antes inalcanzable) | `Frontend/src/components/Interacciones.jsx` | ✅ |
| Open redirect + inyección de query en prerender | `Frontend/api/prerender.js` | ✅ |

Verificación: `npm run build` OK (865,67 kB / 250,30 kB gzip; +26 kB por DOMPurify, que PR 2 compensa con `React.lazy`).
`npx eslint .` → 15 errores / 4 warnings, todos preexistentes (el baseline era 16: se resolvió el `navigate` sin usar de `Admin.jsx`).

**Pendiente manual:** las dos migraciones no se pueden aplicar con la anon key. Correr `supabase db push` (o pegar ambos archivos en el SQL Editor) para que la moderación de comentarios y el slug único pasen a ser efectivos del lado del servidor.

### PR 2 — aplicado (2026-10-31)

| Ítem | Archivo | Estado |
|---|---|---|
| Columnas explícitas (sin `contenido`) en todas las consultas de tarjetas | `src/lib/consultas.js` + 7 archivos | ✅ |
| `React.lazy` para el panel y el login del admin | `src/App.jsx` | ✅ |
| Búsqueda en Postgres sin tildes, con etiquetas | `supabase/migrations/20261031120000_busqueda_articulos.sql` + `Busqueda.jsx` | ⚠️ requiere aplicar (hay fallback) |
| Botón "volver arriba" único + hook con rAF y `passive` | `src/components/BotonSubir.jsx`, `src/hooks/useScrollTop.js` | ✅ |
| Caché de anuncios compartida (1 request en vez de 4) | `src/lib/anuncios.js` | ✅ |
| Caché del clima (10 min) | `WidgetClima.jsx` | ✅ |
| Headers de cache y seguridad en Vercel | `Frontend/vercel.json` | ✅ |
| `fetchPriority` en camelCase | `NoticiaCard.jsx` | ✅ |
| `<main>` anidado en la home | `Home.jsx` | ✅ |

Números del build:

```
antes:  index.js  865,67 kB (250,30 kB gzip)  ·  index.css 77,66 kB
después: index.js  530,23 kB (158,01 kB gzip) ·  index.css 53,54 kB
         Admin.js  333,02 kB ( 91,75 kB gzip) — solo se descarga en /admin-dashboard
         Admin.css  24,36 kB (  3,70 kB gzip)
```

Verificado en el navegador: home con tarjetas, búsqueda por "heladera" (con fallback porque la RPC no está aplicada), detalle de nota con HTML sanitizado, botón de subir apareciendo al scrollear, y `/admin-dashboard` redirigiendo al login. Sin errores de consola.

`npx eslint .` → 14 errores / 4 warnings, todos preexistentes (baseline 16).

### PR 3 — aplicado (2026-11-01)

| Ítem | Archivo | Estado |
|---|---|---|
| `Interacciones`: consultas a nivel de módulo, efecto con `Promise.all(...).then` | `components/Interacciones.jsx` | ✅ |
| `Navbar`: scroll con rAF + `passive`, sin `setTimeout`, menú móvil se cierra al navegar | `components/Navbar.jsx` | ✅ |
| `Admin`: regex escapadas, `catch` sin binding, `busquedaGestionRef` | `pages/Admin.jsx` | ✅ |
| `NoticiaDetalle`: `seccion` sin uso, `catch` sin binding, `case` con llaves | `pages/NoticiaDetalle.jsx` | ✅ |
| `AdminPrincipales`: `cargarPanel` con `useCallback` | `components/AdminPrincipales.jsx` | ✅ |
| `NoticiaCard`: ref copiada antes del cleanup del observer | `components/NoticiaCard.jsx` | ✅ |
| ESLint: globals de Node para `api/**` | `eslint.config.js` | ✅ |
| `App.css` eliminado (solo tenía restos del template de Vite) | `src/App.css` | ✅ |
| `@keyframes` inline movidas a `index.css` (pulseColor, breathing, gradientShift, fadeIn*) | `index.css` + 4 componentes | ✅ |
| Dependencias muertas desinstaladas: `react-helmet-async`, `@dnd-kit/*`, `autoprefixer`, `postcss`, `@tailwindcss/postcss` | `package.json` | ✅ |
| Archivos muertos: `hero.png`, `react.svg`, `vite.svg`, `favicon.svg`, `icons.svg`, `client`, `tailwind.config.js` | — | ✅ |
| `index.html`: `lang="es"`, meta description, theme-color, favicon renombrado | `index.html`, `public/logo-hp.png` | ✅ |
| `robots.txt` | `public/robots.txt` | ✅ |
| `sitemap.xml` generado desde Supabase | `api/sitemap.js` + rewrite en `vercel.json` | ✅ |
| `.env.example` y README real | `Frontend/.env.example`, `Frontend/README.md` | ✅ |
| CI (lint + build) | `.github/workflows/ci.yml` | ✅ |

Números del build:

```
PR 2:    index.js  530,23 kB (158,01 kB gzip) · index.css 53,54 kB (10,06 kB gzip)
PR 3:    index.js  522,15 kB (155,33 kB gzip) · index.css 51,40 kB ( 9,49 kB gzip)
inicial: index.js  865,67 kB (250,30 kB gzip) · index.css 77,66 kB
```

Total acumulado: **−40% en el JS inicial** (gzip) y **−34% en el CSS**.

Verificado en el navegador tras PR 3: home con `pulseColor`, `fadeInUp`, `breathing` y
`gradientShift` resolviendo desde la hoja de estilos (ya no hay `<style>` inline),
`lang="es"` y meta description en el HTML, detalle de nota sin `<script>` inyectados,
`/admin-dashboard` redirigiendo al login, búsqueda por "heladera" usando la RPC
(la migración ya está aplicada). Sin errores de consola.

`api/sitemap.js` probado con datos reales: **37 URLs** (5 fijas + 32 notas), XML válido.

`npx eslint .` → **0 errores / 0 warnings** (baseline 16 errores / 4 warnings).

**`Backend/demo` eliminado (2026-11-01):** 52 archivos y ~95 KB menos. Queda `Backend/.agents/skills/`
(documentación de Supabase para agentes). `AGENTS.md` actualizado.

**Migraciones pendientes de aplicar a mano:** `comments_moderation` y `articles_slug_unico`.
No se pueden correr desde el repo (solo hay anon key, el CLI no está logueado y no hay `psql`).

---

## 9. Estado final (2026-12)

- Las migraciones de la sección anterior quedaron aplicadas en producción; la búsqueda
  (`buscar_articulos`) y la moderación de comentarios corren del lado del servidor.
- `Backend/` se eliminó por completo de este repo público: eran 38 archivos de
  documentación de Supabase para agentes más `skills-lock.json`, sin código de la app.
- Los emails del historial de colaboración se reemplazaron por un alias `noreply`.
- Pendiente conocido de severidad baja: `article_likes` permite leer `user_fingerprint`
  y borrar likes con la clave anónima. El fix correcto (RPCs + revocar `SELECT` y
  `DELETE`) queda documentado y fuera de este repo.

---

## 10. Endurecimiento de RLS (2026-12-19)

Revisión de `pg_policies` sobre `public`. Había permisos de escritura abiertos a `anon`
y lectura de comentarios sin moderar:

| Tabla | Policy anterior | Riesgo | Reemplazo |
|---|---|---|---|
| `ads` | `Permitir gestion publica de anuncios` (ALL, public, true) | Cualquiera podía insertar, editar o borrar anuncios | `Gestion de anuncios solo admin` |
| `ad_config` | `Escritura total ad_config` (ALL, public, true) | Cualquiera podía cambiar la configuración de rotación | `Gestion de ad_config solo admin` |
| `articles` | `adminpublicar` (ALL, authenticated, `auth.role() = 'authenticated'`) | Cualquier usuario registrado podía publicar o editar notas | `Gestion de articulos solo admin` |
| `comments` | `Permitir lectura publica de comentarios` (SELECT, public, true) | Exponía comentarios no aprobados | `Lectura de comentarios aprobados` (`aprobado = true`) + `Admin lee todos los comentarios` |

Las policies de escritura ahora exigen el claim `app_metadata.role = 'admin'` en el JWT
(mismo mecanismo que `comentarios_delete_admin`). La cuenta del admin recibió el claim
en `raw_app_meta_data`; el JWT lo incluye tras cerrar y volver a iniciar sesión.
Migración: `supabase/migrations/20261219120000_rls_escritura_admin.sql`.

Verificado con la anon key: las lecturas públicas siguen funcionando (`ads` devuelve
solo los 28 activos, 0 inactivos; `comments` 1 aprobado y 0 no aprobados) y
`POST` a `articles`, `ads` y `ad_config` devuelve 401 (`42501`, row-level security).

Pendiente conocido (severidad baja): `article_likes` conserva `SELECT` público (expone
`user_fingerprint`) y `DELETE` para `anon` (cualquiera puede quitar likes). El fix
requiere RPCs + revocar `SELECT`/`DELETE` + cambio en `Interacciones.jsx` + deploy.
Quedan además policies `INSERT` duplicadas en `article_likes` y `comments` (redundantes,
sin impacto).

---

## Anexo — Evidencias

```
$ npm run build
dist/assets/index-Bfl1n8mW.js   839.02 kB │ gzip: 236.99 kB
dist/assets/index-CzJOHWDh.css   77.58 kB │ gzip:  13.36 kB
✓ built in 1.11s

$ npm run lint
✖ 20 problems (16 errors, 4 warnings)

Supabase (anon key, solo lectura):
articles: 32 filas · 14 columnas · columna más pesada: contenido
select=* 11 filas = 11.331 B   |  select=columnas = 3.566 B
select=* 30 filas = 20.063 B   |  select=columnas = 8.797 B
comments visibles para anon = 0 · ads = 28 · ad_config = 5

Repo: 108 archivos versionados · 1,6 MB sin .git ni node_modules
Backend = 56 archivos (38 son skills de Supabase) · 95 KB
```
