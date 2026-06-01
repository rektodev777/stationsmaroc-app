import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getCurrentUser, isLoggedIn, loginUser, logoutUser as doLogout } from '../services/authService';

export type User = {
  id: number;
  name: string;
  email: string;
  roles: string[];
  permissions?: string[];
} | null;

type AuthContextType = {
  user: User;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ token: string; user: User }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (...roles: string[]) => boolean;
  hasPermission: (permission: string) => boolean;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const getUserRoles = useCallback((u: User): string[] => {
    if (!u?.roles) return [];
    return Array.isArray(u.roles) ? u.roles : [u.roles];
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const loggedIn = await isLoggedIn();
        if (loggedIn) {
          const u = await getCurrentUser();
          setUser(u);
          setIsAuthenticated(true);
        }
      } catch (e) {
        console.error('Auth init error:', e);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginUser(email, password);
    setUser(result.user);
    setIsAuthenticated(true);
    return result;
  }, []);

  const logout = useCallback(async () => {
    await doLogout();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const u = await getCurrentUser();
    setUser(u);
  }, []);

  const hasRole = useCallback((...roles: string[]) => {
    const ur = getUserRoles(user);
    return roles.some(r => ur.includes(r));
  }, [user, getUserRoles]);

  const hasPermission = useCallback((permission: string) => {
    if (!user?.permissions) return false;
    if (user.permissions.includes('all')) return true;
    if (user.permissions.includes(permission)) return true;

    const candidates = [`${permission}.index`];

    if (permission === 'payments') {
      candidates.push('purchase-payments', 'purchase-payments.index');
    }

    return candidates.some(n => user.permissions.includes(n));
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, isAuthenticated, login, logout, refreshUser, hasRole, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
