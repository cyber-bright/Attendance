import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiLogin, apiSignup, apiLogout, apiGetMe } from '../api/auth';
import { getToken, ApiError } from '../api/client';

export type Role = 'user' | 'owner';

// Note: there's no gymId here — auth-service has no concept of gyms, and an
// owner's gym has to be looked up separately (see hooks/useMyGym.ts), since
// one owner could in principle have zero or many gyms.
export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: Role;
};

type AuthContextType = {
  user: AuthUser | null;
  isLoading: boolean;      // true during a login/signup request
  isRestoring: boolean;    // true while checking for an existing session on app start
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string, role: Role) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRestoring, setIsRestoring] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // On app start, if a token was saved from a previous session, try to
  // restore it by asking the backend who the user is.
  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (token) {
        try {
          const me = await apiGetMe();
          setUser(me);
        } catch {
          // token expired/invalid — fall through to logged-out state
        }
      }
      setIsRestoring(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const { token, ...userData } = await apiLogin(email, password);
      setUser(userData);
      return true;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (name: string, email: string, password: string, role: Role) => {
    setIsLoading(true);
    setError(null);
    try {
      const { token, ...userData } = await apiSignup(name, email, password, role);
      setUser(userData);
      return true;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    // Was previously fire-and-forget (no await), the only unhandled async call
    // in this file — clearToken() failing silently would leave a stale token
    // in SecureStore while the UI already thinks the user is logged out.
    await apiLogout();
    setUser(null);
  };

  const clearError = () => setError(null);

  return (
    <AuthContext.Provider value={{ user, isLoading, isRestoring, error, login, signup, logout, clearError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
