import { apiClient } from './client';
import { InventorySnapshot, Alert } from '../types';

export const inventoryApi = {
  list: (params?: { customer_id?: string; status?: string }) =>
    apiClient.get<{ data: InventorySnapshot[] }>('/inventory', { params }).then(r => r.data.data),

  byCustomer: (id: string) =>
    apiClient.get<{ data: InventorySnapshot[] }>(`/inventory/customer/${id}`).then(r => r.data.data),

  alerts: () =>
    apiClient.get<{ data: Alert[] }>('/inventory/alerts').then(r => r.data.data),
};
