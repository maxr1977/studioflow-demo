import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDemoSession } from '../app/demo-session-context';
import { routes } from '../app/routes';
import { Icon } from '../components/Icon';
import { InstantDemoButton } from '../components/InstantDemoButton';
import { LegalLinks } from '../components/LegalLinks';
import { PrivacyObjectionLink } from '../components/PrivacyObjectionLink';
import { trapDialogFocus } from '../components/dialog-focus';
import { StatusBadge } from '../components/ui';
import { landingDe as copy } from '../content/landing-de';
import styles from './Landing.module.css';

const asset = (name: string) =>
  `${import.meta.env.BASE_URL}images/${name}.webp`;
const sectionIds = new Set<string>(copy.navigation.map(({ id }) => id));

function scrollToSection(id: string) {
  const element = document.getElementById(id);
  element?.scrollIntoView?.({ block: 'start' });
  element?.focus({ preventScroll: true });
}

function Brand() {
  return (
    <Link
      to={routes.home}
      className={styles.brand}
      aria-label="StudioFlow Startseite"
    >
      <span className={styles.mark} aria-hidden="true">
        SF
      </span>
      <span>
        StudioFlow<span className={styles.brandDemo}>Demo</span>
      </span>
    </Link>
  );
}

function SectionLink({
  id,
  children,
  onNavigate,
  className,
}: {
  id: string;
  children: ReactNode;
  onNavigate?: () => void;
  className?: string | undefined;
}) {
  return (
    <Link
      to={{ pathname: routes.home, search: `?section=${id}` }}
      className={className}
      onClick={() => {
        onNavigate?.();
        scrollToSection(id);
      }}
    >
      {children}
    </Link>
  );
}

