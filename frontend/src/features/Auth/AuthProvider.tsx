import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useSyncExternalStore } from 'react';
import { sessionStore } from '../../api/session';
import type { AuthSession, AuthUser } from '../../api/session';

type AuthContextValue = {
  user: AuthUser | undefined;
  isAuthenticated: boolean;
  logIn: (session: AuthSession) => void;
  logOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const queryClient = useQueryClient();
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.get
  );

  const value: AuthContextValue = {
    user: session?.user,
    isAuthenticated: session !== undefined,
    logIn: sessionStore.set,
    logOut: () => {
      sessionStore.clear();
      queryClient.clear();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
