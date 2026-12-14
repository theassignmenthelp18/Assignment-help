// Puts a server-rendered page into the HTML template (index.html). Used by the production
// server (server/site.js) and the dev server (vite.config.js).

const DEFAULT_TITLE = 'Assignment Help UK: #1 Subject Experts & Free Quote [Up to 51% OFF]';
const DEFAULT_DESCRIPTION =
  'Get expert assignment help in the UK from Ph.D. qualified writers: essays, dissertations, coursework and more, plagiarism-free and on time.';

// Dev only: load the stylesheets before the JS so server-rendered pages never flash unstyled.
// main.jsx removes these once its own CSS imports are applied (keeps hot reload working).
const DEV_STYLES = [
  '/node_modules/@fontsource/poppins/latin-400.css',
  '/node_modules/@fontsource/poppins/latin-500.css',
  '/node_modules/@fontsource/poppins/latin-600.css',
  '/node_modules/@fontsource/poppins/latin-700.css',
  '/node_modules/@fontsource/inter/latin-400.css',
  '/node_modules/@fontsource/inter/latin-500.css',
  '/node_modules/@fontsource/inter/latin-600.css',
  '/node_modules/@fontsource/inter/latin-700.css',
  '/node_modules/@fontsource/oswald/latin-700.css',
  '/src/index.css',
  '/src/styles/pages.css',
  '/src/styles/services.css',
];

const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// JSON that is safe inside a <script> element ("<" can never close it).
const BACKSLASH = String.fromCharCode(92);
const LINE_SEP = String.fromCharCode(0x2028);
const PARA_SEP = String.fromCharCode(0x2029);
const serialize = (value) =>
  JSON.stringify(value)
    .split('<')
    .join(`${BACKSLASH}u003c`)
    .split(LINE_SEP)
    .join(`${BACKSLASH}u2028`)
    .split(PARA_SEP)
    .join(`${BACKSLASH}u2029`);

/**
 * @param {string} template index.html (from Vite)
 * @param {{ html: string, head?: { title?: string, description?: string }, data?: object,
 *           ssrPath: string, canonical?: string, dev?: boolean, noindex?: boolean }} page
 */
export function injectPage(template, { html, head = {}, data = {}, ssrPath, canonical, dev = false, noindex = false }) {
  const title = escapeHtml(head.title || DEFAULT_TITLE);
  const description = escapeHtml(head.description || DEFAULT_DESCRIPTION);
  const tags = [];
  if (canonical) {
    tags.push(`<link rel="canonical" href="${escapeHtml(canonical)}" />`);
    tags.push(`<meta property="og:url" content="${escapeHtml(canonical)}" />`);
  }
  tags.push(`<meta property="og:type" content="website" />`, `<meta property="og:title" content="${title}" />`, `<meta property="og:description" content="${description}" />`);
  if (noindex) tags.push('<meta name="robots" content="noindex" />');
  // The homepage hero photo is the largest thing above the fold: start downloading it at once.
  if (ssrPath === '/') tags.push('<link rel="preload" as="image" href="/images/hero-happy-student.webp" type="image/webp" fetchpriority="high" />');
  if (dev) DEV_STYLES.forEach((href) => tags.push(`<link rel="stylesheet" href="${href}" data-dev-css />`));
  // Function replacements: page text may contain "$&"-style sequences.
  return template
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, () => `<meta name="description" content="${description}" />`)
    .replace('<!--app-head-->', () => tags.join('\n    '))
    .replace('<!--app-html-->', () => html)
    .replace('<!--app-data-->', () => `<script type="application/json" id="iah-ssr">${serialize({ path: ssrPath, data })}</script>`);
}

/** Pages that should not appear in search engines. */
export const PRIVATE_PAGES = /^\/(dashboard|admin|order|login|register|forgot-password|reset-password|search|referencing-result|thesis-statement-result)(\/|$)/;
