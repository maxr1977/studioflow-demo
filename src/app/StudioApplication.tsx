import { routes } from './routes';
import { Link, Route, Routes } from 'react-router-dom';
import { de } from '../content/de';
import type { StudioDataSource } from '../domain/types';
import { EmptyState } from '../components/ui';
import ui from '../components/ui.module.css';
import { Dashboard } from '../pages/Dashboard';
import { Orders } from '../pages/Orders';
import { OrderDetail } from '../pages/OrderDetail';
import { Customers } from '../pages/Customers';
import { CustomerDetail } from '../pages/CustomerDetail';
import { CustomerFormPage, OrderFormPage } from '../features/forms/Editors';
import { Shell } from './Shell';
import { StudioProvider } from './StudioProvider';
export function StudioApplication({
  source,
  initialNotice = '',
}: {
  source: StudioDataSource;
  initialNotice?: string;
}) {
  return (
    <StudioProvider source={source} initialNotice={initialNotice}>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/new" element={<OrderFormPage />} />
          <Route path="orders/:orderId" element={<OrderDetail />} />
          <Route path="orders/:orderId/edit" element={<OrderFormPage />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/new" element={<CustomerFormPage />} />
          <Route path="customers/:customerId" element={<CustomerDetail />} />
          <Route
            path="customers/:customerId/edit"
            element={<CustomerFormPage />}
          />
          <Route
            path="*"
            element={
              <EmptyState
                headingLevel={1}
                title={de.notFound.title}
                body={de.notFound.body}
                action={
                  <Link className={ui.primary} to={routes.dashboard}>
                    {de.notFound.action}
                  </Link>
                }
              />
            }
          />
        </Route>
      </Routes>
    </StudioProvider>
  );
}
