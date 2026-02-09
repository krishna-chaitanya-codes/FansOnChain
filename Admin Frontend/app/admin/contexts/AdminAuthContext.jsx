'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  gettoken,
  savetoken,
  removetoken,
  decodeToken,
  getUserInfo,
  getUserRole,
  isAdmin,
  isSubAdmin,
  isAuthenticated,
  hasPermission
} from '../utils/auth';
import { api } from '@/app/api';

const AdminAuthContext = createContext();

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check if user is authenticated on mount
    const checkAuth = () => {
      if (isAuthenticated()) {
        const userInfo = getUserInfo();
        const userRole = getUserRole();
        setUser(userInfo);
        setRole(userRole);
      } else {
        setUser(null);
        setRole(null);
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    try {
      // Use the admin-specific login endpoint
      const response = await api.login({ 
        email, 
        password
      });
      const { accessToken, token, userRole, ...userData } = response;
      
      // Handle both 'token' and 'accessToken' from backend
      const authToken = accessToken || token;
      
      if (!authToken) {
        throw new Error('No token received from server');
      }
      
      if (!userRole) {
        throw new Error('User role not found in response');
      }
      
      // Save token and userRole to sessionStorage
      savetoken(authToken);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('userRole', userRole);
      }
      
      const userInfo = getUserInfo();
      const storedUserRole = getUserRole();
      
      setUser(userInfo);
      setRole(storedUserRole);
      
      return { success: true, data: userData };
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        error: error.response?.data?.message || error.message || 'Login failed'
      };
    }
  };

  const logout = () => {
    removetoken();
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('userRole');
    }
    api.logout();
    setUser(null);
    setRole(null);
    router.push('/admin/login');
  };

  const value = {
    user,
    role,
    loading,
    login,
    logout,
    isAuthenticated: !!user && !!role,
    isAdmin: role?.toLowerCase() === 'admin',
    isSubAdmin: role?.toLowerCase() === 'sub_admin' || role?.toLowerCase() === 'subadmin',
    hasPermission
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}

