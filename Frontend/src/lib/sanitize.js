import DOMPurify from 'dompurify';

// Etiquetas que puede emitir el editor (Quill) y el contenido histórico.
const ETIQUETAS_PERMITIDAS = [
  'p', 'br', 'span', 'div',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'mark',
  'ul', 'ol', 'li',
  'blockquote', 'pre', 'code',
  'a', 'img', 'figure', 'figcaption',
  'iframe', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
];

const ATRIBUTOS_PERMITIDOS = [
  'href', 'src', 'alt', 'title', 'class', 'style',
  'width', 'height', 'loading', 'decoding',
  'target', 'rel',
  'allow', 'allowfullscreen', 'frameborder',
  'colspan', 'rowspan',
];

// Solo embebidos de estas plataformas (evita iframes arbitrarios).
const HOSTS_IFRAME = [
  'youtube.com', 'youtube-nocookie.com',
  'instagram.com', 'cdninstagram.com',
  'twitter.com', 'x.com', 'platform.twitter.com',
  'facebook.com', 'fb.watch',
  'tiktok.com', 'vimeo.com', 'player.vimeo.com',
];

const hostPermitido = (src) => {
  if (!src) return false;
  try {
    const { hostname } = new URL(src, 'https://invalid.local');
    const limpio = hostname.replace(/^www\./, '').toLowerCase();
    return HOSTS_IFRAME.some(h => limpio === h || limpio.endsWith(`.${h}`));
  } catch {
    return false;
  }
};

// Los hooks se registran una sola vez por carga del módulo.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    const href = node.getAttribute('href') || '';
    // Bloquea javascript:, data: y similares.
    if (!/^(https?:|mailto:|\/|#)/i.test(href.trim())) {
      node.removeAttribute('href');
    }
    if (node.getAttribute('target') === '_blank') {
      node.setAttribute('rel', 'noopener noreferrer');
    }
  }

  if (node.tagName === 'IMG') {
    const src = node.getAttribute('src') || '';
    if (!/^(https?:\/\/|\/|data:image\/)/i.test(src.trim())) {
      node.remove();
      return;
    }
    node.setAttribute('loading', 'lazy');
    node.setAttribute('decoding', 'async');
  }

  if (node.tagName === 'IFRAME') {
    if (!hostPermitido(node.getAttribute('src'))) {
      node.remove();
      return;
    }
    node.setAttribute('loading', 'lazy');
    node.setAttribute('allowfullscreen', '');
  }
});

/**
 * Limpia HTML proveniente de la base de datos (o del editor) antes de inyectarlo.
 * Devuelve siempre un string seguro.
 */
export const sanitizarHTML = (html) => {
  if (!html) return '';
  return DOMPurify.sanitize(String(html), {
    ALLOWED_TAGS: ETIQUETAS_PERMITIDAS,
    ALLOWED_ATTR: ATRIBUTOS_PERMITIDOS,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'form', 'input', 'button', 'object', 'embed', 'link', 'meta'],
    KEEP_CONTENT: true,
  });
};

export default sanitizarHTML;
