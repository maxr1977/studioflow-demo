import { routes } from '../app/routes';
import { Link } from 'react-router-dom';
import { useStudio } from '../app/studio-context';
import { de } from '../content/de';
import { demoDe } from '../content/demo-de';
import { statusLabels } from '../content/labels';
import { formatDate } from '../domain/format';
import { summarize } from '../domain/selectors';
import { statuses, type Order } from '../domain/types';
import { Icon, type IconName } from '../components/Icon';
import { CreateOrderLink, EmptyState, PageHeading } from '../components/ui';
import ui from '../components/ui.module.css';
import { OrderList } from '../features/orders/OrderList';
import styles from './pages.module.css';
function Metric({
  label,
  value,
  hint,
  icon,
  tone,
}: {
  label: string;
  value: number;
  hint: string;
  icon: IconName;
  tone: string;
}) {
  return (
    <article aria-label={label} className={styles.metric}>
      <div className={styles.metricLabel}>
        {label}
        <span className={[styles.metricIcon, styles[tone]].join(' ')}>
          <Icon name={icon} size={18} />
        </span>
      </div>
      <strong className={styles.metricValue}>{value}</strong>
      <p>{hint}</p>
    </article>
  );
}
function DeadlinePanel({
  title,
  hint,
  orders,
  overdue = false,
  count = orders.length,
}: {
  title: string;
  hint: string;
  orders: Order[];
  overdue?: boolean;
  count?: number;
}) {
  return (
    <section className={ui.panel}>
      <div className={ui.panelHeader}>
        <div>
          <h2>{title}</h2>
          <p>{hint}</p>
        </div>
        <span
          className={[styles.count, overdue ? styles.danger : ''].join(' ')}
        >
          {count}
        </span>
      </div>
      {orders.length ? (
        <ul className={styles.deadlineList}>
          {orders.slice(0, 3).map((order) => (
            <li key={order.id}>
              <span
                className={[styles.dateTile, overdue ? styles.danger : ''].join(
                  ' ',
                )}
              >
                <Icon name={overdue ? 'clock' : 'calendar'} size={18} />
              </span>
              <div>
                <Link to={routes.order(order.id)}>{order.title}</Link>
                <span>{order.dueAt && formatDate(order.dueAt)}</span>
              </div>
              <Icon name="chevron" size={16} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.quiet}>
          {overdue ? de.dashboard.noOverdue : de.dashboard.noSoon}
        </p>
      )}
      <Link
        className={styles.panelFooter}
        to={'/app/orders?deadline=' + (overdue ? 'overdue' : 'soon')}
      >
        {overdue ? de.dashboard.viewOverdue : de.dashboard.viewSoon}
        <Icon name="arrow" size={16} />
      </Link>
    </section>
  );
}
export function Dashboard() {
  const { snapshot, persistent } = useStudio(),
    local = summarize(snapshot),
    server = snapshot.summary;
  const summary = server
    ? {
        ...local,
        total: server.totalOrders,
        counts: server.countsByStatus,
        recent: server.recentOrders,
      }
    : local;
  return (
    <>
      <PageHeading
        eyebrow={de.dashboard.eyebrow}
        title={de.dashboard.title}
        intro={de.dashboard.intro}
        action={<CreateOrderLink />}
      />
      <div className={styles.metrics}>
        <Metric
          label={de.dashboard.total}
          value={summary.total}
          hint={de.dashboard.totalHint}
          icon="orders"
          tone="neutral"
        />
        <Metric
          label={statusLabels.in_progress}
          value={summary.counts.in_progress}
          hint={de.dashboard.activeHint}
          icon="clock"
          tone="teal"
        />
        <Metric
          label={statusLabels.review}
          value={summary.counts.review}
          hint={de.dashboard.reviewHint}
          icon="review"
          tone="purple"
        />
        <Metric
          label={statusLabels.completed}
          value={summary.counts.completed}
          hint={de.dashboard.doneHint}
          icon="check"
          tone="green"
        />
      </div>
      <div className={styles.dashboardGrid}>
        <section className={ui.panel}>
          <div className={ui.panelHeader}>
            <div>
              <h2>{de.dashboard.recent}</h2>
              <p>{de.dashboard.recentHint}</p>
            </div>
            <Link className={ui.textLink} to={routes.orders}>
              {de.dashboard.allOrders}
              <Icon name="arrow" size={15} />
            </Link>
          </div>
          {summary.total ? (
            <OrderList orders={summary.recent} compact />
          ) : (
            <EmptyState
              title={de.dashboard.emptyTitle}
              body={de.dashboard.emptyBody}
              action={<CreateOrderLink />}
            />
          )}
        </section>
        <section className={ui.panel}>
          <div className={ui.panelHeader}>
            <div>
              <h2>{de.dashboard.distribution}</h2>
              <p>{de.dashboard.distributionHint}</p>
            </div>
          </div>
          <ul className={styles.distribution}>
            {statuses.map((status) => (
              <li key={status}>
                <Link to={'/app/orders?status=' + status}>
                  <span>{statusLabels[status]}</span>
                  <strong>{summary.counts[status]}</strong>
                </Link>
                <div className={styles.track} aria-hidden="true">
                  <span
                    className={[styles.bar, styles[status]].join(' ')}
                    style={{
                      width:
                        (summary.total
                          ? (summary.counts[status] / summary.total) * 100
                          : 0) + '%',
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <div className={styles.distributionNote}>
            {de.dashboard.totalHint}
            <span>
              {persistent ? demoDe.stand : de.demoStand}:{' '}
              {formatDate(snapshot.asOf)}
            </span>
          </div>
        </section>
      </div>
      <div className={styles.deadlineGrid}>
        <DeadlinePanel
          title={de.dashboard.soon}
          hint={persistent ? demoDe.soonHint : de.dashboard.soonHint}
          orders={summary.dueSoon}
          count={server?.dueSoonCount ?? summary.dueSoon.length}
        />
        <DeadlinePanel
          title={de.dashboard.overdue}
          hint={de.dashboard.overdueHint}
          orders={summary.overdue}
          count={server?.overdueCount ?? summary.overdue.length}
          overdue
        />
      </div>
    </>
  );
}
