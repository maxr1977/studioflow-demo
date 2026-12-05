import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { privacyObjectionId, routes } from '../app/routes';
import { useDemoSession } from '../app/demo-session-context';
import { demoReturnPath } from '../app/demo-routing';
import { LegalLinks } from '../components/LegalLinks';
import { PrivacyObjectionLink } from '../components/PrivacyObjectionLink';
import {
  publicInformation as info,
  releaseBlockers,
  type InformationField,
} from '../config/public-information';
import styles from './Legal.module.css';
import { legalNotice } from '../content/legal-de';

function Fields({ fields }: { fields: InformationField[] }) {
  return (
    <dl className={styles.fields}>
      {fields.map((field) => (
        <div key={field.key}>
          <dt>{field.label}</dt>
          <dd>
            {field.value ? (
              field.key === 'email' ? (
                <a href={'mailto:' + field.value}>{field.value}</a>
              ) : (
                field.value
              )
            ) : (
              <span className={styles.placeholder}>[OFFEN: {field.key}]</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Imprint() {
  return (
    <>
      <section>
        <h2>{legalNotice.imprintHeading}</h2>
        <Fields fields={info.operator} />
        {legalNotice.imprint.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </section>
      <section>
        <h2>{legalNotice.demoHeading}</h2>
        <p>
          {legalNotice.demoText}{' '}
          <Link to={routes.privacy}>Datenschutzerklärung</Link>.
        </p>
      </section>
      <section>
        <h2>{legalNotice.imprintSourcesHeading}</h2>
        <ul>
          {legalNotice.sources.slice(0, 2).map((source) => (
            <li key={source.url}>
              <a href={source.url} rel="noreferrer">
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
function Privacy() {
  return (
    <>
      {legalNotice.privacy.map((section, index) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          {index === 0 && <Fields fields={info.operator} />}
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      ))}
      <section>
        <h2>{legalNotice.privacySourcesHeading}</h2>
        <ul>
          {legalNotice.sources.slice(2).map((source) => (
            <li key={source.url}>
              <a href={source.url} rel="noreferrer">
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function LegalPage({ page }: { page: 'impressum' | 'privacy' }) {
  const { session } = useDemoSession();
  const location = useLocation();
  const state: unknown = location.state;
  const returnTo = demoReturnPath(
    state &&
      typeof state === 'object' &&
      'returnTo' in state &&
      typeof state.returnTo === 'string'
      ? state.returnTo
      : null,
  );
  const main = useRef<HTMLElement>(null);
  const objection = useRef<HTMLElement>(null);
  const showObjection =
    page === 'privacy' && location.hash === `#${privacyObjectionId}`;
  const contactEmail = info.operator.find(
    (field) => field.key === 'email',
  )?.value;
  useEffect(() => {
    if (showObjection && objection.current) {
      objection.current.focus();
      return;
    }
    window.scrollTo({ top: 0 });
    main.current?.focus({ preventScroll: true });
  }, [page, showObjection]);
  const blocked = releaseBlockers().length > 0;
  return (
    <div className={styles.layout}>
      <a
        className={styles.skip}
        href="#legal-main"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Zum Inhalt springen
      </a>
      <header className={styles.header}>
        <Link className={styles.brand} to={routes.home}>
          <span aria-hidden="true">SF</span>StudioFlow <small>Demo</small>
        </Link>
        <nav aria-label="Seitennavigation">
          <Link to={routes.home}>Startseite</Link>
          {session ? (
            <Link to={returnTo}>Zurück zur Demo</Link>
          ) : (
            <Link to={routes.login}>Demo-Zugang</Link>
          )}
        </nav>
      </header>
      <main ref={main} tabIndex={-1} id="legal-main" className={styles.main}>
        <p className={styles.eyebrow}>StudioFlow · Rechtliche Informationen</p>
        <h1>{page === 'impressum' ? 'Impressum' : 'Datenschutzerklärung'}</h1>
        <p className={styles.intro}>
          {page === 'impressum'
            ? legalNotice.imprintIntro
            : legalNotice.privacyIntro}
        </p>
        {page === 'privacy' ? (
          <section
            ref={objection}
            id={privacyObjectionId}
            aria-labelledby="objection-title"
            className={styles.objection}
            tabIndex={-1}
          >
            <h2 id="objection-title">{legalNotice.objection.title}</h2>
            {legalNotice.objection.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {contactEmail && (
              <a href={`mailto:${contactEmail}`}>
                {legalNotice.objection.contactLabel}
              </a>
            )}
          </section>
        ) : (
          <PrivacyObjectionLink />
        )}
        {blocked && (
          <aside
            className={styles.warning}
            aria-label="Unvollständige rechtliche Angaben"
          >
            <strong>Entwurf · Nicht zur Veröffentlichung freigegeben</strong>
            <p>
              Diese Fassung wurde für Cloudflare Pages vorbereitet. Der
              öffentliche Betrieb und die Freigabe dieser Fassung sind noch
              nicht bestätigt.
            </p>
          </aside>
        )}
        <p>{legalNotice.updated}</p>
        {page === 'impressum' ? <Imprint /> : <Privacy />}
        {session && (
          <Link className={styles.return} to={returnTo}>
            Zurück zur Demo
          </Link>
        )}
      </main>
      <footer className={styles.footer}>
        <span>StudioFlow Demo · Eigenständiges Portfolio-Projekt</span>
        <LegalLinks />
      </footer>
    </div>
  );
}
