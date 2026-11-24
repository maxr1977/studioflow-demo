import { routes } from '../app/routes';
import { Link, useParams } from 'react-router-dom';
import { useStudio } from '../app/studio-context';
import { de } from '../content/de';
import { demoDe } from '../content/demo-de';
import { serviceLabels } from '../content/labels';
import { formatDate, formatMoney } from '../domain/format';
import { deadlineState } from '../domain/selectors';
import { Icon } from '../components/Icon';
import { DeleteRecord } from '../components/DeleteRecord';
import { MissingRecord, PageHeading, StatusBadge } from '../components/ui';
import ui from '../components/ui.module.css';
import styles from './pages.module.css';
export function OrderDetail() {
  const { orderId } = useParams(),
    { snapshot, persistent } = useStudio(),
    order = snapshot.orders.find((item) => item.id === orderId);
  if (!order)
    return (
      <MissingRecord
        title={de.orders.notFound}
        body={persistent ? demoDe.missingOrder : de.orders.notFoundBody}
        to={routes.orders}
      />
    );
  const customer = snapshot.customers.find(
      (item) => item.id === order.customerId,
    ),
    urgency = deadlineState(order, snapshot.asOf);
  return (
    <>
      <Link to={routes.orders} className={ui.back}>
        <Icon name="back" size={17} />
        {de.orders.title}
      </Link>
      <PageHeading
        title={order.title}
        intro={serviceLabels[order.service]}
        eyebrow={de.orders.detail}
        action={
          <div className={ui.actions}>
            <Link className={ui.secondary} to={routes.editOrder(order.id)}>
              <Icon name="edit" size={17} />
              {de.edit}
            </Link>
            <DeleteRecord key={order.id} kind="orders" id={order.id} />
          </div>
        }
      />
      {urgency !== 'all' && (
        <p className={urgency === 'overdue' ? styles.warning : styles.info}>
          <Icon name={urgency === 'overdue' ? 'alert' : 'calendar'} />
          {urgency === 'overdue'
            ? persistent
              ? demoDe.overdueNote
              : de.orders.overdueNote
            : persistent
              ? demoDe.soonNote
              : de.orders.soonNote}
        </p>
      )}
      <div className={styles.detailGrid}>
        <section className={ui.panel}>
          <div className={ui.panelHeader}>
            <h2>{de.orders.detail}</h2>
            <StatusBadge status={order.status} />
          </div>
          <dl className={styles.facts}>
            <div>
              <dt>{de.orders.customer}</dt>
              <dd>
                <Link to={routes.customer(order.customerId)}>
                  {customer?.displayName}
                </Link>
              </dd>
            </div>
            <div>
              <dt>{de.orders.service}</dt>
              <dd>{serviceLabels[order.service]}</dd>
            </div>
            <div>
              <dt>{de.orders.due}</dt>
              <dd>
                {order.dueAt ? (
                  <time dateTime={order.dueAt}>{formatDate(order.dueAt)}</time>
                ) : (
                  de.orders.noDate
                )}
              </dd>
            </div>
            <div>
              <dt>{de.orders.price}</dt>
              <dd className={styles.value}>
                {order.priceCents === null
                  ? de.orders.noPrice
                  : formatMoney(order.priceCents)}
              </dd>
            </div>
          </dl>
        </section>
        <section className={ui.panel}>
          <div className={ui.panelHeader}>
            <h2>{de.orders.description}</h2>
          </div>
          <p className={styles.description}>
            {order.description ?? de.orders.noDescription}
          </p>
          <dl className={styles.facts}>
            <div>
              <dt>{de.orders.created}</dt>
              <dd>{formatDate(order.createdAt)}</dd>
            </div>
            <div>
              <dt>{de.orders.updated}</dt>
              <dd>{formatDate(order.updatedAt)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}
