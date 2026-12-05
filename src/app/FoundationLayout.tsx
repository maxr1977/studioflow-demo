import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { foundationDe as copy } from '../content/foundation-de';
import styles from './FoundationLayout.module.css';
import { routes } from './routes';
import { LegalLinks } from '../components/LegalLinks';
import { PrivacyObjectionLink } from '../components/PrivacyObjectionLink';

const links = [
  { to: routes.home, label: copy.home },
  { to: routes.login, label: copy.login },
  { to: routes.dashboard, label: copy.workspace },
];

// Temporary scaffold layout; the existing studio Shell is integrated in Phase 3.
export function FoundationLayout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className={styles.layout}>
      <a
        className={styles.skip}
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        {copy.skip}
      </a>
      <header className={styles.header}>
        <Link className={styles.brand} to={routes.home}>
          <span className={styles.mark} aria-hidden="true">
            SF
          </span>
          {copy.brand}
        </Link>
        <span className={styles.phase}>{copy.phase}</span>
        <nav aria-label={copy.navigation} className={styles.navigation}>
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === routes.home}
              className={({ isActive }) =>
                isActive ? styles.active : undefined
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main ref={main} tabIndex={-1} id="main-content" className={styles.main}>
        <PrivacyObjectionLink />
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <strong>{copy.disclosure}</strong>
        <p>{copy.privacy}</p>
        <LegalLinks />
      </footer>
    </div>
  );
}
