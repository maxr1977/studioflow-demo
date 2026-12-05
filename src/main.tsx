import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './app/App';
import { staticEntryTarget } from './app/static-entry';
import './styles/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('Application root is missing.');

const directEntry = staticEntryTarget(
  location.pathname,
  location.hash,
  import.meta.env.BASE_URL,
);
if (directEntry) window.history.replaceState(null, '', directEntry);

createRoot(root).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
