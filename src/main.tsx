import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import { AppRoutes, Providers } from './App';
import { VERSION } from './config';

// Cache files after first use, so repeat visits are fast and work offline.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js?v=${VERSION}`).catch(() => {}));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Providers>
        <AppRoutes />
      </Providers>
    </HashRouter>
  </StrictMode>,
);
