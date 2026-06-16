import { useState, useEffect, createContext, useContext, type ReactNode } from 'react';
import { authApi } from '../services/api';
import type { User } from '../types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Try to restore session from the httpOnly cookie the backend set
    authApi.getCurrentUser()
      .then((response) => {
        if (response.success) setUser(response.data);
      })
      .catch(() => {
        // No valid session — that's fine, stay logged out
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const response = await authApi.login(email, password);
    if (response.success) {
      setUser(response.data.user);
    } else {
      throw new Error((response as any).message || 'Login fehlgeschlagen');
    }
  };

  const register = async (email: string, password: string, name: string) => {
    const response = await authApi.register(email, password, name);
    if (response.success) {
      setUser(response.data.user);
    } else {
      throw new Error((response as any).message || 'Registrierung fehlgeschlagen');
    }
  };

  const logout = async () => {
    await authApi.logout().catch(() => {});
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
