import { apiClient } from './client';
import { Customer, Location } from '../types';

export const customersApi = {
  list: () => apiClient.get<{ data: Customer[] }>('/customers').then(r => r.data.data),
  get: (id: string) => apiClient.get<{ data: Customer }>(`/customers/${id}`).then(r => r.data.data),
  create: (payload: Partial<Customer>) => apiClient.post<{ data: Customer }>('/customers', payload).then(r => r.data.data),
  update: (id: string, payload: Partial<Customer>) => apiClient.put<{ data: Customer }>(`/customers/${id}`, payload).then(r => r.data.data),

  getLocations: (id: string) => apiClient.get<{ data: Location[] }>(`/customers/${id}/locations`).then(r => r.data.data),
  addLocation: (id: string, payload: Partial<Location>) => apiClient.post<{ data: Location }>(`/customers/${id}/locations`, payload).then(r => r.data.data),

  getSkus: (id: string) => apiClient.get(`/customers/${id}/skus`).then(r => r.data),
  bulkUploadSkus: (id: string, skus: unknown[]) => apiClient.post(`/customers/${id}/skus/bulk`, { skus }).then(r => r.data),

  getReps: (id: string) => apiClient.get(`/customers/${id}/reps`).then(r => r.data),
  addRep: (id: string, userId: string) => apiClient.post(`/customers/${id}/reps`, { user_id: userId }).then(r => r.data),
  removeRep: (id: string, repId: string) => apiClient.delete(`/customers/${id}/reps/${repId}`),
};
