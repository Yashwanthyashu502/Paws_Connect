import { createContext, useContext, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiClientError, type AuthUser } from './api';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  refetchMe: () => Promise<void>;
  setUserCache: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        const res = await api.getMe();
        return res.user;
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          return null;
        }
        throw err;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const refetchMe = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: ['me'] });
  };

  const setUserCache = (user: AuthUser | null): void => {
    queryClient.setQueryData(['me'], user);
  };

  const logout = async (): Promise<void> => {
    await api.logout().catch(() => undefined);
    queryClient.setQueryData(['me'], null);
    queryClient.invalidateQueries();
  };

  return (
    <AuthContext.Provider
      value={{
        user: data ?? null,
        isLoading,
        refetchMe,
        setUserCache,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
