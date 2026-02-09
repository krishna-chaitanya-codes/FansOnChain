/**
 * ============================================
 * API MODULE - CENTRAL EXPORT
 * ============================================
 * Single entry point for ALL API-related imports
 * Includes both regular user API and admin API
 * 
 * Usage Examples:
 * 
 * Regular API:
 * import { api } from '@/app/api';
 * await api.login({ email, password });
 * await api.getAgentOverview();
 * 
 * Admin API:
 * import { api } from '@/app/api';
 * const adminApi = api.admin;
 * await adminApi.getDashboard();
 * await adminApi.getPlatformFee();
 * 
 * Routes:
 * import { API_ROUTES } from '@/app/api';
 * const url = API_ROUTES.ADMIN.DASHBOARD;
 */

export { api, apiCall, getAuthHeaders, saveToken, getUserRole, getLoginType, clearAuth } from './services';
export { API_ROUTES, BASE_API_URL, isProduction, isDevelopment } from './routes';

// Default export
export { api as default } from './services';

