import { apiClient } from './client';
import { InventorySnapshot, Alert } from '../types';

export const inventoryApi = {
  list: (params?: { customer_id?: string; status?: string }) =>
    apiClient.get<{ data: InventorySnapshot[] }>('/inventory', { params }).then(r => r.data.data),

  summary: () =>
    apiClient.get('/inventory/summary').then(r => r.data),

  byCustomer: (id: string) =>
    apiClient.get<{ data: InventorySnapshot[] }>(`/inventory/customer/${id}`).then(r => r.data.data),

  alerts: () =>
    apiClient.get<{ data: Alert[] }>('/inventory/alerts').then(r => r.data.data),

  upload: (customerId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    form.append('customer_id', customerId);
    return apiClient.post('/inventory/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data);
  },

  process: (customerId: string) =>
    apiClient.post('/inventory/process', { customer_id: customerId }).then(r => r.data),
};
