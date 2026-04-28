import { apiClient } from './client';
import { ARAUser } from '../types';

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: ARAUser;
}

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<LoginResponse>('/auth/login', { email, password }).then(r => r.data),

  logout: () => apiClient.post('/auth/logout'),

  me: () => apiClient.get<{ user: ARAUser }>('/auth/me').then(r => r.data),

  refresh: (refresh_token: string) =>
    apiClient.post<LoginResponse>('/auth/refresh', { refresh_token }).then(r => r.data),
};
