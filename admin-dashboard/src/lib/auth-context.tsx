'use client';

import React, { createContext, useContext } from 'react';
import { User } from '@/types/api';
import {
  apiClient,
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_USER_STORAGE_KEY,
} from './api-client';
import { QUERY_KEYS } from './query-keys';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  logout: () => {},
});

function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: QUERY_KEYS.AUTH_ME,
    initialData: () => getStoredUser() ?? undefined,
    queryFn: async () => {
      try {
        const res = await apiClient.get<User>('/auth/me');
        if (typeof window !== 'undefined' && res.data) {
          window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(res.data));
        }
        return res.data;
      } catch (err: any) {
        // If backend is temporarily unreachable (network error), keep cached user logged in
        if (!err.response) {
          const cached = getStoredUser();
          if (cached) return cached;
        }
        throw err;
      }
    },
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
        window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      }
      queryClient.setQueryData(QUERY_KEYS.AUTH_ME, null);
      router.push(ROUTES.LOGIN);
    }
  };

  return (
    <AuthContext.Provider value={{ user: user || null, isLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
