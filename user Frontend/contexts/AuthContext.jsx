'use client';

/**
 * ============================================
 * AUTH CONTEXT
 * ============================================
 * Manages authentication state and provides auth methods
 * Handles auto-login on app load
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { cookieUtils } from '@/lib/cookies';

// Helper to decode JWT (no verification needed, just parsing)
function decodeJWT(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  /**
   * Check if user is authenticated (auto-login)
   * Called on app load and after login
   */
  const checkAuth = async () => {
    try {
      const token = cookieUtils.getAccessToken();

      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      // Verify token by calling /user/me
      // This endpoint requires authentication and will return 401 if session is invalid
      const userData = await api.getUserMe();
      setUser(userData);
    } catch (error) {
      // 401 or other error - clear auth
      // The API client already handles 401 by clearing cookies and redirecting
      cookieUtils.clearAll();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Login user
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {string} role - User role ('fan' or 'creator')
   * @returns {Promise<Object>} Login response with accessToken, message, warning, previousDeviceName
   */
  const login = async (email, password, role) => {
    // Call login API (stores token in cookie, returns full response including warning)
    const response = await api.login({ email, password, role });
    
    // After login, fetch user data to populate user state
    await checkAuth();
    
    // Return full response including warning and previousDeviceName
    return response;
  };

  /**
   * Logout user
   * Clears cookies and redirects to login
   */
  const logout = async () => {
    await api.logout();
    setUser(null);
    // Redirect is handled in api.logout
  };

  // Check auth on mount (auto-login)
  useEffect(() => {
    checkAuth();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to use auth context
 * @returns {Object} Auth context value
 * @throws {Error} If used outside AuthProvider
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

