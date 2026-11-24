import { routes } from './routes';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { de } from '../content/de';
import { demoDe } from '../content/demo-de';
import { sessionDe } from '../content/session-de';
import { SessionActions } from '../components/SessionActions';
import { LegalLinks } from '../components/LegalLinks';
import { trapDialogFocus } from '../components/dialog-focus';
import { formatDate } from '../domain/format';
import { Icon, type IconName } from '../components/Icon';
import { EmptyState } from '../components/ui';
import ui from '../components/ui.module.css';
import { useStudio } from './studio-context';
import styles from './App.module.css';
const links: { to: string; label: string; icon: IconName }[] = [
  { to: routes.dashboard, label: de.nav.dashboard, icon: 'dashboard' },
  { to: routes.orders, label: de.nav.orders, icon: 'orders' },
  { to: routes.customers, label: de.nav.customers, icon: 'customers' },
];
function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link to={routes.dashboard} className={styles.brand} onClick={onNavigate}>
      <span className={styles.brandMark} aria-hidden="true">
        SF
      </span>
      <span>
        {de.brand}
        <small>{de.brandSubtitle}</small>
      </span>
    </Link>
  );
}
function Navigation({ close }: { close?: () => void }) {
  return (
    <>
      <p className={styles.navLabel}>{de.workspace}</p>
      <nav aria-label={de.navigation} className={styles.navigation}>
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === routes.dashboard}
            onClick={close}
            className={({ isActive }) =>
              [styles.navLink, isActive ? styles.active : ''].join(' ')
            }
          >
            <Icon name={item.icon} />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
function WorkspaceNote() {
  return (
    <div className={styles.workspaceNote}>
      <span className={styles.workspaceDot} />
      <strong>{de.demoWorkspace}</strong>
      <p>{sessionDe.sidebar}</p>
    </div>
  );
}
export function Shell() {
  const location = useLocation();
  const {
    snapshot,
    state,
    retry,
    notice,
    dismissNotice,
    persistent,
    errorMessage,
  } = useStudio();
  const [menuOpen, setMenuOpen] = useState(false),
    [offline, setOffline] = useState(!navigator.onLine);
  const dialog = useRef<HTMLDialogElement>(null),
    main = useRef<HTMLElement>(null);
  function closeMenu() {
    dialog.current?.close();
    setMenuOpen(false);
  }
  const title = location.pathname.startsWith(routes.orders)
    ? de.nav.orders
    : location.pathname.startsWith(routes.customers)
      ? de.nav.customers
      : de.nav.dashboard;
  useEffect(() => {
    document.title = title + ' · ' + de.brand;
    main.current?.focus({ preventScroll: true });
  }, [location.pathname, title]);
  useEffect(() => {
    const open = () => setOffline(false),
      close = () => setOffline(true);
    window.addEventListener('online', open);
    window.addEventListener('offline', close);
    return () => {
      window.removeEventListener('online', open);
      window.removeEventListener('offline', close);
    };
  }, []);
  useEffect(() => {
    const element = dialog.current;
    if (menuOpen && !element?.open) element?.showModal();
    else if (!menuOpen && element?.open) element.close();
  }, [menuOpen]);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1100px)');
    const changed = () => {
      if (media.matches) setMenuOpen(false);
    };
    media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, []);
  return (
    <div className={styles.shell}>
      <a
        className={styles.skip}
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        {de.skip}
      </a>
      <aside className={styles.sidebar}>
        <Brand />
        <Navigation />
        <WorkspaceNote />
      </aside>
      <dialog
        onKeyDown={trapDialogFocus}
        ref={dialog}
        id="mobile-navigation"
        className={styles.drawer}
        aria-label={de.navigation}
        onClose={() => setMenuOpen(false)}
        onCancel={() => setMenuOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setMenuOpen(false);
        }}
      >
        <div className={styles.drawerInner}>
          <div className={styles.drawerTop}>
            <Brand onNavigate={closeMenu} />
            <button
              type="button"
              className={styles.closeMenu}
              aria-label={de.closeMenu}
              onClick={closeMenu}
            >
              <Icon name="close" />
            </button>
          </div>
          <Navigation close={closeMenu} />
          <WorkspaceNote />
        </div>
      </dialog>
      <div className={styles.mainColumn}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <button
              type="button"
              className={styles.menuButton}
              aria-label={de.menu}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen(true)}
            >
              <Icon name="menu" />
            </button>
            <span className={styles.headerTitle}>{title}</span>
          </div>
          <div className={styles.headerRight}>
            {state === 'ready' && (
              <span className={styles.stand}>
                {persistent ? demoDe.stand : de.demoStand}:{' '}
                <time dateTime={snapshot.asOf}>
                  {formatDate(snapshot.asOf)}
                </time>
              </span>
            )}
            <span className={styles.demo}>{de.demo}</span>
            <span className={styles.avatar} aria-hidden="true">
              SF
            </span>
          </div>
        </header>
        <main
          ref={main}
          id="main-content"
          tabIndex={-1}
          className={styles.content}
        >
          {offline && (
            <div role="status" className={styles.offline}>
              <Icon name="alert" />
              {persistent ? demoDe.offline : de.offline}
            </div>
          )}
          {notice && (
            <div role="status" className={styles.notice}>
              <span>
                <Icon name="check" />
                {notice}
              </span>
              <button
                type="button"
                aria-label={de.dismiss}
                onClick={dismissNotice}
              >
                <Icon name="close" />
              </button>
            </div>
          )}
          {state === 'loading' ? (
            <div className={styles.loading} role="status">
              <span className={styles.loadingDot} />
              {persistent ? demoDe.loading : de.loading}
            </div>
          ) : state === 'error' ? (
            <div role="alert">
              <EmptyState
                headingLevel={1}
                title={persistent ? demoDe.errorTitle : de.errorTitle}
                body={errorMessage || de.errorBody}
                action={
                  <>
                    <button
                      type="button"
                      className={ui.primary}
                      onClick={retry}
                    >
                      {de.retry}
                    </button>
                    <Link to={routes.dashboard} className={ui.textLink}>
                      {de.notFound.action}
                    </Link>
                  </>
                }
              />
            </div>
          ) : (
            <Outlet />
          )}
          <footer className={styles.footer}>
            <strong>{de.disclosure}</strong>
            <span>{sessionDe.privacy}</span>
            <SessionActions />
            <LegalLinks />
            <Link to={routes.home} className={ui.textLink}>
              {demoDe.home}
            </Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
