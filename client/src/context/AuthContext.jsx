import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem('apexdrive_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const token = localStorage.getItem('apexdrive_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.data);
      localStorage.setItem('apexdrive_user', JSON.stringify(data.data));
    } catch {
      localStorage.removeItem('apexdrive_token');
      localStorage.removeItem('apexdrive_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('apexdrive_token', data.data.token);
    localStorage.setItem('apexdrive_user', JSON.stringify(data.data.user));
    setUser(data.data.user);
    return data.data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('apexdrive_token', data.data.token);
    localStorage.setItem('apexdrive_user', JSON.stringify(data.data.user));
    setUser(data.data.user);
    return data.data.user;
  };

  const logout = () => {
    localStorage.removeItem('apexdrive_token');
    localStorage.removeItem('apexdrive_user');
    setUser(null);
  };

  const getDashboardHome = (role = user?.role) => {
    if (role === 'ADMIN') return '/admin';
    if (role === 'MECHANIC') return '/mechanic';
    if (role === 'CUSTOMER') return '/customer';
    return '/login';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, getDashboardHome }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
