'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getUserRole, clearAuth } from '@/app/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check if user is authenticated on mount
    const checkAuth = () => {
      const token = sessionStorage.getItem('token');
      const userRole = getUserRole();

      if (token && userRole) {
        const email = sessionStorage.getItem('userEmail') || '';
        setUser({ email, token });
        setRole(userRole);
      }
      
      setLoading(false);
    };

    checkAuth();
  }, []);

  const login = (email, token, userRole) => {
    sessionStorage.setItem('userEmail', email);
    setUser({ email, token });
    setRole(userRole);
  };

  const logout = () => {
    clearAuth();
    sessionStorage.removeItem('userEmail');
    setUser(null);
    setRole(null);
    router.push('/');
  };

  const value = {
    user,
    role,
    loading,
    login,
    logout,
    isAuthenticated: !!user,
    isAdmin: role === 'Admin',
    isSubadmin: role === 'Subadmin',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}


