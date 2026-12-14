// Production website: static files from dist/, every page rendered on the server, sitemap and robots.txt.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { config, ROOT, absoluteUrl } from './config.js';
import { injectPage, PRIVATE_PAGES } from './page-html.js';
import { pageCsp } from './security.js';
import { SAMPLES, ANSWERS, BLOGS } from './content.js';
import { activeWriters } from './writers.js';
import { STATIC_ROUTES, SERVICE_PAGES, US_PAGES, EXTRA_POLICIES, servicePath } from '../src/data/routes.js';

const DIST = path.join(ROOT, 'dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};
const COMPRESSIBLE = /^(text\/|application\/(json|xml)|image\/svg)/;

function encodingFor(req) {
  const accept = String(req.headers['accept-encoding'] || '');
  if (/\bbr\b/.test(accept)) return 'br';
  if (/\bgzip\b/.test(accept)) return 'gzip';
  return null;
}
const compress = (buffer, encoding) =>
  encoding === 'br'
    ? zlib.brotliCompressSync(buffer, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
    : zlib.gzipSync(buffer, { level: 6 });

function sendBody(req, res, buffer, type, { encodingCache, cacheKey } = {}) {
  res.setHeader('Content-Type', type);
  res.setHeader('Vary', 'Accept-Encoding');
  let body = buffer;
  const encoding = COMPRESSIBLE.test(type) && buffer.length > 1024 ? encodingFor(req) : null;
  if (encoding) {
    const key = `${cacheKey}:${encoding}`;
    body = encodingCache?.get(key) || compress(buffer, encoding);
    if (encodingCache && cacheKey) encodingCache.set(key, body);
    res.setHeader('Content-Encoding', encoding);
  }
  res.setHeader('Content-Length', body.length);
  res.end(req.method === 'HEAD' ? undefined : body);
}

export async function createSite({ api }) {
  const templatePath = path.join(DIST, 'index.html');
  const serverEntry = path.join(ROOT, 'dist-ssr', 'entry-server.js');
  if (!fs.existsSync(templatePath) || !fs.existsSync(serverEntry)) {
    throw new Error('The site has not been built yet. Run "npm run build" first.');
  }
  const template = fs.readFileSync(templatePath, 'utf8');
  const { render } = await import(pathToFileURL(serverEntry).href);

  // The staff panel is a separate app (admin.html): one shell page for /admin and everything under it.
  const adminPath = path.join(DIST, 'admin.html');
  if (!fs.existsSync(adminPath)) throw new Error('The staff panel has not been built yet. Run "npm run build" first.');
  const adminHtml = fs.readFileSync(adminPath);
  const adminCsp = pageCsp(adminHtml.toString('utf8'));
  const adminEncoded = new Map();

  function serveAdmin(req, res) {
    res.setHeader('Content-Security-Policy', adminCsp);
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    // Always check for a newer copy, so a deploy reaches staff on their next page load.
    res.setHeader('Cache-Control', 'no-cache');
    sendBody(req, res, adminHtml, TYPES['.html'], { encodingCache: adminEncoded, cacheKey: 'admin' });
  }

  /* ---------------- static files ---------------- */
  const assetCache = new Map(); // compressed copies of build files (they never change while running)

  function serveStatic(req, res, pathname) {
    let rel;
    try {
      rel = decodeURIComponent(pathname);
    } catch {
      return false;
    }
    if (rel === '/' || rel === '/index.html' || rel === '/admin.html' || rel.includes('\0')) return false;
    const file = path.join(DIST, rel);
    if (!file.startsWith(DIST + path.sep) || !fs.existsSync(file)) return false;
    const stat = fs.statSync(file);
    if (!stat.isFile()) return false;

    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const immutable = rel.startsWith('/assets/');
    res.setHeader('Cache-Control', immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=86400');
    const etag = `W/"${stat.size.toString(16)}-${stat.mtimeMs.toString(16)}"`;
    res.setHeader('ETag', etag);
    if (req.headers['if-none-match'] === etag) {
      res.statusCode = 304;
      res.end();
      return true;
    }

    // Videos are streamed in parts (seeking, faster start).
    if (type.startsWith('video/')) {
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Type', type);
      const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
      if (range) {
        const start = range[1] ? Number(range[1]) : Math.max(0, stat.size - Number(range[2]));
        const end = range[1] && range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1;
        if (start > end || start >= stat.size) {
          res.statusCode = 416;
          res.setHeader('Content-Range', `bytes */${stat.size}`);
          res.end();
          return true;
        }
        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
        res.setHeader('Content-Length', end - start + 1);
        if (req.method === 'HEAD') res.end();
        else fs.createReadStream(file, { start, end }).pipe(res);
        return true;
      }
      res.setHeader('Content-Length', stat.size);
      if (req.method === 'HEAD') res.end();
      else fs.createReadStream(file).pipe(res);
      return true;
    }

    sendBody(req, res, fs.readFileSync(file), type, { encodingCache: assetCache, cacheKey: `${file}:${stat.mtimeMs}` });
    return true;
  }

  /* ---------------- pages ---------------- */
  // Pages contain no visitor data (accounts load in the browser), so a short shared cache is safe.
  const PAGE_TTL = 60_000;
  const pageCache = new Map();
  let queue = Promise.resolve(); // one render at a time: the renderer keeps per-page state

  async function renderPage(pathname) {
    const hit = pageCache.get(pathname);
    if (hit && Date.now() - hit.at < PAGE_TTL) return hit;
    const job = queue.then(async () => {
      const page = await render(pathname, { api: api.call });
      page.errors.forEach((error) => console.error('[render]', pathname, error?.stack || error));
      const html = injectPage(template, {
        ...page,
        ssrPath: pathname,
        canonical: config.publicUrl ? config.publicUrl + pathname : undefined,
        noindex: page.status !== 200 || PRIVATE_PAGES.test(pathname),
      });
      const entry = { html: Buffer.from(html), csp: pageCsp(html), status: page.status, at: Date.now(), encoded: new Map() };
      if (pageCache.size > 400) pageCache.delete(pageCache.keys().next().value);
      pageCache.set(pathname, entry);
      return entry;
    });
    queue = job.catch(() => {});
    return job;
  }

  async function servePage(req, res, pathname) {
    const page = await renderPage(pathname);
    res.statusCode = page.status;
    res.setHeader('Content-Security-Policy', page.csp);
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    sendBody(req, res, page.html, TYPES['.html'], { encodingCache: page.encoded, cacheKey: 'page' });
  }

  /* ---------------- sitemap and robots ---------------- */
  async function publicPaths() {
    const skip = (p) => PRIVATE_PAGES.test(p);
    const paths = new Set(['/']);
    STATIC_ROUTES.forEach((r) => !skip(r.path) && paths.add(r.path));
    SERVICE_PAGES.forEach((p) => paths.add(servicePath(p)));
    US_PAGES.forEach((p) => paths.add(servicePath(p, 'us')));
    EXTRA_POLICIES.forEach((p) => paths.add(p.path));
    (await activeWriters()).forEach((w) => paths.add(`/writers/${w.slug}`));
    SAMPLES.forEach((s) => paths.add(`/free-samples/${s.slug}`));
    ANSWERS.forEach((a) => paths.add(`/answers/${a.slug}`));
    BLOGS.forEach((b) => paths.add(`/blog/${b.slug}`));
    return [...paths];
  }

  async function serveSitemap(req, res) {
    const urls = (await publicPaths())
      .map((p) => `  <url><loc>${absoluteUrl(p, req).replace(/&/g, '&amp;')}</loc></url>`)
      .join('\n');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    sendBody(req, res, Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`), TYPES['.xml']);
  }

  function serveRobots(req, res) {
    const body = [
      'User-agent: *',
      'Disallow: /api/',
      ...['/dashboard', '/admin', '/order', '/login', '/register', '/forgot-password', '/reset-password', '/search', '/referencing-result', '/thesis-statement-result'].map((p) => `Disallow: ${p}`),
      '',
      `Sitemap: ${absoluteUrl('/sitemap.xml', req)}`,
      '',
    ].join('\n');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    sendBody(req, res, Buffer.from(body), TYPES['.txt']);
  }

  /** Handles GET/HEAD requests that are not for the API. */
  async function handle(req, res, pathname) {
    if (pathname === '/sitemap.xml') return serveSitemap(req, res);
    if (pathname === '/robots.txt') return serveRobots(req, res);
    if (serveStatic(req, res, pathname)) return undefined;
    // One address per page: /writers/ and /index.html redirect to /writers and /
    if (pathname.length > 1 && pathname.endsWith('/')) {
      res.statusCode = 301;
      res.setHeader('Location', pathname.replace(/\/+$/, '') || '/');
      return res.end();
    }
    if (pathname === '/index.html' || pathname === '/admin.html') {
      res.statusCode = 301;
      res.setHeader('Location', pathname === '/admin.html' ? '/admin' : '/');
      return res.end();
    }
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return serveAdmin(req, res);
    return servePage(req, res, pathname);
  }

  return { handle, clearCache: () => pageCache.clear() };
}