function ProductPreview({
  kind,
  label,
  caption,
  hero = false,
}: {
  kind: 'dashboard' | 'orders' | 'customers';
  label: string;
  caption: string;
  hero?: boolean;
}) {
  const dimensions =
    kind === 'dashboard'
      ? { width: 1440, height: 1040 }
      : kind === 'orders'
        ? { width: 1177, height: 1539 }
        : { width: 1192, height: 933 };
  return (
    <figure
      className={[styles.preview, hero ? styles.heroPreview : ''].join(' ')}
    >
      <div className={styles.previewBar} aria-hidden="true">
        <span className={styles.previewDots}>
          <i />
          <i />
          <i />
        </span>
        <span>StudioFlow / {label}</span>
        <span className={styles.previewDemo}>DEMO</span>
      </div>
      <div
        className={styles.previewScroll}
        role="region"
        aria-label={`${label}: Bildschirmvorschau. Bei Bedarf horizontal scrollbar.`}
        tabIndex={0}
      >
        <picture>
          <source
            media="(max-width: 599px)"
            srcSet={asset(`studio-${kind}-mobile`)}
            width={360}
            height={660}
          />
          <img
            src={asset(`studio-${kind}`)}
            alt={`Echte StudioFlow-Demo: ${label} mit fiktiven Beispieldaten`}
            {...dimensions}
            loading={hero ? 'eager' : 'lazy'}
            fetchPriority={hero ? 'high' : 'auto'}
            decoding="async"
          />
        </picture>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export function Landing() {
  const location = useLocation();
  const session = useDemoSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const navigating = useRef(false);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    document.title = 'StudioFlow Demo · Mehr Zeit für Fotografie';
    main.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const section = new URLSearchParams(location.search).get('section');
    if (section && sectionIds.has(section)) scrollToSection(section);
    else window.scrollTo?.({ top: 0 });
  }, [location.key, location.search]);
  useEffect(() => {
    if (menuOpen && !menu.current?.open) {
      menu.current?.showModal();
      closeButton.current?.focus();
    } else if (!menuOpen && menu.current?.open) menu.current.close();
  }, [menuOpen]);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 960px)');
    const closeOnDesktop = () => {
      if (media.matches) setMenuOpen(false);
    };
    media.addEventListener('change', closeOnDesktop);
    return () => media.removeEventListener('change', closeOnDesktop);
  }, []);
  function closeForNavigation() {
    navigating.current = true;
    menu.current?.close();
    setMenuOpen(false);
  }
  return (
    <div className={styles.landing}>
      <a
        className={styles.skip}
        href="#landing-main"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Zum Inhalt springen
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Brand />
          <nav className={styles.desktopNav} aria-label="Seitennavigation">
            {copy.navigation.map(({ id, label }) => (
              <SectionLink key={id} id={id}>
                {label}
              </SectionLink>
            ))}
          </nav>
          <div className={styles.headerAction}>
            <InstantDemoButton fresh />
          </div>
          <button
            ref={menuButton}
            type="button"
            className={styles.menuButton}
            aria-label="Menü öffnen"
            aria-expanded={menuOpen}
            aria-controls="landing-menu"
            onClick={() => {
              navigating.current = false;
              setMenuOpen(true);
            }}
          >
            <Icon name="menu" />
          </button>
        </div>
      </header>
      <dialog
        ref={menu}
        id="landing-menu"
        className={styles.mobileMenu}
        aria-labelledby="landing-menu-title"
        onKeyDown={trapDialogFocus}
        onCancel={() => setMenuOpen(false)}
        onClose={() => {
          setMenuOpen(false);
          if (!navigating.current) menuButton.current?.focus();
        }}
      >
        <div className={styles.menuHeading}>
          <strong id="landing-menu-title">StudioFlow entdecken</strong>
          <button
            ref={closeButton}
            type="button"
            className={styles.menuButton}
            aria-label="Menü schließen"
            onClick={() => setMenuOpen(false)}
          >
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label="Mobile Seitennavigation">
          {copy.navigation.map(({ id, label }) => (
            <SectionLink key={id} id={id} onNavigate={closeForNavigation}>
              {label}
              <Icon name="arrow" size={18} />
            </SectionLink>
          ))}
          <Link to={routes.login} onClick={closeForNavigation}>
            Demo-Zugang
            <Icon name="arrow" size={18} />
          </Link>
        </nav>
        <InstantDemoButton fresh />
      </dialog>
      <main ref={main} id="landing-main" tabIndex={-1}>
        <section
          className={[styles.container, styles.hero].join(' ')}
          aria-labelledby="hero-title"
        >
          <div className={styles.heroTop}>
            <p className={styles.eyebrow}>Weniger Verwaltung. Mehr Freiraum.</p>
            <span className={styles.projectLabel}>
              Interaktive Portfolio-Demo
            </span>
          </div>
          <h1 id="hero-title">
            Mehr Überblick.
            <br /> Mehr Zeit für <span>Fotografie.</span>
          </h1>
          <PrivacyObjectionLink />
          <div className={styles.heroBottom}>
            <p>
              Kunden, Aufträge und Fristen an einem Ort. StudioFlow bringt
              Struktur in deinen Studioalltag — damit der Kopf frei bleibt für
              das nächste Bild.
            </p>
            <div className={styles.heroActions}>
              <InstantDemoButton fresh />
              <SectionLink id="funktionen" className={styles.quietLink}>
                Funktionen entdecken
                <Icon name="arrow" size={18} />
              </SectionLink>
            </div>
          </div>
          {session.session && (
            <p className={styles.activeSession}>
              <Link to={routes.dashboard}>Demo fortsetzen</Link> oder neu
              starten. Ein neuer Start verwirft deine bisherigen
              Demo-Änderungen.
            </p>
          )}
          <ProductPreview
            kind="dashboard"
            label="Studioübersicht"
            hero
            caption="Ein Blick in die echte Anwendung. Alle gezeigten Kunden und Aufträge sind fiktive Beispieldaten."
          />
          <div className={styles.heroFootnote}>
            <span>
              <Icon name="check" size={16} /> Ohne Registrierung
            </span>
            <span>
              <Icon name="check" size={16} /> Direkt im Browser ausprobieren
            </span>
            <Link to={routes.login}>
              Zum demonstrativen Login
              <Icon name="arrow" size={16} />
            </Link>
          </div>
        </section>

        <section
          id="funktionen"
          tabIndex={-1}
          className={[styles.featureIntro, styles.container].join(' ')}
          aria-labelledby="features-title"
        >
          <p className={styles.eyebrow}>Für den Alltag hinter der Kamera</p>
          <div>
            <h2 id="features-title">
              Dein Studio.
              <br /> Ein klarer Überblick.
            </h2>
            <p>
              Vom ersten Kundenkontakt bis zum abgeschlossenen Auftrag: Die
              wichtigen Informationen bleiben zusammen. Und du weißt, was als
              Nächstes ansteht.
            </p>
          </div>
        </section>

        <section
          className={styles.overviewSection}
          aria-labelledby="overview-title"
        >
          <div className={[styles.container, styles.overviewGrid].join(' ')}>
            <div>
              <p className={styles.number}>01 / Studioübersicht</p>
              <h2 id="overview-title">
                Den Tag beginnen.
                <br /> Das Wesentliche sehen.
              </h2>
              <p className={styles.sectionText}>
                Welche Aufträge laufen? Welche Frist rückt näher? Dein Dashboard
                macht aus einzelnen Aufgaben ein übersichtliches Ganzes.
              </p>
              <ul className={styles.benefits}>
                <li>Auftragsstatus auf einen Blick</li>
                <li>Anstehende und überfällige Fristen</li>
                <li>
                  Kennzahlen, die sich mit deinen Änderungen aktualisieren
                </li>
              </ul>
            </div>
            <div className={styles.overviewDetail}>
              <p className={styles.detailLabel}>So arbeitet die Übersicht</p>
              <div className={styles.detailRow}>
                <Icon name="orders" />
                <div>
                  <h3>Ein gemeinsamer Datenstand</h3>
                  <p>Änderst du einen Auftrag, zieht die Übersicht mit.</p>
                </div>
              </div>
              <div className={styles.detailRow}>
                <Icon name="calendar" />
                <div>
                  <h3>Fristen mit Kontext</h3>
                  <p>Vom Dashboard direkt zu den passenden Aufträgen.</p>
                </div>
              </div>
              <div className={styles.statusStrip}>
                <StatusBadge status="new" />
                <StatusBadge status="in_progress" />
                <StatusBadge status="review" />
                <StatusBadge status="completed" />
              </div>
              <p className={styles.detailNote}>
                Vier echte Status. Ein nachvollziehbarer Ablauf.
              </p>
            </div>
          </div>
        </section>

        <section
          className={[
            styles.container,
            styles.featureGrid,
            styles.ordersSection,
          ].join(' ')}
          aria-labelledby="orders-title"
        >
          <div className={styles.featureVisual}>
            <ProductPreview
              kind="orders"
              label="Auftragsverwaltung"
              caption="Originalansicht der Auftragsliste mit Suche, Filtern und Status."
            />
          </div>
          <div className={styles.featureCopy}>
            <p className={styles.number}>02 / Auftragsverwaltung</p>
            <h2 id="orders-title">
              Jeder Auftrag.
              <br /> Am richtigen Platz.
            </h2>
            <p className={styles.sectionText}>
              Leistung, Kunde, Preis und Abgabetermin gehören zusammen. Halte
              die Details fest und begleite jeden Auftrag durch die Bearbeitung.
            </p>
            <ul className={styles.benefits}>
              <li>Aufträge anlegen, bearbeiten und zuordnen</li>
              <li>Nach Status und Frist filtern</li>
              <li>Mit Suche und Sortierung schnell zum Ziel</li>
            </ul>
            <SectionLink id="demo" className={styles.quietLink}>
              Selbst einen Auftrag anlegen
              <Icon name="arrow" size={18} />
            </SectionLink>
          </div>
        </section>

        <section
          className={styles.customerSection}
          aria-labelledby="customers-title"
        >
          <div className={[styles.container, styles.featureGrid].join(' ')}>
            <div className={styles.featureCopy}>
              <p className={styles.number}>03 / Kundenverwaltung</p>
              <h2 id="customers-title">
                Mehr als ein Name.
                <br /> Der ganze Zusammenhang.
              </h2>
              <p className={styles.sectionText}>
                Kontaktdaten, Notizen und zugehörige Aufträge bleiben verbunden.
                So findest du nicht nur einen Kunden, sondern auch alles, was
                gerade für ihn entsteht.
              </p>
              <ul className={styles.benefits}>
                <li>Kundenprofile mit Kontaktdaten und Notizen</li>
                <li>Zugehörige Aufträge direkt im Profil</li>
                <li>Suche und Filter für offene Kundenaufträge</li>
              </ul>
              <SectionLink id="demo" className={styles.quietLink}>
                Kundenverwaltung ausprobieren
                <Icon name="arrow" size={18} />
              </SectionLink>
            </div>
            <div className={styles.featureVisual}>
              <ProductPreview
                kind="customers"
                label="Kundenverwaltung"
                caption="Originalansicht mit sechs fiktiven Kunden und ihren Aufträgen."
              />
            </div>
          </div>
        </section>

        <section
          id="ablauf"
          tabIndex={-1}
          className={[styles.container, styles.workflow].join(' ')}
          aria-labelledby="workflow-title"
        >
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Ein Ablauf, der mitdenkt</p>
            <h2 id="workflow-title">
              Vom ersten Kontakt
              <br /> bis zum letzten Feinschliff.
            </h2>
            <p>
              Jeder Schritt hat seinen Platz. Der Auftragsstatus zeigt, wo die
              Arbeit gerade steht — und lässt sich im vorgesehenen Ablauf vor-
              und zurücksetzen.
            </p>
          </div>
          <ol className={styles.steps}>
            {copy.workflow.map((step, index) => (
              <li key={step.title}>
                <div className={styles.stepTop}>
                  <span>0{index + 1}</span>
                  {index < 4 && <Icon name="arrow" size={18} />}
                </div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
                {'status' in step && <StatusBadge status={step.status} />}
              </li>
            ))}
          </ol>
        </section>

        <section
          id="demo"
          tabIndex={-1}
          className={styles.demoSection}
          aria-labelledby="demo-title"
        >
          <div className={[styles.container, styles.demoGrid].join(' ')}>
            <div>
              <p className={styles.eyebrow}>Nicht nur ansehen. Ausprobieren.</p>
              <h2 id="demo-title">
                Dein nächster Klick:
                <br /> <span>ein Studio im Flow.</span>
              </h2>
              <p className={styles.sectionText}>
                Eine vorbereitete Studioumgebung wartet auf dich. Mit fiktiven
                Kunden, echten Interaktionen und Raum zum Entdecken.
              </p>
              <div className={styles.demoCta}>
                <InstantDemoButton fresh />
                <Link to={routes.login} className={styles.quietLink}>
                  Oder den Demo-Login ansehen
                  <Icon name="arrow" size={18} />
                </Link>
              </div>
              <p className={styles.noRegistration}>
                Ohne Registrierung. Ohne echte Zugangsdaten.
              </p>
            </div>
            <div>
              <ul className={styles.demoChecklist}>
                {copy.demoActions.map((action) => (
                  <li key={action}>
                    <Icon name="check" size={18} />
                    {action}
                  </li>
                ))}
              </ul>
              <aside
                className={styles.demoNotice}
                aria-label="Hinweise zur Demo"
              >
                <strong>Zum Ausprobieren. Mit fiktiven Daten.</strong>
                <p>
                  Bitte keine echten personenbezogenen oder vertraulichen
                  Kundendaten eingeben. Änderungen bleiben nur in diesem
                  Browser-Tab und gehen beim Neuladen oder Beenden verloren. Mit
                  „Demo zurücksetzen“ stellst du den Ausgangszustand wieder her.
                </p>
                <p>
                  Dies ist eine Portfolio-Demo. Es werden keine E-Mails
                  versendet und keine Kundendaten an einen Server übertragen.
                </p>
              </aside>
            </div>
          </div>
        </section>

        <section
          id="projekt"
          tabIndex={-1}
          className={[styles.container, styles.projectSection].join(' ')}
          aria-labelledby="project-title"
        >
          <p className={styles.eyebrow}>Gestaltung trifft Entwicklung</p>
          <div>
            <h2 id="project-title">
              Ein Produktgedanke.
              <br /> Ein eigenständiges Portfolio-Projekt.
            </h2>
            <p>
              StudioFlow Demo macht die Idee einer klaren Studioverwaltung
              erlebbar — von der Oberfläche bis zur lokalen Geschäftslogik.
              Entwickelt mit React, TypeScript, Vite und CSS Modules.
            </p>
            <p className={styles.projectNote}>
              Diese öffentliche Demo läuft vollständig im Browser. Das separate
              Full-Stack-Projekt StudioFlow ist nicht Bestandteil dieser Demo.
            </p>
            <ul
              className={styles.technologies}
              aria-label="Verwendete Technologien"
            >
              {['React', 'TypeScript', 'Vite', 'CSS Modules'].map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <div className={styles.container}>
          <Brand />
          <p>Mehr Raum für das, was du am liebsten machst.</p>
          <div>
            <SectionLink id="funktionen">Funktionen</SectionLink>
            <Link to={routes.login}>Demo-Zugang</Link>
            <LegalLinks />
            <span>Portfolio-Projekt · Fiktive Daten</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
