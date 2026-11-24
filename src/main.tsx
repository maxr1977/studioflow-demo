import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './app/App';
import { staticEntryTarget } from './app/static-entry';
import './styles/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('Application root is missing.');

// Both dev /src/main.tsx and production /assets/index-*.js live one level
// beneath the site base. This also works beneath a static-hosting subpath.
const siteBase = new URL(/* @vite-ignore */ '../', import.meta.url).pathname;
const directEntry = staticEntryTarget(
  location.pathname,
  location.hash,
  siteBase,
);
if (directEntry) window.history.replaceState(null, '', directEntry);

createRoot(root).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
