// Production Express.js server: `npm run build`, then `npm start`.
// Serves the website (SSR pages) and the API under /api, backed by MongoDB (Mongoose).
import './production-env.js';
import express from 'express';
import { config, checkConfig } from './config.js';
import { createApp } from './app.js';
import { createSite } from './site.js';
import { closeMongo } from './models.js';
import { baseHeaders, clientIp, assertIpNotBanned, checkRequestSafety } from './security.js';
import { ApiError } from './http.js';

const { errors, warnings } = checkConfig();
warnings.forEach((w) => console.warn(`[config] ${w}`));
if (errors.length) {
  errors.forEach((e) => console.error(`[config] ${e}`));
  console.error('[config] Fix the settings above (see .env.example) and start again.');
  process.exit(1);
}

const backend = await createApp();
const site = await createSite({ api: backend.api });
backend.api.onPublicChange(() => site.clearCache());

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

// Request logging + base security headers
app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => {
    if (config.isProd || res.statusCode >= 400) {
      console.log(`${new Date().toISOString()} ${req.method} ${req.url.split('?')[0]} ${res.statusCode} ${Date.now() - started}ms`);
    }
  });
  baseHeaders(req, res);
  next();
});

// API routes (/api/*)
app.use('/api', async (req, res, next) => {
  try {
    const pathname = req.path || '/';
    const query = Object.fromEntries(new URL(req.originalUrl, 'http://localhost').searchParams);
    await backend.api.handle(req, res, pathname, query);
  } catch (error) {
    next(error);
  }
});

// Page / SSR / static asset routes
app.use(async (req, res, next) => {
  try {
    const url = new URL(req.originalUrl, 'http://localhost');
    const ip = clientIp(req);
    assertIpNotBanned(ip);
    checkRequestSafety(req, url.pathname, Object.fromEntries(url.searchParams), ip);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(405).setHeader('Allow', 'GET, HEAD').end();
      return;
    }
    await site.handle(req, res, url.pathname);
  } catch (error) {
    next(error);
  }
});

// Express error handler
app.use((error, req, res, _next) => {
  if (error instanceof ApiError) {
    if (!res.headersSent) {
      res.status(error.status || 403).type('text/plain; charset=utf-8').send(error.message);
    }
    return;
  }
  console.error('[server]', req.method, req.url, error);
  if (!res.headersSent) {
    res.status(500).type('text/plain; charset=utf-8').send('Something went wrong. Please try again.');
  } else {
    res.destroy();
  }
});

const server = app.listen(config.port, config.host, () => {
  console.log(`${config.siteName} (Express + MongoDB) running on http://localhost:${config.port}${config.isProd ? '' : ' (NODE_ENV is not "production")'}`);
  // Non-blocking warm-up so first visitors get instant cached data and precompressed homepage HTML.
  void Promise.allSettled([
    backend.api.call('GET', '/writers', { featured: '1' }),
    backend.api.call('GET', '/offers'),
    backend.api.call('GET', '/reviews/summary'),
    site.warm(['/']),
  ]);
});

server.headersTimeout = 30_000;
server.requestTimeout = 120_000; // large uploads on slow connections

const shutdown = (signal) => {
  console.log(`${signal} received: closing.`);
  server.close(async () => {
    await backend.flushRedisWrites();
    await closeMongo();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 10_000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
