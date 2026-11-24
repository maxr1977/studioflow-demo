import { useDemoFormChanges } from '../../app/use-demo-form-changes';
import { routes } from '../../app/routes';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { useStudio } from '../../app/studio-context';
import { de } from '../../content/de';
import {
  demoDe,
  demoErrorMessage,
  demoFieldErrors,
  requiresReadRefresh,
} from '../../content/demo-de';

import { serviceLabels, statusLabels } from '../../content/labels';
import { dateInputValue } from '../../domain/format';
import { allowedStatuses } from '../../domain/selectors';
import { services, type Customer, type Order } from '../../domain/types';
import {
  validateCustomer,
  validateOrder,
  type CustomerFields,
  type FieldErrors,
  type OrderFields,
} from '../../domain/validation';
import { Icon } from '../../components/Icon';
import {
  CreateCustomerLink,
  EmptyState,
  MissingRecord,
  PageHeading,
} from '../../components/ui';
import ui from '../../components/ui.module.css';
import styles from './forms.module.css';
function Field({
  name,
  label,
  required = false,
  error,
  hint,
  children,
}: {
  name: string;
  label: string;
  required?: boolean;
  error?: string | undefined;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={name}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && (
        <p className={styles.hint} id={name + '-hint'}>
          {hint}
        </p>
      )}
      {error && (
        <p className={styles.error} id={name + '-error'}>
          {error}
        </p>
      )}
    </div>
  );
}
function FormErrors({ errors }: { errors: FieldErrors }) {
  return Object.keys(errors).length ? (
    <div role="alert" className={styles.errorSummary}>
      <strong>{de.validation.summary}</strong>
      <ul>
        {Object.entries(errors).map(([name, message]) => (
          <li key={name}>
            <a
              href={'#' + name}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(name)?.focus();
              }}
            >
              {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  ) : null;
}
function useFormErrors() {
  const [errors, setErrors] = useState<FieldErrors>({}),
    form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (Object.keys(errors).length)
      form.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
  }, [errors]);
  function control(name: string, hint = false) {
    return {
      id: name,
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby':
        [hint ? name + '-hint' : '', errors[name] ? name + '-error' : '']
          .filter(Boolean)
          .join(' ') || undefined,
    };
  }
  const [pending, setPending] = useState(false),
    [submitError, setSubmitError] = useState(''),
    [blocked, setBlocked] = useState(false);
  const busy = useRef(false),
    active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function submit<T>(
    action: () => Promise<T>,
    onSuccess: (value: T) => void,
  ) {
    if (busy.current || blocked) return;
    busy.current = true;
    setPending(true);
    setSubmitError('');
    try {
      const result = await action();
      if (active.current) onSuccess(result);
    } catch (error) {
      if (!active.current) return;
      setSubmitError(demoErrorMessage(error));
      setErrors(demoFieldErrors(error));
      setBlocked(requiresReadRefresh(error));
    } finally {
      busy.current = false;
      if (active.current) setPending(false);
    }
  }
  return {
    errors,
    setErrors,
    form,
    control,
    pending,
    submitError,
    blocked,
    submit,
  };
}
function SubmissionError({ message }: { message: string }) {
  const { retry } = useStudio();
  return (
    <div role="alert" className={styles.errorSummary}>
      <p>{message}</p>
      <button className={ui.secondary} type="button" onClick={retry}>
        {demoDe.refreshForm}
      </button>
    </div>
  );
}
function SessionNotice() {
  const { sessionNote } = useStudio();
  return (
    <div className={styles.session}>
      <Icon name="review" size={18} />
      <p>{sessionNote}</p>
    </div>
  );
}
export function OrderFormPage() {
  const { orderId } = useParams(),
    [params] = useSearchParams(),
    { snapshot, persistent } = useStudio();
  const order = snapshot.orders.find((item) => item.id === orderId);
  if (orderId && !order)
    return (
      <MissingRecord
        title={de.orders.notFound}
        body={persistent ? demoDe.missingOrder : de.orders.notFoundBody}
        to={routes.orders}
      />
    );
  if (!snapshot.customers.length)
    return (
      <EmptyState
        title={de.orders.noCustomers}
        body={de.customers.noRecordsBody}
        action={<CreateCustomerLink />}
      />
    );
  const customerId = snapshot.customers.some(
    (item) => item.id === params.get('customer'),
  )
    ? (params.get('customer') ?? '')
    : '';
  return (
    <OrderEditor
      key={order?.id ?? customerId}
      order={order}
      customerId={customerId}
    />
  );
}
function OrderEditor({
  order,
  customerId,
}: {
  order: Order | undefined;
  customerId: string;
}) {
  const { snapshot, saveOrder, persistent } = useStudio(),
    navigate = useNavigate(),
    {
      errors,
      setErrors,
      form,
      control,
      pending,
      submitError,
      blocked,
      submit,
    } = useFormErrors();
  const [fields, setFields] = useState<OrderFields>({
    title: order?.title ?? '',
    customerId: order?.customerId ?? customerId,
    service: order?.service ?? '',
    status: order?.status ?? 'new',
    price:
      order?.priceCents == null
        ? ''
        : (order.priceCents / 100).toFixed(2).replace('.', ','),
    dueDate: order?.dueAt ? dateInputValue(order.dueAt) : '',
    description: order?.description ?? '',
  });
  useDemoFormChanges(fields);
  const back = order ? routes.order(order.id) : routes.orders;
  const update = (name: keyof OrderFields, value: string) =>
    setFields((previous) => ({ ...previous, [name]: value }));
  return (
    <>
      <Link to={back} className={ui.back}>
        <Icon name="back" size={17} />
        {de.orders.title}
      </Link>
      <PageHeading
        title={order ? de.orders.editTitle : de.orders.newTitle}
        intro={de.orders.formIntro}
      />
      <div className={styles.formLayout}>
        <form
          ref={form}
          className={styles.form}
          noValidate
          aria-busy={pending}
          onSubmit={(event) => {
            event.preventDefault();
            const result = validateOrder(
              fields,
              snapshot.customers,
              order?.status,
            );
            setErrors(result.errors);
            if (result.value) {
              const value = result.value;
              void submit(
                () => saveOrder(value, order?.id),
                (id) => {
                  void navigate(routes.order(id));
                },
              );
            }
          }}
        >
          <SessionNotice />
          <p className={styles.required}>{de.required}</p>
          <FormErrors errors={errors} />
          {submitError && <SubmissionError message={submitError} />}
          <Field
            name="title"
            label={de.orders.titleLabel}
            required
            error={errors['title']}
          >
            <input
              disabled={pending}
              {...control('title')}
              required
              maxLength={120}
              placeholder={de.orders.titlePlaceholder}
              value={fields.title}
              onChange={(event) => update('title', event.target.value)}
            />
          </Field>
          <div className={styles.twoColumns}>
            <Field
              name="customerId"
              label={de.orders.customer}
              required
              error={errors['customerId']}
            >
              <select
                disabled={pending}
                {...control('customerId')}
                required
                value={fields.customerId}
                onChange={(event) => update('customerId', event.target.value)}
              >
                <option value="">{de.orders.selectCustomer}</option>
                {snapshot.customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.displayName}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              name="service"
              label={de.orders.service}
              required
              error={errors['service']}
            >
              <select
                disabled={pending}
                {...control('service')}
                required
                value={fields.service}
                onChange={(event) => update('service', event.target.value)}
              >
                <option value="">{de.orders.selectService}</option>
                {services.map((service) => (
                  <option key={service} value={service}>
                    {serviceLabels[service]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className={styles.twoColumns}>
            <Field
              name="dueDate"
              label={de.orders.due}
              hint={de.orders.dateHint}
              error={errors['dueDate']}
            >
              <input
                disabled={pending}
                {...control('dueDate', true)}
                type="date"
                min="1900-01-01"
                max="2100-12-31"
                value={fields.dueDate}
                onChange={(event) => update('dueDate', event.target.value)}
              />
            </Field>
            <Field
              name="price"
              label={de.orders.amount}
              hint={de.orders.amountHint}
              error={errors['price']}
            >
              <input
                disabled={pending}
                {...control('price', true)}
                type="text"
                inputMode="decimal"
                maxLength={10}
                placeholder="149,00"
                value={fields.price}
                onChange={(event) => update('price', event.target.value)}
              />
            </Field>
          </div>
          <Field
            name="status"
            label={de.orders.status}
            hint={de.orders.statusHint}
            error={errors['status']}
          >
            <select
              disabled={pending}
              {...control('status', true)}
              value={fields.status}
              onChange={(event) => update('status', event.target.value)}
            >
              {(order ? allowedStatuses(order.status) : (['new'] as const)).map(
                (status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ),
              )}
            </select>
          </Field>
          <Field
            name="description"
            label={de.orders.description}
            hint={de.orders.descriptionHint}
            error={errors['description']}
          >
            <textarea
              disabled={pending}
              {...control('description', true)}
              rows={5}
              maxLength={2000}
              value={fields.description}
              onChange={(event) => update('description', event.target.value)}
            />
          </Field>
          <div className={styles.actions}>
            <Link className={ui.secondary} to={back}>
              {de.cancel}
            </Link>
            <button
              type="submit"
              className={ui.primary}
              disabled={pending || blocked}
            >
              <Icon name="check" size={17} />
              {pending ? demoDe.saving : persistent ? demoDe.save : de.save}
            </button>
          </div>
        </form>
        <aside className={styles.help}>
          <span className={styles.helpIcon}>
            <Icon name="orders" size={24} />
          </span>
          <h2>{de.orders.detail}</h2>
          <p>{de.orders.formIntro}</p>
        </aside>
      </div>
    </>
  );
}
export function CustomerFormPage() {
  const { customerId } = useParams(),
    { snapshot } = useStudio(),
    customer = snapshot.customers.find((item) => item.id === customerId);
  if (customerId && !customer)
    return (
      <MissingRecord
        title={de.customers.notFound}
        body={de.customers.notFoundBody}
        to={routes.customers}
      />
    );
  return <CustomerEditor key={customer?.id ?? 'new'} customer={customer} />;
}
function CustomerEditor({ customer }: { customer: Customer | undefined }) {
  const { saveCustomer, persistent } = useStudio(),
    navigate = useNavigate(),
    {
      errors,
      setErrors,
      form,
      control,
      pending,
      submitError,
      blocked,
      submit,
    } = useFormErrors();
  const [fields, setFields] = useState<CustomerFields>({
    displayName: customer?.displayName ?? '',
    email: customer?.email ?? '',
    notes: customer?.notes ?? '',
  });
  useDemoFormChanges(fields);
  const back = customer ? routes.customer(customer.id) : routes.customers;
  const update = (name: keyof CustomerFields, value: string) =>
    setFields((previous) => ({ ...previous, [name]: value }));
  return (
    <>
      <Link to={back} className={ui.back}>
        <Icon name="back" size={17} />
        {de.customers.title}
      </Link>
      <PageHeading
        title={customer ? de.customers.editTitle : de.customers.newTitle}
        intro={de.customers.formIntro}
      />
      <div className={styles.formLayout}>
        <form
          ref={form}
          className={styles.form}
          noValidate
          aria-busy={pending}
          onSubmit={(event) => {
            event.preventDefault();
            const result = validateCustomer(fields);
            setErrors(result.errors);
            if (result.value) {
              const value = { ...result.value, phone: customer?.phone ?? null };
              void submit(
                () => saveCustomer(value, customer?.id),
                (id) => {
                  void navigate(routes.customer(id));
                },
              );
            }
          }}
        >
          <SessionNotice />
          <p className={styles.required}>{de.required}</p>
          <FormErrors errors={errors} />
          {submitError && <SubmissionError message={submitError} />}
          <Field
            name="displayName"
            label={de.customers.name}
            required
            error={errors['displayName']}
          >
            <input
              disabled={pending}
              {...control('displayName')}
              required
              maxLength={100}
              autoComplete="off"
              placeholder={de.customers.namePlaceholder}
              value={fields.displayName}
              onChange={(event) => update('displayName', event.target.value)}
            />
          </Field>
          <Field
            name="email"
            label={de.customers.email}
            hint={de.customers.emailHint}
            error={errors['email']}
          >
            <input
              disabled={pending}
              {...control('email', true)}
              type="email"
              autoComplete="off"
              maxLength={254}
              value={fields.email}
              onChange={(event) => update('email', event.target.value)}
            />
          </Field>
          <Field
            name="notes"
            label={de.customers.notes}
            hint={de.customers.notesHint}
            error={errors['notes']}
          >
            <textarea
              disabled={pending}
              {...control('notes', true)}
              rows={5}
              maxLength={1000}
              value={fields.notes}
              onChange={(event) => update('notes', event.target.value)}
            />
          </Field>
          <div className={styles.actions}>
            <Link className={ui.secondary} to={back}>
              {de.cancel}
            </Link>
            <button
              type="submit"
              className={ui.primary}
              disabled={pending || blocked}
            >
              <Icon name="check" size={17} />
              {pending ? demoDe.saving : persistent ? demoDe.save : de.save}
            </button>
          </div>
        </form>
        <aside className={styles.help}>
          <span className={styles.helpIcon}>
            <Icon name="customers" size={24} />
          </span>
          <h2>{de.customers.details}</h2>
          <p>{de.customers.formIntro}</p>
        </aside>
      </div>
    </>
  );
}
