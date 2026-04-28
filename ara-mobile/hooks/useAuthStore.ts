import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { ARAUser } from '../types';
import { authApi } from '../api/auth';

interface AuthState {
  user: ARAUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loadStoredSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: false,

  loadStoredSession: async () => {
    try {
      const token = await SecureStore.getItemAsync('ara_token');
      if (token) {
        const { user } = await authApi.me(token);
        set({ user, token });
      }
    } catch {
      await SecureStore.deleteItemAsync('ara_token');
    }
  },

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const { user, access_token, refresh_token } = await authApi.login(email, password);
      await SecureStore.setItemAsync('ara_token', access_token);
      await SecureStore.setItemAsync('ara_refresh_token', refresh_token);
      set({ user, token: access_token, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    await SecureStore.deleteItemAsync('ara_token');
    await SecureStore.deleteItemAsync('ara_refresh_token');
    set({ user: null, token: null });
  },
}));
