import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import {
  loginAccount,
  logoutAccount,
  registerAccount,
  setApiSessionToken,
} from '../services/api';
import type { AuthSession, AuthUser, SelfRegisterRole } from '../types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  expiresAt: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    role: SelfRegisterRole;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Keep session state strictly in React memory (never persisted to localStorage/sessionStorage).
  const [session, setSession] = useState<AuthSession | null>(null);

  const applySession = useCallback((nextSession: AuthSession | null) => {
    setApiSessionToken(nextSession?.token ?? null);
    setSession(nextSession);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const next = await loginAccount({ email, password });
      applySession(next);
      return next.user;
    },
    [applySession],
  );

  const register = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      role: SelfRegisterRole;
    }): Promise<AuthUser> => {
      const next = await registerAccount(input);
      applySession(next);
      return next.user;
    },
    [applySession],
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      if (session?.token) {
        await logoutAccount();
      }
    } catch {
      // Clear local session regardless so logout never leaves stale credentials in memory
    } finally {
      applySession(null);
    }
  }, [session?.token, applySession]);

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        expiresAt: session?.expiresAt ?? null,
        isAuthenticated: Boolean(session?.user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
