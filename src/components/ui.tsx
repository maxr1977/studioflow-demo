import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { routes } from '../app/routes';
import { de } from '../content/de';
import { statusLabels } from '../content/labels';
import type { OrderStatus } from '../domain/types';
import { Icon } from './Icon';
import styles from './ui.module.css';
export function PageHeading({
  title,
  intro,
  eyebrow = de.workspace,
  action,
}: {
  title: string;
  intro: string;
  eyebrow?: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.heading}>
      <div>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1>{title}</h1>
        <p className={styles.intro}>{intro}</p>
      </div>
      {action}
    </div>
  );
}
export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={[styles.badge, styles[status]].join(' ')}>
      <span className={styles.dot} />
      {statusLabels[status]}
    </span>
  );
}
export function EmptyState({
  title,
  body,
  action,
  headingLevel = 2,
}: {
  title: string;
  body: string;
  action?: ReactNode;
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon}>
        <Icon name="orders" size={26} />
      </span>
      <Heading>{title}</Heading>
      <p>{body}</p>
      {action && <div className={styles.emptyActions}>{action}</div>}
    </div>
  );
}
export function MissingRecord({
  title,
  body,
  to,
}: {
  title: string;
  body: string;
  to: string;
}) {
  return (
    <EmptyState
      headingLevel={1}
      title={title}
      body={body}
      action={
        <Link className={styles.secondary} to={to}>
          <Icon name="back" />
          {de.back}
        </Link>
      }
    />
  );
}
export function CreateOrderLink({ customerId }: { customerId?: string }) {
  return (
    <Link
      className={styles.primary}
      to={routes.newOrderForCustomer(customerId)}
    >
      <Icon name="plus" />
      {de.newOrder}
    </Link>
  );
}
export function CreateCustomerLink() {
  return (
    <Link className={styles.primary} to={routes.newCustomer}>
      <Icon name="plus" />
      {de.newCustomer}
    </Link>
  );
}
