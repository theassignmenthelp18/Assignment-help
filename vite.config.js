import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { injectPage, PRIVATE_PAGES } from './server/page-html.js';

/*
 * npm run dev: the full site on one address. The backend (server/app.js: API + database)
 * runs inside the dev server, and every page is rendered on the server like in production.
 * Edits to pages and to server code both reload automatically.
 *
 * Production: npm run build && npm start (server/index.js).
 */
function fullStackDev() {
  return {
    name: 'iah-full-stack-dev',
    apply: 'serve',
    configureServer(server) {
      let loaded = null;
      let app = null;
      // Re-created whenever Vite reloads the backend modules after an edit.
      const getApp = async () => {
        const mod = await server.ssrLoadModule('/server/app.js');
        if (mod !== loaded) {
          loaded = mod;
          app = await mod.createApp();
        }
        return app;
      };
      let queue = Promise.resolve(); // one page render at a time

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        const isApi = url.pathname === '/api' || url.pathname.startsWith('/api/');
        const accept = String(req.headers.accept || '*/*');
        const isPage =
          !isApi &&
          (req.method === 'GET' || req.method === 'HEAD') &&
          // Browsers ask for text/html; scripts (fetch) send */* and get the page too, as in production.
          (accept.includes('text/html') || accept.includes('*/*')) &&
          !/^\/(@|__|src\/|node_modules\/)/.test(url.pathname) &&
          !path.extname(url.pathname);
        if (!isApi && !isPage) return next();
        // Staff panel: its own app (admin.html), rendered in the browser.
        if (isPage && (url.pathname === '/admin' || url.pathname.startsWith('/admin/'))) {
          try {
            const html = await server.transformIndexHtml(req.url, fs.readFileSync(path.resolve('admin.html'), 'utf8'));
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('X-Robots-Tag', 'noindex, nofollow');
            res.end(html);
          } catch (error) {
            next(error);
          }
          return undefined;
        }
        try {
          const backend = await getApp();
          if (isApi) {
            await backend.api.handle(req, res, url.pathname.slice(4) || '/', Object.fromEntries(url.searchParams));
            return undefined;
          }
          queue = queue.then(async () => {
            try {
              const template = await server.transformIndexHtml(req.url, fs.readFileSync(path.resolve('index.html'), 'utf8'));
              const { render } = await server.ssrLoadModule('/src/entry-server.jsx');
              const page = await render(url.pathname, { api: backend.api.call });
              page.errors.forEach((error) => server.config.logger.error(`[render ${url.pathname}] ${error?.stack || error}`));
              res.statusCode = page.status;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end(injectPage(template, { ...page, ssrPath: url.pathname, dev: true, noindex: PRIVATE_PAGES.test(url.pathname) }));
            } catch (error) {
              server.ssrFixStacktrace(error);
              next(error);
            }
          });
          return undefined;
        } catch (error) {
          server.ssrFixStacktrace(error);
          return next(error);
        }
      });
    },
  };
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), fullStackDev()],
  // Pages are served by the plugin above (dev) and server/site.js (production).
  appType: 'custom',
  server: {
    // The database and uploads change constantly; they are not source code.
    watch: { ignored: ['**/server-data/**'] },
  },
  build: {
    // The server bundle only renders HTML; images and videos come from the browser build.
    copyPublicDir: !isSsrBuild,
    // Browser build: the website and the staff panel (a separate app at /admin).
    ...(isSsrBuild
      ? {}
      : {
          rollupOptions: {
            input: { main: path.resolve('index.html'), admin: path.resolve('admin.html') },
            // Libraries both apps use (React, the router, icons, fonts) are downloaded once and cached.
            output: { manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined) },
          },
        }),
  },
}));
