/*
 * Server entry: renders one URL of the site to HTML.
 * Used by the production server (server/site.js) and the dev server (vite.config.js):
 * every page is a real, separate HTML page with its content already in it.
 */
import { Writable } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import { Router, createPath, parsePath } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import { setServerApi, resetServerData, startServerPass, takeServerLoads, serverDataSize, serverPageResult } from './lib/ssr.js';

const MAX_PASSES = 5;
const RENDER_TIMEOUT_MS = 15000;

// A router fixed to one URL (the server never navigates).
function ServerRouter({ url, children }) {
  const { pathname = '/', search = '', hash = '' } = parsePath(url);
  const toPath = (to) => (typeof to === 'string' ? parsePath(to) : to);
  const navigator = {
    createHref: (to) => (typeof to === 'string' ? to : createPath(to)),
    encodeLocation: (to) => {
      const p = toPath(to);
      return { pathname: p.pathname || '', search: p.search || '', hash: p.hash || '' };
    },
    push() {
      throw new Error('Pages cannot navigate while rendering on the server.');
    },
    replace() {
      throw new Error('Pages cannot navigate while rendering on the server.');
    },
    go() {},
    back() {},
    forward() {},
  };
  return (
    <Router
      location={{ pathname, search, hash, state: null, key: 'server' }}
      navigator={navigator}
      static
      future={{ v7_relativeSplatPath: true }}
    >
      {children}
    </Router>
  );
}

function renderOnce(url, errors) {
  return new Promise((resolve, reject) => {
    let html = '';
    const sink = new Writable({
      write(chunk, _encoding, done) {
        html += chunk.toString();
        done();
      },
    });
    sink.on('finish', () => resolve(html));
    const stream = renderToPipeableStream(
      <ServerRouter url={url}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ServerRouter>,
      {
        // Wait for every lazily loaded page part before sending the HTML.
        onAllReady() {
          stream.pipe(sink);
        },
        onShellError: reject,
        onError(error) {
          errors.push(error);
        },
      }
    );
    setTimeout(() => stream.abort(), RENDER_TIMEOUT_MS);
  });
}

/**
 * Renders `url` (calling the site API in-process through `api(method, path, query)`) and returns { html, head: { title, description }, data, status, errors }.
 * Pages that load API data are rendered again once their data is in (up to MAX_PASSES).
 */
export async function render(url, { api } = {}) {
  setServerApi(api || null);
  resetServerData();
  const errors = [];
  let html = '';
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    startServerPass();
    html = await renderOnce(url, errors);
    const loads = takeServerLoads();
    if (!loads.length) break;
    const before = serverDataSize();
    await Promise.all(loads);
    if (serverDataSize() === before) break; // nothing new to show
  }
  const { data, head } = serverPageResult();
  return { html, head, data, status: html.includes('data-not-found') ? 404 : 200, errors };
}
