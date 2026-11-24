import { routes } from '../../app/routes';
import { Link } from 'react-router-dom';
import { useStudio } from '../../app/studio-context';
import { de } from '../../content/de';
import { formatDate, formatMoney } from '../../domain/format';
import { deadlineState } from '../../domain/selectors';
import type { Order } from '../../domain/types';
import { Icon } from '../../components/Icon';
import { StatusBadge } from '../../components/ui';
import styles from './OrderList.module.css';
function OrderCode({ order }: { order: Order }) {
  return (
    <small className={styles.code}>
      {order.id.startsWith('order-')
        ? order.id.replace('order-', 'SF-')
        : order.id.replace('session-order-', 'SF-D')}
    </small>
  );
}
function Due({ order, asOf }: { order: Order; asOf: string }) {
  return (
    <span
      className={
        deadlineState(order, asOf) === 'overdue' ? styles.overdue : styles.due
      }
    >
      {order.dueAt ? (
        <time dateTime={order.dueAt}>{formatDate(order.dueAt)}</time>
      ) : (
        de.orders.noDate
      )}
      {deadlineState(order, asOf) === 'overdue' && (
        <span className={styles.overdueLabel}>{de.orders.overdue}</span>
      )}
    </span>
  );
}
export function OrderList({
  orders,
  compact = false,
}: {
  orders: Order[];
  compact?: boolean;
}) {
  const { snapshot } = useStudio();
  const names = new Map(snapshot.customers.map((c) => [c.id, c.displayName]));
  return (
    <div className={styles.list}>
      <div
        className={styles.desktop}
        role="region"
        aria-label={de.orders.caption}
        tabIndex={0}
      >
        <table>
          <caption className="sr-only">{de.orders.caption}</caption>
          <thead>
            <tr>
              <th scope="col">{de.orders.order}</th>
              {!compact && <th scope="col">{de.orders.customer}</th>}
              <th scope="col">{de.orders.status}</th>
              <th scope="col">{de.orders.due}</th>
              {!compact && (
                <th scope="col" className={styles.price}>
                  {de.orders.price}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <Link className={styles.title} to={routes.order(order.id)}>
                    {order.title}
                  </Link>
                  <OrderCode order={order} />
                  {compact && (
                    <span className={styles.customer}>
                      {names.get(order.customerId)}
                    </span>
                  )}
                </td>
                {!compact && (
                  <td>
                    <Link
                      className={styles.customerLink}
                      to={routes.customer(order.customerId)}
                    >
                      {names.get(order.customerId)}
                    </Link>
                  </td>
                )}
                <td>
                  <StatusBadge status={order.status} />
                </td>
                <td>
                  <Due order={order} asOf={snapshot.asOf} />
                </td>
                {!compact && (
                  <td className={styles.price}>
                    {order.priceCents === null
                      ? de.orders.noPrice
                      : formatMoney(order.priceCents)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className={styles.cards}>
        {orders.map((order) => (
          <li key={order.id}>
            <div className={styles.cardTop}>
              <OrderCode order={order} />
              <StatusBadge status={order.status} />
            </div>
            <Link className={styles.cardTitle} to={routes.order(order.id)}>
              {order.title}
              <Icon name="chevron" size={17} />
            </Link>
            <Link
              className={styles.customerLink}
              to={routes.customer(order.customerId)}
            >
              {names.get(order.customerId)}
            </Link>
            <dl className={styles.cardFacts}>
              <div>
                <dt>{de.orders.due}</dt>
                <dd>
                  <Due order={order} asOf={snapshot.asOf} />
                </dd>
              </div>
              {!compact && (
                <div>
                  <dt>{de.orders.price}</dt>
                  <dd>
                    {order.priceCents === null
                      ? de.orders.noPrice
                      : formatMoney(order.priceCents)}
                  </dd>
                </div>
              )}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
