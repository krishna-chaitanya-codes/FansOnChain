/**
 * Authentication utilities
 * Functions to check authentication state and handle redirects
 */

import { cookieUtils } from '../cookies';

/**
 * Get token from cookies
 * @returns {string|null} Authentication token
 */
export const getToken = () => {
  if (typeof window === 'undefined') return null;
  return cookieUtils.getAccessToken() || null;
};

/**
 * Check if user is authenticated
 * @returns {boolean} True if token exists
 */
export const isAuthenticated = () => {
  return !!getToken();
};

/**
 * Check if a route is public (allowed without authentication)
 * @param {string} pathname - Current pathname
 * @returns {boolean} True if route is public
 */
export const isPublicRoute = (pathname) => {
  const publicRoutes = ['/', '/sign-in', '/sign-up', '/forgot-password'];
  return publicRoutes.includes(pathname) || pathname.startsWith('/api/') || pathname.startsWith('/legal/');
};

/**
 * Get redirect path based on user role
 * Extracts role from JWT token in cookie
 * @returns {string} Redirect path
 */
export const getDashboardPath = () => {
  if (typeof window === 'undefined') return '/fan/dashboard';
  
  const token = cookieUtils.getAccessToken();
  if (!token) return '/fan/dashboard';
  
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    const userRole = payload.role;
    
    if (userRole === 'creator') {
      return '/creator/overview';
    }
  } catch (e) {
    // If token decoding fails, default to fan dashboard
  }
  
  return '/fan/dashboard';
};

