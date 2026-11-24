import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { routes } from '../app/routes';
import { InstantDemoButton } from '../components/InstantDemoButton';
import { EmptyState, PageHeading, StatusBadge } from '../components/ui';
import ui from '../components/ui.module.css';
import { foundationDe as copy } from '../content/foundation-de';
import { statuses } from '../domain/types';
import styles from './Foundation.module.css';

type Page = Exclude<keyof typeof copy.pages, 'landing'>;

function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ${copy.brand}`;
  }, [title]);
}

export function FoundationHome() {
  usePageTitle(copy.home);
  return (
    <>
      <PageHeading
        eyebrow={copy.phase}
        title={copy.foundationTitle}
        intro={copy.foundationIntro}
        action={<InstantDemoButton />}
      />
      <section className={ui.panel}>
        <div className={ui.panelHeader}>
          <div>
            <h2>{copy.statusTitle}</h2>
            <p>{copy.statusIntro}</p>
          </div>
        </div>
        <div className={styles.statuses}>
          {statuses.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
      </section>
      <nav className={styles.links} aria-label={copy.workspace}>
        <Link className={ui.secondary} to={routes.dashboard}>
          {copy.dashboard}
        </Link>
        <Link className={ui.secondary} to={routes.orders}>
          {copy.orders}
        </Link>
        <Link className={ui.secondary} to={routes.customers}>
          {copy.customers}
        </Link>
      </nav>
    </>
  );
}

export function PhasePlaceholder({ page }: { page: Page }) {
  const content = copy.pages[page];
  usePageTitle(content.title);
  return (
    <>
      <PageHeading
        eyebrow={copy.phase}
        title={content.title}
        intro={content.intro}
      />
      <EmptyState title={copy.pendingTitle} body={copy.pendingBody} />
    </>
  );
}
