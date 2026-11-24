import { routes } from '../app/routes';
import { Link, useSearchParams } from 'react-router-dom';
import { useStudio } from '../app/studio-context';
import { de } from '../content/de';
import { demoDe } from '../content/demo-de';
import { filterCustomers, parseCustomerQuery } from '../domain/selectors';
import { Icon } from '../components/Icon';
import { CreateCustomerLink, EmptyState, PageHeading } from '../components/ui';
import ui from '../components/ui.module.css';
import styles from './pages.module.css';
export function Customers() {
  const { snapshot } = useStudio(),
    [params, setParams] = useSearchParams(),
    query = parseCustomerQuery(params);
  const customers = filterCustomers(snapshot, query);
  function set(key: string, value: string, replace = false) {
    const next = new URLSearchParams(params);
    if (
      !value ||
      (key === 'orders' && value === 'all') ||
      (key === 'sort' && value === 'nameAsc')
    )
      next.delete(key);
    else next.set(key, value);
    setParams(next, { replace });
  }
  return (
    <>
      <PageHeading
        title={de.customers.title}
        intro={de.customers.intro}
        action={<CreateCustomerLink />}
      />
      <div className={styles.customerToolbar}>
        <div className={styles.search}>
          <label className="sr-only" htmlFor="customer-search">
            {de.customers.search}
          </label>
          <Icon name="search" size={18} />
          <input
            id="customer-search"
            type="search"
            maxLength={120}
            placeholder={de.customers.placeholder}
            value={query.q}
            onChange={(event) => set('q', event.target.value, true)}
          />
        </div>
        <div className={styles.selectControl}>
          <label htmlFor="customer-sort">{demoDe.customerSort}</label>
          <select
            id="customer-sort"
            value={query.sort}
            onChange={(event) => set('sort', event.target.value)}
          >
            <option value="nameAsc">{demoDe.nameAsc}</option>
            <option value="nameDesc">{demoDe.nameDesc}</option>
          </select>
        </div>
        <div className={styles.selectControl}>
          <label htmlFor="customer-filter">{demoDe.customerFilter}</label>
          <select
            id="customer-filter"
            value={query.orders}
            onChange={(event) => set('orders', event.target.value)}
          >
            <option value="all">{demoDe.allCustomers}</option>
            <option value="open">{demoDe.openCustomers}</option>
            <option value="none">{demoDe.noOrders}</option>
          </select>
        </div>
        <span className={ui.hint} role="status">
          {de.customers.result(customers.length, snapshot.customers.length)}
        </span>
      </div>
      {customers.length ? (
        <div className={styles.customerGrid}>
          {customers.map((customer) => {
            const orders = snapshot.orders.filter(
              (order) => order.customerId === customer.id,
            );
            return (
              <article
                key={customer.id}
                className={[ui.panel, styles.customerCard].join(' ')}
              >
                <div className={styles.customerCardHeading}>
                  <span className={styles.customerAvatar} aria-hidden="true">
                    {customer.displayName
                      .replace('Demo-Kunde ', '')
                      .slice(0, 2)}
                  </span>
                  <div>
                    <h2>
                      <Link to={routes.customer(customer.id)}>
                        {customer.displayName}
                      </Link>
                    </h2>
                    <p>{customer.email ?? de.customers.noContact}</p>
                  </div>
                </div>
                <div className={styles.customerStats}>
                  <div>
                    <strong>{orders.length}</strong>
                    <span>{de.orders.title}</span>
                  </div>
                  <div>
                    <strong>
                      {
                        orders.filter((order) => order.status !== 'completed')
                          .length
                      }
                    </strong>
                    <span>{de.customers.openOrders}</span>
                  </div>
                </div>
                <Link
                  to={routes.customer(customer.id)}
                  className={styles.panelFooter}
                >
                  {de.customers.details}
                  <Icon name="arrow" size={16} />
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title={
            snapshot.customers.length
              ? de.customers.emptyTitle
              : de.customers.noRecords
          }
          body={
            snapshot.customers.length
              ? de.customers.emptyBody
              : de.customers.noRecordsBody
          }
          action={
            snapshot.customers.length ? (
              <button
                type="button"
                className={ui.secondary}
                onClick={() => setParams({})}
              >
                {de.orders.reset}
              </button>
            ) : (
              <CreateCustomerLink />
            )
          }
        />
      )}
    </>
  );
}
