import { Link } from 'react-router-dom';
import { routes } from '../app/routes';
import { legalNotice } from '../content/legal-de';
import styles from './LegalLinks.module.css';

export function PrivacyObjectionLink() {
  return (
    <Link className={styles.objectionLink} to={routes.privacyObjection}>
      {legalNotice.objection.title}
    </Link>
  );
}
