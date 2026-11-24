import { routes } from '../app/routes';
import { Link, useParams } from 'react-router-dom';
import { useStudio } from '../app/studio-context';
import { de } from '../content/de';
import { demoDe } from '../content/demo-de';
import { formatDate } from '../domain/format';
import { Icon } from '../components/Icon';
import { DeleteRecord } from '../components/DeleteRecord';
import {
  CreateOrderLink,
  EmptyState,
  MissingRecord,
  PageHeading,
} from '../components/ui';
import ui from '../components/ui.module.css';
import { OrderList } from '../features/orders/OrderList';
import styles from './pages.module.css';
export function CustomerDetail() {
  const { customerId } = useParams(),
    { snapshot, persistent } = useStudio(),
    customer = snapshot.customers.find((item) => item.id === customerId);
  if (!customer)
    return (
      <MissingRecord
        title={de.customers.notFound}
        body={de.customers.notFoundBody}
        to={routes.customers}
      />
    );
  const orders = snapshot.orders.filter(
    (item) => item.customerId === customer.id,
  );
  return (
    <>
      <Link to={routes.customers} className={ui.back}>
        <Icon name="back" size={17} />
        {de.customers.title}
      </Link>
      <PageHeading
        title={customer.displayName}
        intro={de.customers.count(orders.length)}
        eyebrow={de.customers.details}
        action={
          <div className={ui.actions}>
            <Link
              className={ui.secondary}
              to={routes.editCustomer(customer.id)}
            >
              <Icon name="edit" size={17} />
              {de.edit}
            </Link>
            <DeleteRecord key={customer.id} kind="customers" id={customer.id} />
          </div>
        }
      />
      <div className={styles.detailGrid}>
        <section className={ui.panel}>
          <div className={ui.panelHeader}>
            <h2>{de.customers.contact}</h2>
          </div>
          <dl className={styles.facts}>
            <div>
              <dt>{de.customers.name}</dt>
              <dd>{customer.displayName}</dd>
            </div>
            <div>
              <dt>{de.customers.email}</dt>
              <dd>{customer.email ?? de.customers.noContact}</dd>
            </div>
            <div>
              <dt>{de.orders.created}</dt>
              <dd>{formatDate(customer.createdAt)}</dd>
            </div>
          </dl>
        </section>
        <section className={ui.panel}>
          <div className={ui.panelHeader}>
            <h2>{de.customers.notes}</h2>
          </div>
          <p className={styles.description}>
            {customer.notes ?? de.customers.noNotes}
          </p>
        </section>
      </div>
      <section className={[ui.panel, styles.related].join(' ')}>
        <div className={ui.panelHeader}>
          <div>
            <h2>{de.customers.orders}</h2>
            <p>{de.customers.count(orders.length)}</p>
          </div>
          <CreateOrderLink customerId={customer.id} />
        </div>
        {orders.length ? (
          <OrderList orders={orders} />
        ) : (
          <EmptyState
            title={de.customers.noOrders}
            body={persistent ? demoDe.noRecordsBody : de.orders.noRecordsBody}
            action={<CreateOrderLink customerId={customer.id} />}
          />
        )}
      </section>
    </>
  );
}
