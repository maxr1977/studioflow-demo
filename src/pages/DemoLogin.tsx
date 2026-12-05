import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { demoReturnPath } from '../app/demo-routing';
import { useDemoSession } from '../app/demo-session-context';
import { routes } from '../app/routes';
import { InstantDemoButton } from '../components/InstantDemoButton';
import { LegalLinks } from '../components/LegalLinks';
import { PrivacyObjectionLink } from '../components/PrivacyObjectionLink';
import { demoCredentials, sessionDe as copy } from '../content/session-de';
import ui from '../components/ui.module.css';
import styles from './DemoLogin.module.css';

export function DemoLogin() {
  const session = useDemoSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const main = useRef<HTMLElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const busy = useRef(false);
  const target = demoReturnPath(params.get('next'));
  useEffect(() => {
    document.title = copy.title + ' · StudioFlow';
    main.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (Object.keys(errors).length)
      form.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
  }, [errors]);
  return (
    <div className={styles.frame}>
      <aside className={styles.identity}>
        <Link className={styles.brand} to={routes.home}>
          <span className={styles.mark} aria-hidden="true">
            SF
          </span>
          StudioFlow
        </Link>
        <div>
          <h2>{copy.identity}</h2>
          <p>{copy.identityIntro}</p>
        </div>
        <small>{copy.boundary}</small>
      </aside>
      <main ref={main} tabIndex={-1} className={styles.main}>
        <section className={styles.card} aria-labelledby="demo-login-title">
          <p className={styles.eyebrow}>{copy.eyebrow}</p>
          <h1 id="demo-login-title">{copy.title}</h1>
          <p className={styles.intro}>{copy.intro}</p>
          <PrivacyObjectionLink />
          <p className={styles.success}>{copy.boundary}</p>
          {session.session ? (
            <>
              <h2>{copy.active}</h2>
              <p>{copy.activeHint}</p>
              <InstantDemoButton />
            </>
          ) : (
            <>
              <InstantDemoButton />
              <p className={styles.hint}>{copy.instantHint}</p>
              <section className={styles.section}>
                <h2>{copy.credentialsTitle}</h2>
                <dl className={styles.credentials}>
                  <div>
                    <dt>{copy.email}</dt>
                    <dd>
                      <code>{demoCredentials.email}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>{copy.password}</dt>
                    <dd>
                      <code>{demoCredentials.password}</code>
                    </dd>
                  </div>
                </dl>
                <p className={styles.hint}>{copy.credentialsHint}</p>
              </section>
              <form
                ref={form}
                className={styles.form}
                aria-label={copy.formName}
                noValidate
                autoComplete="off"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (busy.current) return;
                  const next: Record<string, string> = {};
                  if (!email.trim()) next['email'] = copy.requiredEmail;
                  else if (email.trim().toLowerCase() !== demoCredentials.email)
                    next['email'] = copy.wrongEmail;
                  if (!password) next['password'] = copy.requiredPassword;
                  else if (password !== demoCredentials.password)
                    next['password'] = copy.wrongPassword;
                  setErrors(next);
                  if (Object.keys(next).length) return;
                  busy.current = true;
                  try {
                    session.start();
                    void navigate(target, { replace: true });
                  } catch {
                    busy.current = false;
                    setErrors({ form: copy.operationError });
                  }
                }}
              >
                <h2>{copy.formTitle}</h2>
                {Object.keys(errors).length > 0 && (
                  <div role="alert" className={styles.alert}>
                    <strong>{copy.errors}</strong>
                    <ul>
                      {Object.entries(errors).map(([field, message]) => (
                        <li key={field}>{message}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className={styles.field}>
                  <label htmlFor="demo-email">{copy.email}</label>
                  <input
                    id="demo-email"
                    type="email"
                    name="demo-email"
                    autoComplete="off"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={!!errors['email']}
                    aria-describedby={
                      errors['email'] ? 'demo-email-error' : undefined
                    }
                  />
                  {errors['email'] && (
                    <span id="demo-email-error">{errors['email']}</span>
                  )}
                </div>
                <div className={styles.field}>
                  <label htmlFor="demo-password">{copy.password}</label>
                  <div className={styles.password}>
                    <input
                      id="demo-password"
                      name="demo-code"
                      autoComplete="off"
                      type={shown ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-invalid={!!errors['password']}
                      aria-describedby={
                        errors['password'] ? 'demo-password-error' : undefined
                      }
                    />
                    <button
                      className={ui.secondary}
                      type="button"
                      aria-controls="demo-password"
                      aria-pressed={shown}
                      onClick={() => setShown((value) => !value)}
                    >
                      {shown ? copy.hide : copy.show}
                    </button>
                  </div>
                  {errors['password'] && (
                    <span id="demo-password-error">{errors['password']}</span>
                  )}
                </div>
                <button className={ui.secondary} type="submit">
                  {copy.start}
                </button>
                {target !== routes.dashboard && (
                  <p className={styles.hint}>{copy.deepLink}</p>
                )}
              </form>
            </>
          )}
          <p className={styles.hint}>{copy.noAccount}</p>
          <div className={styles.links}>
            <Link to={routes.home}>{copy.home}</Link>
          </div>
          <LegalLinks />
        </section>
      </main>
    </div>
  );
}
