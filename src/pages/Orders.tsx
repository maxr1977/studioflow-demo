import { useSearchParams } from 'react-router-dom';
import { useStudio } from '../app/studio-context';
import { de } from '../content/de';
import { demoDe } from '../content/demo-de';
import { statusLabels } from '../content/labels';
import { filterOrders, parseOrderQuery, summarize } from '../domain/selectors';
import { statuses } from '../domain/types';
import { Icon } from '../components/Icon';
import { CreateOrderLink, EmptyState, PageHeading } from '../components/ui';
import ui from '../components/ui.module.css';
import { OrderList } from '../features/orders/OrderList';
import styles from './pages.module.css';
export function Orders() {
  const { snapshot, persistent } = useStudio(),
    [params, setParams] = useSearchParams(),
    query = parseOrderQuery(params),
    orders = filterOrders(snapshot, query),
    summary = summarize(snapshot);
  function set(key: string, value: string, replace = false) {
    const next = new URLSearchParams(params);
    if (!value || (key !== 'q' && value === 'all')) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace });
  }
  const active =
    query.q.trim() || query.status !== 'all' || query.deadline !== 'all';
  return (
    <>
      <PageHeading
        title={de.orders.title}
        intro={de.orders.intro}
        action={<CreateOrderLink />}
      />
      <section className={ui.panel}>
        <div className={styles.tabs} aria-label={de.orders.status}>
          <button
            type="button"
            aria-pressed={query.status === 'all'}
            onClick={() => set('status', 'all')}
          >
            {de.orders.all}
            <span>{summary.total}</span>
          </button>
          {statuses.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={query.status === status}
              onClick={() => set('status', status)}
            >
              {statusLabels[status]}
              <span>{summary.counts[status]}</span>
            </button>
          ))}
        </div>
        <div className={styles.toolbar}>
          <div className={styles.search}>
            <label className="sr-only" htmlFor="order-search">
              {de.orders.search}
            </label>
            <Icon name="search" size={18} />
            <input
              id="order-search"
              type="search"
              maxLength={120}
              placeholder={de.orders.placeholder}
              value={query.q}
              onChange={(event) => set('q', event.target.value, true)}
            />
          </div>
          <div className={styles.selectControl}>
            <label htmlFor="deadline-filter">{de.orders.deadline}</label>
            <select
              id="deadline-filter"
              value={query.deadline}
              onChange={(event) => set('deadline', event.target.value)}
            >
              <option value="all">{de.orders.anyDeadline}</option>
              <option value="soon">{de.orders.soon}</option>
              <option value="overdue">{de.orders.overdue}</option>
            </select>
          </div>
          <div className={styles.selectControl}>
            <label htmlFor="order-sort">{de.orders.sort}</label>
            <select
              id="order-sort"
              value={query.sort}
              onChange={(event) => set('sort', event.target.value)}
            >
              <option value="dueAsc">{de.orders.dueAsc}</option>
              <option value="updatedDesc">{de.orders.updatedDesc}</option>
              <option value="titleAsc">{de.orders.titleAsc}</option>
              <option value="priceDesc">{de.orders.priceDesc}</option>
            </select>
          </div>
        </div>
        <div className={styles.results}>
          <span role="status">
            {de.orders.result(orders.length, snapshot.orders.length)}
          </span>
          {active && (
            <button
              type="button"
              className={ui.textLink}
              onClick={() => setParams({})}
            >
              {de.orders.reset}
            </button>
          )}
        </div>
        {orders.length ? (
          <OrderList orders={orders} />
        ) : (
          <EmptyState
            title={
              snapshot.orders.length
                ? de.orders.emptyTitle
                : de.orders.noRecords
            }
            body={
              snapshot.orders.length
                ? de.orders.emptyBody
                : persistent
                  ? demoDe.noRecordsBody
                  : de.orders.noRecordsBody
            }
            action={
              snapshot.orders.length ? (
                <button
                  className={ui.secondary}
                  type="button"
                  onClick={() => setParams({})}
                >
                  {de.orders.reset}
                </button>
              ) : (
                <CreateOrderLink />
              )
            }
          />
        )}
      </section>
    </>
  );
}
