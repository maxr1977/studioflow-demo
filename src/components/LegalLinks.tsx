import { NavLink, useLocation } from 'react-router-dom';
import { routes } from '../app/routes';
import styles from './LegalLinks.module.css';

export function LegalLinks() {
  const location = useLocation();
  const state: unknown = location.state;
  const returnTo = location.pathname.startsWith('/app')
    ? location.pathname + location.search
    : state &&
        typeof state === 'object' &&
        'returnTo' in state &&
        typeof state.returnTo === 'string'
      ? state.returnTo
      : routes.dashboard;
  return (
    <nav className={styles.links} aria-label="Rechtliche Informationen">
      <NavLink to={routes.impressum} state={{ returnTo }}>
        Impressum
      </NavLink>
      <NavLink to={routes.privacy} state={{ returnTo }}>
        Datenschutz
      </NavLink>
    </nav>
  );
}
