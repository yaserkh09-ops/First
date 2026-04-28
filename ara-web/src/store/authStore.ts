import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ARAUser, AuthState } from '../types';
import { authApi } from '../api/auth';

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      refreshToken: null,
      isLoading: false,

      setAuth: (user: ARAUser, token: string, refreshToken: string) => {
        localStorage.setItem('ara_token', token);
        localStorage.setItem('ara_refresh_token', refreshToken);
        set({ user, token, refreshToken });
      },

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          const { user, access_token, refresh_token } = await authApi.login(email, password);
          localStorage.setItem('ara_token', access_token);
          localStorage.setItem('ara_refresh_token', refresh_token);
          set({ user, token: access_token, refreshToken: refresh_token, isLoading: false });
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      logout: async () => {
        try { await authApi.logout(); } catch { /* ignore */ }
        localStorage.removeItem('ara_token');
        localStorage.removeItem('ara_refresh_token');
        set({ user: null, token: null, refreshToken: null });
      },
    }),
    {
      name: 'ara-auth',
      partialize: (state) => ({ user: state.user, token: state.token, refreshToken: state.refreshToken }),
    }
  )
);
