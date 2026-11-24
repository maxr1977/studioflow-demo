import { de } from '../content/de';
import { boundaryDe } from '../content/demo-errors-de';
import { dateInputValue, deadlineFromDate } from './format';
import { allowedStatuses } from './selectors';
import {
  services,
  statuses,
  type Customer,
  type CustomerInput,
  type OrderInput,
  type OrderStatus,
} from './types';
export interface OrderFields {
  title: string;
  customerId: string;
  service: string;
  status: string;
  price: string;
  dueDate: string;
  description: string;
}
export type FieldErrors = Record<string, string>;
export function validateOrder(
  fields: OrderFields,
  customers: Customer[],
  current?: OrderStatus,
): { errors: FieldErrors; value?: OrderInput } {
  const errors: FieldErrors = {},
    title = fields.title.trim();
  if (title.length < 3 || title.length > 120)
    errors['title'] = de.validation.title;
  if (!customers.some((c) => c.id === fields.customerId))
    errors['customerId'] = de.validation.customer;
  const service = services.find((s) => s === fields.service);
  if (!service) errors['service'] = de.validation.service;
  const status = statuses.find((s) => s === fields.status);
  if (
    !status ||
    !(current ? allowedStatuses(current).includes(status) : status === 'new')
  )
    errors['status'] = de.validation.status;
  let priceCents: number | null = null;
  const price = fields.price.trim();
  if (price) {
    if (!/^\d{1,6}([,.]\d{1,2})?$/.test(price))
      errors['price'] = price.startsWith('-')
        ? de.validation.negative
        : de.validation.amount;
    else {
      const [whole = '0', fraction = ''] = price.replace(',', '.').split('.');
      priceCents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    }
  }
  const dueAt = fields.dueDate ? deadlineFromDate(fields.dueDate) : null;
  if (fields.dueDate && !dueAt) errors['dueDate'] = de.validation.date;
  const description = fields.description.trim();
  if (description.length > 2000)
    errors['description'] = de.validation.description;
  if (Object.keys(errors).length || !service || !status) return { errors };
  return {
    errors,
    value: {
      title,
      customerId: fields.customerId,
      service,
      status,
      priceCents,
      currency: 'EUR',
      dueAt,
      description: description || null,
    },
  };
}
export interface CustomerFields {
  displayName: string;
  email: string;
  notes: string;
}
export function validateCustomer(fields: CustomerFields): {
  errors: FieldErrors;
  value?: CustomerInput;
} {
  const errors: FieldErrors = {},
    displayName = fields.displayName.trim(),
    email = fields.email.trim(),
    notes = fields.notes.trim();
  if (displayName.length < 2 || displayName.length > 100)
    errors['displayName'] = de.validation.name;
  if (email && (email.length > 254 || !isValidEmail(email)))
    errors['email'] = de.validation.email;
  if (notes.length > 1000) errors['notes'] = de.validation.notes;
  if (Object.keys(errors).length) return { errors };
  return {
    errors,
    value: {
      displayName,
      email: email || null,
      phone: null,
      notes: notes || null,
    },
  };
}

// Practical email syntax validation; no domain allowlist or network lookup.
function isValidEmail(value: string): boolean {
  const [local, domain, extra] = value.split('@');
  if (!local || !domain || extra !== undefined || local.length > 64)
    return false;
  if (!/^[a-z\d!#$%&'*+/=?^_`{|}~.-]+$/i.test(local)) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..'))
    return false;
  const labels = domain.split('.');
  return (
    labels.length >= 2 &&
    labels.every(
      (label) =>
        label.length <= 63 && /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(label),
    )
  );
}

type ValidationResult<T> = { errors: FieldErrors; value?: T };

function inputRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function inputText(
  record: Record<string, unknown>,
  key: string,
  errors: FieldErrors,
  nullable = false,
): string {
  const value = record[key];
  if (nullable && value === null) return '';
  if (typeof value !== 'string') {
    errors[key] = boundaryDe.field;
    return '';
  }
  return value;
}

export function validateCustomerInput(
  input: unknown,
): ValidationResult<CustomerInput> {
  const record = inputRecord(input);
  if (!record) return { errors: { input: boundaryDe.input } };
  const shapeErrors: FieldErrors = {};
  const result = validateCustomer({
    displayName: inputText(record, 'displayName', shapeErrors),
    email: inputText(record, 'email', shapeErrors, true),
    notes: inputText(record, 'notes', shapeErrors, true),
  });
  const phone = inputText(record, 'phone', shapeErrors, true).trim();
  if (phone.length > 50) shapeErrors['phone'] = boundaryDe.phone;
  const errors = { ...result.errors, ...shapeErrors };
  if (!result.value || Object.keys(errors).length) return { errors };
  return { errors, value: { ...result.value, phone: phone || null } };
}

export function validateOrderInput(
  input: unknown,
  customers: Customer[],
  current?: OrderStatus,
): ValidationResult<OrderInput> {
  const record = inputRecord(input);
  if (!record) return { errors: { input: boundaryDe.input } };
  const shapeErrors: FieldErrors = {};
  const cents = record['priceCents'];
  let price = '';
  if (cents !== null) {
    if (
      typeof cents !== 'number' ||
      !Number.isSafeInteger(cents) ||
      cents < 0 ||
      cents > 99_999_999
    )
      shapeErrors['price'] = de.validation.amount;
    else
      price = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
  }
  let dueAt: string | null = null;
  let dueDate = '';
  const rawDue = record['dueAt'];
  if (rawDue !== null) {
    const parsed =
      typeof rawDue === 'string' ? new Date(rawDue) : new Date(NaN);
    if (
      typeof rawDue !== 'string' ||
      !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString() !== rawDue
    )
      shapeErrors['dueDate'] = de.validation.date;
    else {
      dueAt = rawDue;
      dueDate = dateInputValue(rawDue);
    }
  }
  if (record['currency'] !== 'EUR')
    shapeErrors['currency'] = boundaryDe.currency;
  const result = validateOrder(
    {
      title: inputText(record, 'title', shapeErrors),
      customerId: inputText(record, 'customerId', shapeErrors),
      service: inputText(record, 'service', shapeErrors),
      status: inputText(record, 'status', shapeErrors),
      description: inputText(record, 'description', shapeErrors, true),
      price,
      dueDate,
    },
    customers,
    current,
  );
  const errors = { ...result.errors, ...shapeErrors };
  if (!result.value || Object.keys(errors).length) return { errors };
  return { errors, value: { ...result.value, dueAt } };
}
