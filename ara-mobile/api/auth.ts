import { apiClient } from './client';
import { ARAUser } from '../types';

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: ARAUser;
}

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<LoginResponse>('/auth/login', { email, password }).then(r => r.data),

  me: (token: string) =>
    apiClient.get<{ user: ARAUser }>('/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    }).then(r => r.data),

  logout: () => apiClient.post('/auth/logout'),
};
