import { createContext, useContext } from 'react';
import type {
  CustomerInput,
  OrderInput,
  StudioSnapshot,
} from '../domain/types';
export interface StudioStore {
  snapshot: StudioSnapshot;
  state: 'loading' | 'ready' | 'error';
  retry(this: void): void;
  notice: string;
  dismissNotice(this: void): void;
  persistent: boolean;
  sessionNote: string;
  errorMessage: string;
  saveOrder(this: void, value: OrderInput, id?: string): Promise<string>;
  saveCustomer(this: void, value: CustomerInput, id?: string): Promise<string>;
  deleteOrder(this: void, id: string): Promise<void>;
  deleteCustomer(this: void, id: string): Promise<void>;
}
export const StudioContext = createContext<StudioStore | null>(null);
export function useStudio() {
  const value = useContext(StudioContext);
  if (!value) throw new Error('StudioProvider is missing.');
  return value;
}
