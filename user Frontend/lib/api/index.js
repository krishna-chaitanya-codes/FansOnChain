/**
 * ============================================
 * API MODULE - CENTRAL EXPORT
 * ============================================
 * Single entry point for all API-related imports
 * 
 * Usage:
 * import { api, API_ROUTES } from '@/lib/api';
 * import { api } from '@/lib/api/services';
 * import { API_ROUTES } from '@/lib/api/routes';
 */

export { api, apiCall, apiData, getAuthHeaders, getAuthToken, isAuthenticated } from './services';
export { API_ROUTES, BASE_API_URL, isProduction, isDevelopment } from './routes';

// Default export
export { api as default } from './services';

