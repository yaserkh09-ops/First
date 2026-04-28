import { apiClient } from './client';
import { Product } from '../types';

export const productsApi = {
  list: () => apiClient.get<{ data: Product[] }>('/products').then(r => r.data.data),
  get: (id: string) => apiClient.get<{ data: Product }>(`/products/${id}`).then(r => r.data.data),
  create: (payload: Partial<Product>) => apiClient.post<{ data: Product }>('/products', payload).then(r => r.data.data),
  update: (id: string, payload: Partial<Product>) => apiClient.put<{ data: Product }>(`/products/${id}`, payload).then(r => r.data.data),
  delete: (id: string) => apiClient.delete(`/products/${id}`),
  bulkCreate: (products: Partial<Product>[]) => apiClient.post('/products/bulk', { products }).then(r => r.data),
};
