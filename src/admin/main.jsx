// Staff panel: a separate app from the website, served at /admin (see admin.html).
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import './admin.css';
import AdminApp from './AdminApp.jsx';
import { StaffProvider } from './auth.jsx';
import { ToastProvider } from './ui.jsx';

// Same marker as the website: the page's script has started (used by monitoring and tests).
document.documentElement.dataset.render = 'client';

ReactDOM.createRoot(document.getElementById('admin-root')).render(
  <React.StrictMode>
    <BrowserRouter basename="/admin" future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <StaffProvider>
        <ToastProvider>
          <AdminApp />
        </ToastProvider>
      </StaffProvider>
    </BrowserRouter>
  </React.StrictMode>
);
