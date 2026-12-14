import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
import { readPageSnapshot } from './lib/ssr.js';

// Self-hosted fonts (bundled with the site, no Google Fonts request).
// Poppins: the original site's font, in the same four weights it uses.
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
// Inter: free stand-in for Apple's SF Pro on Windows/Android
// (iPhone, iPad and Mac use their built-in SF Pro instead; see --font-apple).
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
// Oswald: the condensed logo wordmark.
import '@fontsource/oswald/latin-700.css';

import './index.css';
import './styles/pages.css';
import './styles/services.css';

// Dev server only: the early stylesheet links are no longer needed now the imports above are applied.
document.querySelectorAll('link[data-dev-css]').forEach((link) => link.remove());

const app = (
  <React.StrictMode>
    {/* Opt in to React Router v7 behaviour now (also silences its upgrade warnings) */}
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

/*
 * Every page arrives as finished HTML from the server. React "hydrates" it: it attaches
 * to the existing HTML (no redraw) and makes it interactive.
 */
const container = document.getElementById('root');
const page = readPageSnapshot();
const clean = (p) => p.replace(/\/+$/, '') || '/';
const rendered = page && container.firstElementChild && (page.path === '*' || clean(page.path) === clean(window.location.pathname));

if (rendered) ReactDOM.hydrateRoot(container, app);
else ReactDOM.createRoot(container).render(app);
document.documentElement.dataset.render = rendered ? 'server' : 'browser'; // for debugging and tests
