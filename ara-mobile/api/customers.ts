import { apiClient } from './client';
import { Customer } from '../types';

export const customersApi = {
  list: () => apiClient.get<{ data: Customer[] }>('/customers').then(r => r.data.data),
  get: (id: string) => apiClient.get<{ data: Customer }>(`/customers/${id}`).then(r => r.data.data),
};
