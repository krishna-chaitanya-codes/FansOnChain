

import axios from 'axios';
import toast from 'react-hot-toast';
import { API_ROUTES, BASE_API_URL } from './routes';
import { logger } from '../utils/logger';
import { cookieUtils } from '../cookies';

/**
 * Helper to decode JWT (no verification needed, just parsing)
 * @param {string} token - JWT token
 * @returns {Object|null} Decoded payload or null if invalid
 */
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

/**
 * Get authentication headers from cookies
 * @returns {Object} Headers object with Authorization token
 */
const getAuthHeaders = () => {
  if (typeof window === 'undefined') return {};

  const token = cookieUtils.getAccessToken();

  if (!token) {
    logger.warn('⚠️ No authentication token found in cookies');
  } else {
    logger.info('🔑 Token found:', token.substring(0, 20) + '...');
  }

  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Generic API caller with error handling
 * @param {string} method - HTTP method (get, post, put, delete, patch)
 * @param {string} url - API endpoint URL
 * @param {Object|null} data - Request body data
 * @param {Object|null} params - URL query parameters
 * @param {Object|null} customHeaders - Additional custom headers
 * @param {boolean} skipAuth - Skip adding auth headers (for login/register)
 * @returns {Promise} Axios response promise
 */
const apiCall = async (method, url, data = null, params = null, customHeaders = {}, skipAuth = false) => {
  try {
    // Determine Content-Type based on data type
    const isFormData = data instanceof FormData;
    const defaultContentType = isFormData ? undefined : 'application/json'; // FormData sets Content-Type automatically with boundary
    
    // Skip auth for login/register endpoints or if explicitly skipped
    const shouldSkipAuth = skipAuth || url.includes('/login') || url.includes('/register');
    
    const config = {
      method,
      url,
      headers: {
        ...(defaultContentType && { 'Content-Type': defaultContentType }),
        ...(shouldSkipAuth ? {} : getAuthHeaders()), // Include auth headers unless skipped
        ...customHeaders, // Custom headers can override auth headers
      },
      ...(data && { data }),
      ...(params && { params }),
      timeout: 30000, // 30 second timeout
      withCredentials: true, // Important: send cookies with every request
    };
    
    // Remove Content-Type from headers if it's FormData (let browser set it with boundary)
    if (isFormData && config.headers['Content-Type']) {
      delete config.headers['Content-Type'];
    }

    // Log headers with sensitive data masked
    const logHeaders = { ...config.headers };
    if (logHeaders.Authorization) {
      logHeaders.Authorization = logHeaders.Authorization.substring(0, 20) + '...';
    }
    
    // logger.info('🚀 Making API request:', {
    //   method: method.toUpperCase(),
    //   url,
    //   params,
    //   data,
    //   headers: logHeaders,
    //   skipAuth: shouldSkipAuth,
    // });

    const response = await axios(config);


    return response;
  } catch (error) {
    const status = error.response?.status;
    const isConflict = status === 409;
    const isAuthError = status === 401 || status === 403; // Authentication/Authorization errors

    // Handle 401 - Session invalidated by another device
    // Skip automatic logout for follow/unfollow endpoints to allow graceful error handling
    const isFollowEndpoint = url.includes('/follow/') && (method.toLowerCase() === 'post' || method.toLowerCase() === 'delete');
    
    // Skip automatic logout for subscription/payment endpoints to allow graceful error handling
    // These endpoints may return 401 during payment flow, but we want to handle errors gracefully
    // Skip automatic logout for feed endpoints - 404 errors are expected when subscription feed doesn't exist
    const isFeedEndpoint = (
      url.includes('/fan/feed') ||
      url.includes('/fan/feed/subscription') ||
      url.includes('/fan/feed/creator')
    ) && method.toLowerCase() === 'get';
    
    const isPaymentEndpoint = (
      url.includes('/transactions/payment-info') ||
      url.includes('/transactions/confirm-payment') ||
      url.includes('/subscription/subscribe')
    ) && method.toLowerCase() === 'post';
    
    // Log for debugging
    // if (status === 401) {
    //   logger.info('🔍 401 Error Debug:', {
    //     url,
    //     method,
    //     isFollowEndpoint,
    //     isPaymentEndpoint,
    //     willLogout: !isFollowEndpoint && !isPaymentEndpoint,
    //   });
    // }
    
    if (status === 401 && !isFollowEndpoint && !isPaymentEndpoint && !isFeedEndpoint) {
      // Get error message and device name from response
      const errorData = error.response?.data || {};
      const errorMessage = errorData.message || 'Your session has been invalidated.';
      const deviceName = errorData.deviceName || null;
      
      // Check if user is already logged in (has token) - only show modal for actual session invalidation
      // Don't show modal for login failures (wrong password) - those should only show toast
      const hasExistingToken = typeof window !== 'undefined' && cookieUtils.getAccessToken();
      const isOnLoginPage = typeof window !== 'undefined' && (
        window.location.pathname.includes('/sign-in') || 
        window.location.pathname.includes('/login')
      );
      
      // Only trigger session invalidation modal if:
      // 1. User has an existing token (was logged in)
      // 2. Not on login page (login failures should only show toast)
      const shouldShowSessionModal = hasExistingToken && !isOnLoginPage;
      
      // Check if we're returning from Phantom redirect (give it a chance to reconnect)
      if (typeof window !== 'undefined') {
        try {
          const redirectState = sessionStorage.getItem('phantom_redirect_state');
          if (redirectState) {
            const state = JSON.parse(redirectState);
            // If redirect was recent (within 10 seconds), delay logout to allow reconnection
            const maxAge = 10 * 1000; // 10 seconds
            if (Date.now() - state.timestamp < maxAge) {
              // logger.info('⚠️ 401 during Phantom redirect return - delaying logout to allow reconnection');
              // Don't logout immediately - give Phantom time to reconnect
              // The error will still be thrown, but logout is delayed
              setTimeout(() => {
                // Check again if we're still getting 401 after delay
                // This allows the app to reconnect if Phantom provider becomes available
                cookieUtils.clearAll();
                // Only dispatch event if user was logged in
                if (shouldShowSessionModal) {
                  window.dispatchEvent(new CustomEvent('session-invalidated', {
                    detail: {
                      message: errorMessage,
                      deviceName: deviceName,
                    }
                  }));
                }
                
                const currentPath = window.location.pathname;
                if (!currentPath.includes('/sign-in') && !currentPath.includes('/login')) {
                  window.location.href = '/sign-in';
                }
              }, 3000); // 3 second delay
              throw error; // Still throw error, but logout is delayed
            }
          }
        } catch (e) {
          // If check fails, proceed with normal logout
        }
      }
      
      // Clear auth cookies
      cookieUtils.clearAll();
      
      // Dispatch custom event for session invalidation (only on client side and only if user was logged in)
      // Don't dispatch for login failures - those should only show toast notification
      if (typeof window !== 'undefined' && shouldShowSessionModal) {
        window.dispatchEvent(new CustomEvent('session-invalidated', {
          detail: {
            message: errorMessage,
            deviceName: deviceName,
          }
        }));
        
        // Redirect to login immediately (no delay to prevent navigation conflicts)
        const currentPath = window.location.pathname;
        if (!currentPath.includes('/sign-in') && !currentPath.includes('/login')) {
          window.location.href = '/sign-in';
        }
      } else if (typeof window !== 'undefined' && !isOnLoginPage) {
        // If not on login page but no existing token, just redirect without modal
        const currentPath = window.location.pathname;
        if (!currentPath.includes('/sign-in') && !currentPath.includes('/login')) {
          window.location.href = '/sign-in';
        }
      }
      
      // Log the auth error
  
    }

    // For 409 conflicts (e.g., email already exists), log as info instead of error
    // For 401/403 auth errors (e.g., wrong password), also log as info - these are expected user errors
    // This prevents console errors and Next.js error notifications
    if (isConflict) {
      logger.info('ℹ️ API Conflict (409):', {
        method: method.toUpperCase(),
        url,
        message: error.response?.data?.message || 'Conflict',
      });
    } else if (isAuthError) {
      logger.info('ℹ️ API Authentication Error:', {
        method: method.toUpperCase(),
        url,
        status,
        message: error.response?.data?.message || 'Authentication failed',
      });
    } else {
      // Log the full error for debugging (only for unexpected errors)
      logger.error('🔴 Full error object:', error);
    
    }

    // Enhanced error logging
    // Extract error message from various possible backend response formats
    const backendData = error.response?.data || {};
    const errorMessage = 
      backendData.message || 
      backendData.error || 
      backendData.msg ||
      (typeof backendData === 'string' ? backendData : null) ||
      error.message;
    
    const errorDetails = {
      method: method.toUpperCase(),
      url,
      status: status,
      statusText: error.response?.statusText,
      message: errorMessage,
      data: backendData,
    };

    // Only log as error if not a 409 conflict or auth error (401/403)
    // These are expected user errors and should be handled gracefully
    if (!isConflict && !isAuthError) {
      logger.error(`❌ API ${method.toUpperCase()} ${url} failed:`, errorDetails);
    }

    // Re-throw with enhanced error object
    // Note: 409 and 401/403 errors are still thrown so they can be handled gracefully by the service function
    // For these expected errors, we mark them as handled to prevent Next.js error overlay
    const enhancedError = {
      ...error,
      apiError: errorDetails,
      isConflict: isConflict, // Flag to identify 409 errors
      isAuthError: isAuthError, // Flag to identify 401/403 errors
    };
    
    // For 409 conflicts and auth errors, suppress the error from Next.js error overlay
    if (isConflict || isAuthError) {
      // Mark as handled to prevent Next.js from showing error overlay
      enhancedError._suppressErrorOverlay = true;
    }
    
    throw enhancedError;
  }
};

/**
 * Helper function: Makes API call and extracts data
 * This is the preferred way to make API calls - returns response.data directly
 *
 * @param {string} method - HTTP method
 * @param {string} url - API endpoint URL
 * @param {Object|null} data - Request body data
 * @param {Object|null} params - URL query parameters
 * @param {Object|null} customHeaders - Additional headers
 * @param {boolean} skipAuth - Skip adding auth headers
 * @returns {Promise} Response data (not full Axios response)
 */
const apiData = async (method, url, data = null, params = null, customHeaders = {}, skipAuth = false) => {
  try {
    const response = await apiCall(method, url, data, params, customHeaders, skipAuth);
    return response.data;
  } catch (error) {
    // For 409 conflicts, return a special response object instead of throwing
    // This prevents Next.js from showing it as an unhandled error
    if (error.isConflict || error.response?.status === 409) {
      return {
        _isConflict: true,
        message: error.response?.data?.message || error.apiError?.message || 'Conflict',
        statusCode: 409,
      };
    }
    // Re-throw other errors
    throw error;
  }
};

/**
 * ============================================
 * EXPORTED API SERVICE OBJECT
 * ============================================
 *
 * NOTE: All API functions return response.data directly (not the full Axios response).
 * This provides a consistent interface across all endpoints.
 *
 * If you need the full response object (status, headers, etc.), use apiCall directly.
 */
export const api = {
  // ============================================
  // AUTHENTICATION
  // ============================================

  /**
   * User login
   * @param {Object} data - { email, password, role } - role is 'fan' or 'creator'
   * @returns {Promise} Login response with token
   */
  login: async (data) => {
    try {
      // Login endpoint doesn't require authentication - skip auth headers
      // Backend expects: { email: string, password: string, role: 'fan' | 'creator' }
      const response = await apiData('post', API_ROUTES.AUTH.LOGIN, data, null, {}, true);
      
      // Backend returns: { accessToken: string, message: string, warning?: string, previousDeviceName?: string }
      // Store accessToken in cookie (NOT sessionStorage)
      const token = response.accessToken || response.token;
      if (token && typeof window !== 'undefined') {
        cookieUtils.setAccessToken(token);
        
        // Extract and store sessionId from JWT payload (optional, for convenience)
        const payload = decodeJWT(token);
        if (payload?.sessionId) {
          cookieUtils.setSessionId(payload.sessionId);
        }
      }

      // Show success toast (warning will be shown separately on login page)
      toast.success(response.message || 'Login successful!');
      
      // Return full response including warning and previousDeviceName
      return response;
    } catch (error) {
      // Extract error message from various possible backend response formats
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        backendData.msg ||
        (typeof backendData === 'string' ? backendData : null) ||
        error.apiError?.message ||
        error.message ||
        'Invalid email or password. Please try again.';
      
      // Show user-friendly error message
      // For 401 errors, the backend should provide a clear message like "Invalid email or password"
      toast.error(errorMessage);
      
      // Don't log to console for expected auth errors (401) - they're user errors, not system errors
      // Only log unexpected errors
      if (!error.isAuthError && error.response?.status !== 401) {
        console.error('Login failed:', error);
      }
      
      throw error;
    }
  },

  /**
   * Register Fan
   * @param {Object} data - { email, password, firstName, lastName }
   * @returns {Promise} Registration response
   */
  registerFan: async (data) => {
    try {
      // Validate required fields before creating payload
      if (!data.email || !data.email.trim()) {
        throw new Error('Email is required');
      }
      if (!data.password || typeof data.password !== 'string') {
        throw new Error('Password is required and must be a string');
      }

      // Prepare registration payload
      const payload = {
        role: 'fan',
        email: String(data.email).trim(),
        password: String(data.password),
        termsAccepted: data.termsAccepted === true,
      };
      
      // Add country if provided (optional for fans since KYC is not required)
      if (data.country && data.country.trim()) {
        payload.country = String(data.country).trim();
      }
      
      // Add optional fields
      if (data.firstName && data.firstName.trim()) {
        payload.firstName = String(data.firstName).trim();
      }
      if (data.lastName && data.lastName.trim()) {
        payload.lastName = String(data.lastName).trim();
      }
      
      // Use JSON payload for fan registration (no files needed)
      const response = await apiData('post', API_ROUTES.AUTH.REGISTER, payload, null, {}, true);
      
      // Check if response indicates a 409 conflict (apiData returns response.data, which may have _isConflict)
      if (response?._isConflict) {
        const message = response?.message || 'Conflict occurred';
        const isEmailConflict = message.toLowerCase().includes('email');
        
        const toastMessage = 'Email already exists. Please try a different email.';
        
        toast(toastMessage, {
          icon: '⚠️',
          duration: 4000,
          style: {
            background: 'rgba(251, 191, 36, 0.1)',
            borderColor: 'rgba(251, 191, 36, 0.4)',
            color: '#fff',
          },
        });
        return { 
          conflict: true, 
          message: toastMessage,
          type: isEmailConflict ? 'email' : 'unknown'
        };
      }
      
      toast.success('Fan account created successfully!');
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to register fan account';
      
      // Check for 409 conflict specifically
      if (error.response?.status === 409) {
        const message = backendData.message || 'Conflict occurred';
        const isEmailConflict = message.toLowerCase().includes('email');
        
        const toastMessage = 'Email already exists. Please try a different email.';
        
        toast(toastMessage, {
          icon: '⚠️',
          duration: 4000,
          style: {
            background: 'rgba(251, 191, 36, 0.1)',
            borderColor: 'rgba(251, 191, 36, 0.4)',
            color: '#fff',
          },
        });
        return { 
          conflict: true, 
          message: toastMessage,
          type: isEmailConflict ? 'email' : 'unknown'
        };
      }
      
      toast.error(errorMessage);
      throw error;
    }
  },

  /**
   * Start KYC Verification
   * @param {Object} data - { email, country, redirectUrl? }
   * @returns {Promise} KYC verification response with verificationUrl and reference
   */
  startKyc: async (data) => {
    try {
      const { email, country = 'IN', redirectUrl } = data;

      if (!email || !email.trim()) {
        throw new Error('Email is required for KYC verification');
      }

      if (!country || !country.trim()) {
        throw new Error('Country is required for KYC verification');
      }

      // Build URL with query parameters for GET request
      let url = API_ROUTES.KYC.START_KYC(email.trim(), country.trim());

      // Add redirectUrl as query parameter if provided (URL-encoded)
      // For localhost, don't send redirectUrl to avoid domain registration issues
      if (redirectUrl) {
        url += `&redirectUrl=${encodeURIComponent(redirectUrl)}`;
      }

      // KYC endpoint uses GET with query parameters (before user is registered)
      const response = await apiData('get', url, null, null, {}, true);

      // Store reference in sessionStorage for later use
      if (response.reference && typeof window !== 'undefined') {
        sessionStorage.setItem('kycReference', response.reference);
      }

      // Don't show toast here - registration toast already shown
      // toast.success('KYC verification started successfully');
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      let errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to start KYC verification. Please try again.';

      // Provide helpful error message for domain registration issues
      if (errorMessage.includes('redirect domain is not registered')) {
        errorMessage = 'KYC redirect domain is not registered. Please contact support or use a registered domain. For localhost, ensure FRONTEND_URL is set in backend environment.';
      }

      toast.error(errorMessage);
      throw error;
    }
  },

  /**
   * Check KYC Status
   * @param {string} reference - KYC reference ID
   * @returns {Promise} KYC status response
   */
  checkKycStatus: async (reference) => {
    try {
      if (!reference) {
        throw new Error('KYC reference is required');
      }

      const response = await apiData('get', API_ROUTES.KYC.STATUS(reference), null, null, {}, true);
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to check KYC status. Please try again.';

      toast.error(errorMessage);
      throw error;
    }
  },

  /**
   * Register Creator
   * @param {Object} data - { email, password, firstName, lastName, username, walletAddress, networkType, documentType, termsAccepted }
   * @param {File} documentImage - Document image file
   * @param {File} selfieImage - Selfie image file
   * @returns {Promise} Registration response
   */
  registerCreator: async (data, documentImage, selfieImage) => {
    try {
      // Validate required fields before creating FormData
      if (!data.email || !data.email.trim()) {
        throw new Error('Email is required');
      }
      if (!data.password || typeof data.password !== 'string') {
        throw new Error('Password is required and must be a string');
      }
      if (!data.username || !data.username.trim()) {
        throw new Error('Username is required');
      }
      if (!data.walletAddress || !data.walletAddress.trim()) {
        throw new Error('Wallet address is required');
      }

      // Prepare registration payload
      const payload = {
        role: 'creator',
        email: String(data.email).trim(),
        password: String(data.password),
        username: String(data.username).trim(),
        walletAddress: String(data.walletAddress).trim(),
        networkType: String(data.networkType || 'solana'),
        // documentType is not part of RegisterDto - removed from registration
        termsAccepted: data.termsAccepted === true,
        country: String(data.country || 'IN').trim(), // Add country field (required for creators)
      };
      
      // Add optional fields
      if (data.firstName && data.firstName.trim()) {
        payload.firstName = String(data.firstName).trim();
      }
      if (data.lastName && data.lastName.trim()) {
        payload.lastName = String(data.lastName).trim();
      }
      if (data.referredBy && data.referredBy.trim()) {
        payload.referredBy = String(data.referredBy).trim();
      }

      let response;
      
      // If files are provided, use FormData; otherwise use JSON
      if (documentImage || selfieImage) {
        // Use FormData when files are present
        const formData = new FormData();
        
        // Add all fields to FormData
        Object.keys(payload).forEach(key => {
          const value = payload[key];
          if (value !== undefined && value !== null) {
            if (typeof value === 'boolean') {
              formData.append(key, value ? 'true' : 'false');
            } else {
              formData.append(key, String(value));
            }
          }
        });
        
        // Add files
        if (documentImage) {
          formData.append('documentImage', documentImage);
        }
        if (selfieImage) {
          formData.append('selfieImage', selfieImage);
        }

        // Make API call with FormData (multipart/form-data)
        response = await apiCall('post', API_ROUTES.AUTH.REGISTER, formData, null, {}, true);
      } else {
        // Use JSON when no files are present (backend expects JSON for regular registration)
        response = await apiData('post', API_ROUTES.AUTH.REGISTER, payload, null, {}, true);
      }
      
      // Check if response indicates a 409 conflict
      if (response?.data?._isConflict || response?.status === 409) {
        const message = response?.data?.message || 'Conflict occurred';
        // Determine conflict type based on message
        const isEmailConflict = message.toLowerCase().includes('email');
        const isUsernameConflict = message.toLowerCase().includes('username');
        
        const toastMessage = isUsernameConflict 
          ? 'Username is already taken. Please try a different username.'
          : 'Email already exists. Please try a different email.';
        
        toast(toastMessage, {
          icon: '⚠️',
          duration: 4000,
          style: {
            background: 'rgba(251, 191, 36, 0.1)',
            borderColor: 'rgba(251, 191, 36, 0.4)',
            color: '#fff',
          },
        });
        return { 
          conflict: true, 
          message: toastMessage,
          type: isUsernameConflict ? 'username' : isEmailConflict ? 'email' : 'unknown'
        };
      }
      
      toast.success('Creator account created successfully!');
      return response.data;
    } catch (error) {
      // Handle 409 conflicts gracefully
      if (error.response?.status === 409) {
        const backendMessage = error.response?.data?.message || 'Conflict occurred';
        // Determine conflict type based on message
        const isEmailConflict = backendMessage.toLowerCase().includes('email');
        const isUsernameConflict = backendMessage.toLowerCase().includes('username');
        
        const toastMessage = isUsernameConflict 
          ? 'Username is already taken. Please try a different username.'
          : 'Email already exists. Please try a different email.';
        
        toast(toastMessage, {
          icon: '⚠️',
          duration: 4000,
          style: {
            background: 'rgba(251, 191, 36, 0.1)',
            borderColor: 'rgba(251, 191, 36, 0.4)',
            color: '#fff',
          },
        });
        return { 
          conflict: true, 
          message: toastMessage,
          type: isUsernameConflict ? 'username' : isEmailConflict ? 'email' : 'unknown'
        };
      }
      
      // Handle other errors
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to register creator account';
      toast.error(errorMessage);
      throw error;
    }
  },

  /**
   * User logout
   * @returns {Promise} Logout response
   */
  logout: async () => {
    try {
      // Try to call logout endpoint (may fail if already logged out, that's okay)
      try {
        await apiData('post', API_ROUTES.AUTH.LOGOUT);
      } catch (error) {
        // Even if logout fails, clear cookies
        console.error('Logout API error:', error);
      }
    } catch (error) {
      // Log error but continue to clear cookies
      console.error('Logout error:', error);
    } finally {
      // Always clear cookies, even if API call fails
      cookieUtils.clearAll();
      
      // Redirect to login page
      if (typeof window !== 'undefined') {
        window.location.href = '/sign-in';
      }
    }
    
    toast.success('Logged out successfully!');
  },

  /**
   * Send forgot password OTP
   * @param {Object} data - { email, type } - type is 'fan' or 'creator'
   * @returns {Promise} OTP sent response with expiresAt and resendCooldown
   */
  sendForgotPasswordOtp: async (data) => {
    try {
      // Forgot password OTP endpoint doesn't require authentication
   
      const response = await apiData('post', API_ROUTES.AUTH.SEND_FORGOT_PASSWORD_OTP, data, null, {}, true);
      toast.success('If the email exists, an OTP has been sent. Please check your email.');
      return response;
    } catch (error) {
  
      // Handle network errors (no response object)
      if (!error.response) {
        const isNetworkError = 
          error.message?.includes('Network Error') || 
          error.message?.includes('ERR_NETWORK') ||
          error.code === 'ERR_NETWORK' ||
          error.code === 'ECONNREFUSED' ||
          error.code === 'ENOTFOUND' ||
          error.message?.includes('Failed to fetch');
        
        // Get the API URL being called for debugging
        const apiUrl = API_ROUTES.AUTH.SEND_FORGOT_PASSWORD_OTP;
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
        
     
        const networkErrorMessage = isNetworkError
          ? `Unable to connect to server at ${apiUrl}. Please check:\n1. Backend server is running\n2. API URL is correct (currently: ${baseUrl})\n3. No CORS issues`
          : error.message || 'Network Error: Unable to connect to server. Please try again.';
        
        toast.error(networkErrorMessage, {
          duration: 5000,
        });
        throw { ...error, networkError: true, message: networkErrorMessage };
      }
      
      // Handle API errors (with response)
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to send OTP. Please try again.';
      
      // Handle cooldown error specifically
      if (error.response?.status === 400 && errorMessage.includes('wait')) {
        toast.error(errorMessage);
      } else {
        toast.error(errorMessage);
      }
      
      throw error;
    }
  },

  /**
   * Verify forgot password OTP
   * @param {Object} data - { email, code, otpType: "forgot_password" }
   * @returns {Promise} Verification response
   */
  verifyForgotPasswordOtp: async (data) => {
    try {
      // Verify OTP endpoint doesn't require authentication
      const response = await apiData('post', API_ROUTES.AUTH.VERIFY_FORGOT_PASSWORD_OTP, data, null, {}, true);
      toast.success('OTP verified successfully!');
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Invalid OTP. Please try again.';
      
      toast.error(errorMessage);
      throw error;
    }
  },

  /**
   * Send signup OTP
   * @param {Object} data - { email }
   * @returns {Promise} OTP sent response with expiresAt and resendCooldown
   */
  sendSignupOtp: async (data) => {
    try {
      // Signup OTP endpoint doesn't require authentication
     
      const response = await apiData('post', API_ROUTES.AUTH.SEND_SIGNUP_OTP, data, null, {}, true);
      
      // Check if response indicates a conflict (409 error) - apiData returns instead of throwing for 409
      if (response?._isConflict || response?.statusCode === 409) {
        const errorMessage = response.message || 'Email is already registered. Please login instead.';
        toast.error(errorMessage);
        return response; // Return the conflict response so components can handle it
      }
      
      toast.success('OTP sent successfully. Please check your email.');
      return response;
    } catch (error) {
      // Handle network errors (no response object)
      if (!error.response) {
        const isNetworkError = 
          error.message?.includes('Network Error') || 
          error.message?.includes('ERR_NETWORK') ||
          error.code === 'ERR_NETWORK' ||
          error.code === 'ECONNREFUSED' ||
          error.code === 'ENOTFOUND' ||
          error.message?.includes('Failed to fetch');
        
        const apiUrl = API_ROUTES.AUTH.SEND_SIGNUP_OTP;
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
        
        const networkErrorMessage = isNetworkError
          ? `Unable to connect to server at ${apiUrl}. Please check:\n1. Backend server is running\n2. API URL is correct (currently: ${baseUrl})\n3. No CORS issues`
          : error.message || 'Network Error: Unable to connect to server. Please try again.';
        
        toast.error(networkErrorMessage, { duration: 5000 });
        throw { ...error, networkError: true, message: networkErrorMessage };
      }
      
      // Handle API errors (with response)
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to send OTP. Please try again.';
      
      // Handle cooldown error specifically
      if (error.response?.status === 400 && errorMessage.includes('wait')) {
        toast.error(errorMessage);
      } else {
        toast.error(errorMessage);
      }
      
      throw error;
    }
  },

  /**
   * Verify signup OTP
   * @param {Object} data - { email, code, otpType: "signup" }
   * @returns {Promise} Verification response
   */
  verifySignupOtp: async (data) => {
    try {
      // Verify signup OTP endpoint doesn't require authentication
      const response = await apiData('post', API_ROUTES.AUTH.VERIFY_SIGNUP_OTP, data, null, {}, true);
      toast.success('Email verified successfully. You can now proceed with registration.');
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Invalid OTP. Please try again.';
      
      toast.error(errorMessage);
      throw error;
    }
  },

  /**
   * Reset password using verified OTP
   * @param {Object} data - { email, otpCode, newPassword, confirmPassword }
   * @returns {Promise} Password reset response
   */
  resetPassword: async (data) => {
    try {
      // Reset password endpoint doesn't require authentication
      const response = await apiData('post', API_ROUTES.AUTH.RESET_PASSWORD, data, null, {}, true);
      toast.success('Password reset successfully! You can now login with your new password.');
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to reset password. Please try again.';
      
      toast.error(errorMessage);
      throw error;
    }
  },

   // ============================================
  // USER
  // ============================================

  /**
   * Get current user profile data
   * @returns {Promise} User profile data { id, firstName, lastName, profileImage, bio, subscriptionPrice, username }
   */
  getUserMe: async () => {
    try {
      const response = await apiData('get', API_ROUTES.USER.ME);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch user profile';

      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Alias for getUserMe (for consistency with AuthContext)
   * @returns {Promise} User profile data
   */
  getCurrentUser: async () => {
    return api.getUserMe();
  },

  /**
   * Get profile image token for secure access
   * @param {string|null} userId - User ID (optional, uses current user if not provided)
   * @returns {Promise} Token response with token, expiresIn, and imageUrl
   */
  getProfileImageToken: async (userId = null) => {
    try {
      // For fan's own profile (userId is null), use base endpoint without /current
      const url = API_ROUTES.USER.PROFILE_IMAGE_TOKEN(userId);
      const response = await apiData('get', url);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to get profile image token';
      // Don't show toast for this - it's used internally
      throw error;
    }
  },

  /**
   * Get profile image URL (base URL only, token must be sent in x-image-token header)
   * For fan's own profile: userId should be null
   * For creator profiles: userId should be the creator's ID
   * Note: This returns the base URL. The token should be sent in x-image-token header when fetching.
   * @param {string|null} userId - User ID (optional, uses current user if not provided)
   * @returns {string} Profile image base URL
   */
  getProfileImageUrl: (userId = null) => {
    // Return base URL only - token must be sent in x-image-token header
    return API_ROUTES.USER.PROFILE_IMAGE(userId);
  },

  /**
   * Get profile image as blob (for advanced use cases)
   * @param {string|null} userId - User ID (optional, uses current user if not provided)
   * @returns {Promise<Blob>} Image blob
   */
  getProfileImageBlob: async (userId = null) => {
    try {
      // Step 1: Get token first
      const tokenResponse = await api.getProfileImageToken(userId);
      
      if (!tokenResponse || !tokenResponse.token) {
        throw new Error('Failed to get profile image token');
      }

      // Step 2: Fetch image with token in x-image-token header
      const url = API_ROUTES.USER.PROFILE_IMAGE(userId);
      
      const authToken = typeof window !== 'undefined' ? sessionStorage.getItem('token') : null;
      if (!authToken) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'x-image-token': tokenResponse.token,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load image: ${response.statusText}`);
      }

      return await response.blob();
    } catch (error) {
      throw error;
    }
  },

  /**
   * Update user profile
   * @param {FormData|Object} data - Profile data { firstName, lastName, username, bio, subscriptionPrice, profileImage }
   * @returns {Promise} Updated user profile response
   */
  updateUserProfile: async (data) => {
    try {
      const response = await apiData('patch', API_ROUTES.USER.UPDATE_PROFILE, data);
      toast.success('Profile updated successfully!');
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.data?.message ||
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to update profile';

      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Update wallet address
   * @param {Object} data - { walletAddress, password }
   * @returns {Promise} Updated wallet address response
   */
  updateWalletAddress: async (data) => {
    try {
      const response = await apiData('patch', API_ROUTES.USER.UPDATE_WALLET_ADDRESS, data);
      toast.success(response.message || 'Wallet address updated successfully!');
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.data?.message ||
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to update wallet address';

      // Always show error toast (in red) for wallet address update failures
      toast.error(errorMessage);
      throw error;
    }
  },

  // ============================================
  // CREATOR
  // ============================================

  /**
   * Get creator dashboard data
   * @returns {Promise} Dashboard data with earnings, subscribers, views, etc.
   */
  getCreatorDashboard: async () => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.DASHBOARD);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch dashboard data';
      
      // Only show toast for non-auth errors (401/403 are handled by redirects) 
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Create new content
   * @param {Object} data - Content data { title, description, mediaUrl, thumbnailUrl, fileType, category, visibilityFor, priceInUsd, priceCrypto, currency, tags, isDraft, moderationStatus }
   * @returns {Promise} Created content response
   */
  createContent: async (data) => {
    try {
      const response = await apiData('post', API_ROUTES.CREATOR.CREATE_CONTENT, data);
      toast.success('Content created successfully!');
      return response;
    } catch (error) {
      const errorData = error.response?.data || {};
      const errorMessage =
        errorData.message ||
        errorData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to create content';
      
      // Handle specific error cases
      // Check both HTTP status and statusCode in response body
      const is409Error = error.response?.status === 409 || errorData.statusCode === 409;
      if (is409Error) {
        toast.error('Content with this title already exists');
      } else if (error.response?.status === 413) {
        toast.error('File is too large. Maximum payload size is 100KB. Please upload files to a storage service first.');
      } else if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get creator content list
   * @returns {Promise} Array of content items
   */
  getCreatorContent: async (cacheBuster = null) => {
    try {
      // Add cache-busting parameter to ensure fresh data after upload
      const params = cacheBuster ? { _t: cacheBuster } : { _t: Date.now() };
      const response = await apiData('get', API_ROUTES.CREATOR.GET_CONTENT, null, params);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch content';
      
      // Only show toast for non-auth errors (401/403 are handled by redirects)
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get public creator content
   * @param {string|number} creatorId - Creator ID
   * @returns {Promise} Array of content items
   */
  getPublicCreatorContent: async (creatorId) => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.PUBLIC_CONTENT(creatorId));
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch creator content';
      
      // Only show toast for non-auth errors (401/403 are handled by redirects)
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get content analytics overview
   * @returns {Promise} Analytics overview data
   */
  getContentAnalyticsOverview: async () => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.CONTENT_ANALYTICS_OVERVIEW);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch analytics overview';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get top content analytics (by views, engagement, shares)
   * @returns {Promise} Top content data
   */
  getContentAnalyticsTop: async () => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.CONTENT_ANALYTICS_TOP);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch top content analytics';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get creator subscribers
   * @param {number} page
   * @param {number} pageSize
   * @returns {Promise} Subscribers response with pagination
   */
  getCreatorSubscribers: async (page = 1, pageSize = 20) => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.SUBSCRIBERS, null, { page, pageSize });
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch subscribers';

      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get creator earnings trend
   * @returns {Promise} Earnings trend data with period, data array, totals, and subscriber metrics
   */
  getCreatorEarningsTrend: async () => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.EARNINGS_TREND);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch earnings trend';

      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Delete creator content
   * @param {string} contentId - Content ID to delete
   * @returns {Promise} Delete response
   */
  deleteCreatorContent: async (contentId) => {
    try {
      await apiCall('delete', API_ROUTES.CREATOR.CONTENT_ITEM(contentId));
      toast.success('Content deleted successfully!');
      return true;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to delete content';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Update creator content
   * @param {string} contentId
   * @param {Object} data
   * @returns {Promise} Updated content response
   */
  updateCreatorContent: async (contentId, data) => {
    try {
      const response = await apiData('patch', API_ROUTES.CREATOR.CONTENT_ITEM(contentId), data);
      toast.success('Content updated successfully!');
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to update content';
      
      // Handle specific error cases
      if (error.response?.status === 409) {
        toast.error('Content with this title already exists');
      } else if (error.response?.status === 413) {
        toast.error('File is too large. Maximum payload size is 100KB. Please upload files to a storage service first.');
      } else if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Create subscription tier
   * @param {Object} data - { name, priceCrypto, priceUsd, currency, billingCycle, benefits }
   * @returns {Promise} Created subscription tier response
   */
  createSubscriptionTier: async (data) => {
    try {
      const response = await apiData('post', API_ROUTES.CREATOR.SUBSCRIPTION_TIERS, data);
      toast.success('Subscription tier created successfully!');
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to create subscription tier';
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get all subscription tiers
   * @returns {Promise} Array of subscription tiers
   */
  getSubscriptionTiers: async () => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.SUBSCRIPTION_TIERS);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch subscription tiers';
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Update subscription tier
   * @param {string} subscriptionId - Subscription tier ID
   * @param {Object} data - Updated subscription tier data
   * @returns {Promise} Updated subscription tier response
   */
  updateSubscriptionTier: async (subscriptionId, data) => {
    try {
      const response = await apiData('patch', API_ROUTES.CREATOR.SUBSCRIPTION_TIER(subscriptionId), data);
      toast.success('Subscription tier updated successfully!');
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to update subscription tier';
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Delete subscription tier
   * @param {string} subscriptionId - Subscription tier ID
   * @returns {Promise} Delete response
   */
  deleteSubscriptionTier: async (subscriptionId) => {
    try {
      await apiCall('delete', API_ROUTES.CREATOR.SUBSCRIPTION_TIER(subscriptionId));
      toast.success('Subscription tier deleted successfully!');
      return true;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to delete subscription tier';
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Search public creators
   * @returns {Promise} Array of creator objects with id, username, firstName, lastName, profileImage, bio, subscriptionPrice
   */
  searchPublicCreators: async () => {
    try {
      // Public endpoint - skip auth headers
      const response = await apiData('get', API_ROUTES.CREATOR.PUBLIC_SEARCH, null, null, {}, true);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to search creators';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },
  // ============================================
  // SUBSCRIPTION
  // ============================================

  /**
   * Get subscribed creators for the authenticated fan
   * @returns {Promise} Array of subscribed creators with username, fullName, profileImage
   */
  getSubscribedCreators: async () => {
    try {
      const response = await apiData('get', API_ROUTES.SUBSCRIPTION.SUBSCRIBED_CREATORS);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch subscribed creators';
      
      // Only show toast for non-auth errors (401/403 are handled by redirects)
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get creator tiers (public endpoint, no auth required)
   * @param {number} creatorId - Creator ID
   * @returns {Promise} Array of subscription tiers
   */
  getCreatorTiers: async (creatorId) => {
    try {
      const response = await apiData('get', API_ROUTES.SUBSCRIPTION.GET_CREATOR_TIERS(creatorId), null, null, {}, true);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch subscription tiers';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get payment information for subscription or PPV
   * @param {Object} data - { creatorId: string, subscriptionTierId?: string, contentId?: string, coin?: string }
   * @returns {Promise} Payment info response with SOL amounts and wallet addresses
   */
  getPaymentInfo: async (data) => {
    try {
      // Validate required fields
      if (!data || !data.creatorId) {
        throw new Error('Creator ID is required');
      }
      
      if (!data.subscriptionTierId && !data.contentId) {
        throw new Error('Either subscriptionTierId or contentId must be provided');
      }
      
      // Ensure coin is uppercase (SOL, USDT, USDC)
      const requestData = {
        ...data,
        creatorId: String(data.creatorId),
        coin: data.coin ? String(data.coin).toUpperCase() : 'SOL',
        ...(data.subscriptionTierId && { subscriptionTierId: String(data.subscriptionTierId) }),
        ...(data.contentId && { contentId: String(data.contentId) }),
      };
      
      logger.info('📤 Calling getPaymentInfo with data:', requestData);
      
      // Note: This endpoint requires authentication (JwtAuthGuard)
      const response = await apiData('post', API_ROUTES.TRANSACTIONS.PAYMENT_INFO, requestData);
      
      logger.info('✅ getPaymentInfo response:', response);
      
      return response;
    } catch (error) {
      logger.error('❌ getPaymentInfo error:', {
        error,
        response: error.response,
        data: error.response?.data,
      });
      
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch payment information';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get Solana Pay QR transaction URL
   * @param {Object} params - { creatorId: string, subscriptionTierId?: string, contentId?: string, coin?: string }
   * @returns {Promise} QR transaction data with qrUrl, transaction, message, label, icon
   */
  getSolanaQrTransaction: async (params) => {
    try {
      const { creatorId, subscriptionTierId, contentId, coin = 'USDT' } = params;

      if (!creatorId) {
        throw new Error('Creator ID is required');
      }

      const queryParams = new URLSearchParams({
        creatorId: String(creatorId),
        coin: coin.toUpperCase(),
      });

      if (subscriptionTierId) {
        queryParams.append('subscriptionTierId', String(subscriptionTierId));
      }

      if (contentId) {
        queryParams.append('contentId', String(contentId));
      }

      const url = `${API_ROUTES.TRANSACTIONS.SOLANA_COMMISSION_TX}?${queryParams.toString()}`;

      // This is a public endpoint (no auth required) - Solana Pay spec
      const response = await apiData('get', url, null, null, {}, true);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.apiError?.message ||
        error.message ||
        'Failed to generate QR transaction';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Verify Solana transaction status
   * @param {string} signature - Transaction signature
   * @returns {Promise} Transaction status { signature, confirmed, status, slot, err }
   */
  verifySolanaTransaction: async (signature) => {
    try {
      if (!signature) {
        throw new Error('Transaction signature is required');
      }

      const url = `${API_ROUTES.TRANSACTIONS.SOLANA_VERIFY}?signature=${encodeURIComponent(signature)}`;

      // This is a public endpoint (no auth required)
      const response = await apiData('get', url, null, null, {}, true);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.apiError?.message ||
        error.message ||
        'Failed to verify transaction';
      
      throw error;
    }
  },

  /**
   * Verify and process Solana transaction
   * Verifies transaction on-chain and processes payment (creates subscription/purchase)
   * @param {Object} data - { signature, creatorId, subscriptionTierId?, contentId? }
   * @returns {Promise} { success: boolean, data: { transactionId, subscriptionId?, message }, message? }
   */
  /**
   * Poll transaction status by reference from backend
   * GET /transactions/solana/status?reference=<reference>
   * Public endpoint (no auth required)
   * @param {string} reference - Base58 reference from QR generation
   * @returns {Promise<Object>} Transaction status response
   */
  getSolanaTransactionStatus: async (reference) => {
    try {
      if (!reference) {
        throw new Error('Reference is required');
      }

      const url = API_ROUTES.TRANSACTIONS.SOLANA_STATUS(reference);
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Failed to fetch transaction status' }));
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      throw error;
    }
  },

  verifyAndProcessSolanaPayment: async (data) => {
    try {
      if (!data.signature) {
        throw new Error('Transaction signature is required');
      }

      if (!data.creatorId) {
        throw new Error('Creator ID is required');
      }

      if (!data.subscriptionTierId && !data.contentId) {
        throw new Error('Either subscriptionTierId or contentId must be provided');
      }

      if (data.subscriptionTierId && data.contentId) {
        throw new Error('Cannot provide both subscriptionTierId and contentId');
      }

      // Step 1: Get payment info from backend to build payments structure
     
      
      const paymentInfoRequest = {
        creatorId: String(data.creatorId),
        coin: data.coin ? String(data.coin).toUpperCase() : 'SOL',
        ...(data.subscriptionTierId && { subscriptionTierId: String(data.subscriptionTierId) }),
        ...(data.contentId && { contentId: String(data.contentId) }),
      };
      
      
      // Call getPaymentInfo directly (avoiding circular reference)
      const paymentInfo = await apiData('post', API_ROUTES.TRANSACTIONS.PAYMENT_INFO, paymentInfoRequest);
      
     

      // Step 2: Build new request body format for /transactions/confirm-payment
      // Transform paymentInfo response to match backend expected format
      // Payment info API returns: { creator: {...}, admin: {...}, agent?: {...} }
      // Backend expects: { payments: { creator: {...}, admin: {...}, agent?: {...} } }
      
      
      // Build payments object from paymentInfo response
      // Handle both formats: { payments: {...} } or { creator: {...}, admin: {...} }
      let paymentsData = null;
      
      if (paymentInfo?.payments) {
        // Already in the correct format, but ensure coin is uppercase and remove percentage
        paymentsData = {};
        if (paymentInfo.payments.creator) {
          paymentsData.creator = {
            ...paymentInfo.payments.creator,
            amount: paymentInfo.payments.creator.amount,
            coin: paymentInfo.payments.creator.coin ? String(paymentInfo.payments.creator.coin).toUpperCase() : 'SOL',
          };
          delete paymentsData.creator.percentage;
        }
        if (paymentInfo.payments.admin) {
          paymentsData.admin = {
            ...paymentInfo.payments.admin,
            amount: paymentInfo.payments.admin.amount,
            coin: paymentInfo.payments.admin.coin ? String(paymentInfo.payments.admin.coin).toUpperCase() : 'SOL',
          };
          delete paymentsData.admin.percentage;
        }
        if (paymentInfo.payments.agent) {
          paymentsData.agent = {
            ...paymentInfo.payments.agent,
            amount: paymentInfo.payments.agent.amount,
            coin: paymentInfo.payments.agent.coin ? String(paymentInfo.payments.agent.coin).toUpperCase() : 'SOL',
          };
          delete paymentsData.agent.percentage;
        }
      } else if (paymentInfo?.data?.payments) {
        // Wrapped in data object, but ensure coin is uppercase and remove percentage
        paymentsData = {};
        if (paymentInfo.data.payments.creator) {
          paymentsData.creator = {
            ...paymentInfo.data.payments.creator,
            amount: paymentInfo.data.payments.creator.amount,
            coin: paymentInfo.data.payments.creator.coin ? String(paymentInfo.data.payments.creator.coin).toUpperCase() : 'SOL',
          };
          delete paymentsData.creator.percentage;
        }
        if (paymentInfo.data.payments.admin) {
          paymentsData.admin = {
            ...paymentInfo.data.payments.admin,
            amount: paymentInfo.data.payments.admin.amount,
            coin: paymentInfo.data.payments.admin.coin ? String(paymentInfo.data.payments.admin.coin).toUpperCase() : 'SOL',
          };
          delete paymentsData.admin.percentage;
        }
        if (paymentInfo.data.payments.agent) {
          paymentsData.agent = {
            ...paymentInfo.data.payments.agent,
            amount: paymentInfo.data.payments.agent.amount,
            coin: paymentInfo.data.payments.agent.coin ? String(paymentInfo.data.payments.agent.coin).toUpperCase() : 'SOL',
          };
          delete paymentsData.agent.percentage;
        }
      } else if (paymentInfo?.creator || paymentInfo?.admin) {
        // Transform from flat structure to nested payments structure
        // Remove percentage field and ensure coin is uppercase
        paymentsData = {};
        
        if (paymentInfo.creator) {
          paymentsData.creator = {
            ...paymentInfo.creator,
            // Use amount from payment-info (remove percentage if present)
            amount: paymentInfo.creator.amount,
            coin: paymentInfo.creator.coin ? String(paymentInfo.creator.coin).toUpperCase() : 'SOL',
          };
          // Remove percentage field if it exists
          delete paymentsData.creator.percentage;
        }
        
        if (paymentInfo.admin) {
          paymentsData.admin = {
            ...paymentInfo.admin,
            // Use amount from payment-info (remove percentage if present)
            amount: paymentInfo.admin.amount,
            coin: paymentInfo.admin.coin ? String(paymentInfo.admin.coin).toUpperCase() : 'SOL',
          };
          // Remove percentage field if it exists
          delete paymentsData.admin.percentage;
        }
        
        if (paymentInfo.agent) {
          paymentsData.agent = {
            ...paymentInfo.agent,
            // Use amount from payment-info (remove percentage if present)
            amount: paymentInfo.agent.amount,
            coin: paymentInfo.agent.coin ? String(paymentInfo.agent.coin).toUpperCase() : 'SOL',
          };
          // Remove percentage field if it exists
          delete paymentsData.agent.percentage;
        }
        
      }
      
      if (!paymentsData || (!paymentsData.creator && !paymentsData.admin)) {
        console.error('❌ [verifyAndProcessSolanaPayment] Payment info structure:', paymentInfo);
        throw new Error('Payment info response missing creator/admin data. Expected: { creator: {...}, admin: {...} } or { payments: { creator: {...}, admin: {...} } }');
      }

      const confirmPaymentPayload = {
        creatorId: Number(data.creatorId),
        tierId: data.subscriptionTierId ? Number(data.subscriptionTierId) : undefined,
        autoRenew: data.autoRenew !== undefined ? data.autoRenew : true,
        paymentMethod: 'solana',
        transactionHash: data.signature, // Use signature as transactionHash
        payments: paymentsData, // Use transformed payments structure
      };

      // For content purchases (PPV), include contentId and remove tierId
      if (data.contentId) {
        confirmPaymentPayload.contentId = String(data.contentId);
        delete confirmPaymentPayload.tierId;
      }

     

      // Step 3: Call new endpoint /transactions/confirm-payment
      const response = await apiData('post', API_ROUTES.TRANSACTIONS.CONFIRM_PAYMENT, confirmPaymentPayload);
      
     
      
      // Ensure response has the expected structure (same as old endpoint)
      // Backend should return: { success: boolean, data: {...}, message?: string }
      // If response doesn't have success/data, wrap it to maintain compatibility
      if (response && typeof response === 'object') {
        // If response already has success/data structure, return as-is
        if ('success' in response || 'data' in response) {
          return response;
        }
        // Otherwise, wrap it in the expected format
        return {
          success: true,
          data: response,
        };
      }
      
      return response;
    } catch (error) {
     
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to verify and process payment';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Check payment status by payment ID
   * @param {string} paymentId - Payment ID to check status for
   * @returns {Promise} Payment status response { status: 'pending'|'completed'|'failed', transactionHash?, message? }
   */
  checkPaymentStatus: async (paymentId) => {
    try {
      // Try to get payment status from backend
      const response = await apiData('get', `${API_ROUTES.TRANSACTIONS.CONFIRM_PAYMENT.replace('/confirm-payment', '')}/payment-status/${paymentId}`);
      return response;
    } catch (error) {
      // If endpoint doesn't exist (404), return pending status
      if (error.response?.status === 404) {
        return { status: 'pending', message: 'Payment status endpoint not available' };
      }
      throw error;
    }
  },

  /**
   * Confirm payment after transaction completion
   * @param {Object} data - ConfirmPaymentDto: { creatorId, tierId?, contentId?, autoRenew?, paymentMethod, transactionHash, payments: { creator, admin, agent? } }
   * @returns {Promise} { message, transactionId, subscriptionId? }
   */
  confirmPayment: async (data) => {
    try {
      const response = await apiData('post', API_ROUTES.TRANSACTIONS.CONFIRM_PAYMENT, data);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to confirm payment';
      
      // Parse array error messages
      let finalErrorMessage = errorMessage;
      if (Array.isArray(errorMessage)) {
        finalErrorMessage = errorMessage.join(', ');
      } else if (typeof errorMessage === 'object' && errorMessage !== null) {
        finalErrorMessage = JSON.stringify(errorMessage);
      }
      
      if (!error.isAuthError) {
        toast.error(finalErrorMessage);
      }
      throw error;
    }
  },

  /**
   * Subscribe to a creator with a specific tier
   * @param {Object} data - { creatorId: number, tierId: number, autoRenew?: boolean }
   * @returns {Promise} Subscription response
   */
  subscribeToCreator: async (data) => {
    try {
      const response = await apiData('post', API_ROUTES.SUBSCRIPTION.SUBSCRIBE, data);
      // toast.success('Subscribed successfully!');
      
      
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to subscribe';
      
      const status = error.response?.status;
      
      // For 401 errors on subscribe, return error object instead of throwing
      // This prevents the error from bubbling up to error boundary and triggering logout
      // Similar to how followCreator handles 401 errors
      if (status === 401) {
        console.warn('401 error on subscribe - authentication issue but not triggering logout');
        return {
          success: false,
          error: true,
          message: errorMessage,
          status: 401
        };
      }
      
      // Don't show toast for "already subscribed" errors - handle it in component
      if (!error.isAuthError && !errorMessage.toLowerCase().includes('already subscribed')) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Unsubscribe from a creator
   * @param {Object} data - { creatorId: number }
   * @returns {Promise} Unsubscribe response
   */
  unsubscribeFromCreator: async (data) => {
    try {
      const response = await apiData('post', API_ROUTES.SUBSCRIPTION.UNSUBSCRIBE, data);
      toast.success('Unsubscribed successfully!');
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to unsubscribe';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Delete subscription
   * @param {number} creatorId - Creator ID to unsubscribe from
   * @returns {Promise} Delete response
   */
  deleteSubscription: async (creatorId) => {
    try {
      const response = await apiData('delete', API_ROUTES.SUBSCRIPTION.DELETE_SUBSCRIPTION(creatorId));
      toast.success('Subscription deleted successfully!');
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to delete subscription';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  // ============================================
  // FAN
  // ============================================

  /**
   * Get trending content for fans
   * @returns {Promise} Array of trending creator content
   */
  getTrendingContent: async () => {
    try {
      const response = await apiData('get', API_ROUTES.FAN.TRENDING_CONTENT);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch trending content';
      
      // Only show toast for non-auth errors (401/403 are handled by redirects)
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get fan feed (all posts from subscribed creators and public content)
   * @param {number} page - Page number (default: 1)
   * @param {number} pageSize - Items per page (default: 20)
   * @returns {Promise} Feed response with items array, total, page, pageSize, totalPages
   */
  getFanFeed: async (page = 1, pageSize = 20) => {
    try {
      const url = API_ROUTES.FAN.FEED;
      const response = await apiData('get', url, null, { page, pageSize });
      return response;
    } catch (error) {
      
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch feed';
      
      // Only show toast for non-auth errors (401/403 are handled by redirects)
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get feed for a specific subscribed creator
   * @param {string|number} creatorId - Creator ID
   * @param {number} page - Page number (default: 1)
   * @param {number} pageSize - Items per page (default: 20)
   * @returns {Promise} Feed response with items array, total, page, pageSize, totalPages
   */
  getSubscribedCreatorFeed: async (creatorId, page = 1, pageSize = 20) => {
    try {
      const response = await apiData('get', API_ROUTES.FAN.SUBSCRIBED_CREATOR_FEED(creatorId), null, { page, pageSize });
      return response;
    } catch (error) {
      const status = error.response?.status;
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch creator feed';
      
      // Handle 404 gracefully - return empty feed instead of throwing
      // This prevents logout when subscription feed endpoint doesn't exist
      if (status === 404) {
        console.warn(`404 error on subscription feed for creator ${creatorId} - returning empty feed`);
        return {
          items: [],
          total: 0,
          page: page,
          pageSize: pageSize,
          totalPages: 0
        };
      }
      
      // For 401 errors, return error object instead of throwing to prevent logout
      if (status === 401) {
        console.warn('401 error on subscription feed - authentication issue but not triggering logout');
        return {
          success: false,
          error: true,
          message: errorMessage,
          status: 401,
          items: [],
          total: 0,
          page: page,
          pageSize: pageSize,
          totalPages: 0
        };
      }
      
      // Don't show toast for 404 (already handled above) - handle gracefully
      if (!error.isAuthError && status !== 404) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get feed for a specific creator (works for both followed and/or subscribed creators)
   * @param {string|number} creatorId - Creator ID
   * @param {number} page - Page number (default: 1)
   * @param {number} pageSize - Items per page (default: 20)
   * @returns {Promise} Feed response with items array, total, page, pageSize, totalPages
   */
  getCreatorFeed: async (creatorId, page = 1, pageSize = 20) => {
    try {
      const response = await apiData('get', API_ROUTES.FAN.FEED_CREATOR(creatorId), null, { page, pageSize });
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch creator feed';
      
      // Don't show toast for 404 (not following/subscribed) - handle gracefully
      if (!error.isAuthError && error.response?.status !== 404) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },
  /**
   * Get upcoming subscription renewals
   * @returns {Promise} Array of upcoming renewal objects with creatorId, fullName, username, profileImage, renewalDate, renewalDateFormatted
   */
  getUpcomingRenewals: async () => {
    try {
      const response = await apiData('get', API_ROUTES.FAN.UPCOMING_RENEWALS);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch upcoming renewals';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get creator profile data
   * @param {string|number} creatorId - Creator ID
   * @returns {Promise} Creator profile data with creatorId, creatorName, creatorUsername, creatorProfileImage, subscribers, monthlyPrice, totalEarnings, contentPreviewImage, isFollowed, isSubscribed
   */
  getCreatorProfile: async (creatorId) => {
    try {
      const response = await apiData('get', API_ROUTES.FAN.CREATOR_PROFILE(creatorId));
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch creator profile';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Add a view to a post (for videos only)
   * @param {string|number} postId - Post ID
   * @returns {Promise} View response
   */
  addView: async (postId) => {
    try {
      const response = await apiCall('post', API_ROUTES.FAN.ADD_VIEW(postId), {}, null, {});
      return response.data;
    } catch (error) {
      // Silently fail for view tracking - don't show errors to user
      console.error('Failed to add view:', error);
      throw error;
    }
  },

  /**
   * Get transaction history for the authenticated fan
   * @param {number} page - Page number (default: 1)
   * @param {number} pageSize - Items per page (default: 20, max: 100)
   * @param {string} transactionType - Filter by type: 'subscription', 'ppv', 'tip' (optional)
   * @returns {Promise} Transaction history response with items, total, page, pageSize, totalPages
   */
  getTransactionHistory: async (page = 1, pageSize = 20, transactionType = null) => {
    try {
      const params = { page, pageSize };
      if (transactionType) {
        params.transactionType = transactionType;
      }
      const response = await apiData('get', API_ROUTES.FAN.TRANSACTIONS_HISTORY, null, params);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch transaction history';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get transaction statistics for the authenticated fan
   * @returns {Promise} Transaction stats with totalTransactions, totalSpentCrypto, totalSpentUsd, subscriptionsCount, ppvCount, tipsCount
   */
  getTransactionStats: async () => {
    try {
      const response = await apiData('get', API_ROUTES.FAN.TRANSACTIONS_STATS);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch transaction statistics';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },
  /**
   * Get list of creators you are following
   * @returns {Promise} Array of following objects with id, username, fullName, profileImage
   */
  getFollowing: async () => {
    try {
      const response = await apiData('get', API_ROUTES.FOLLOW.FOLLOWING);
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch following list';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Follow a creator
   * @param {number} creatorId - Creator ID to follow
   * @returns {Promise} Follow response with success, message, and followId
   */
  followCreator: async (creatorId) => {
    try {
      const response = await apiData('post', API_ROUTES.FOLLOW.FOLLOW(creatorId));
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to follow creator';
      
      const status = error.response?.status;
      
      // For 401 errors on follow, return error object instead of throwing
      // This prevents the error from bubbling up to error boundary and triggering logout
      if (status === 401) {
        console.warn('401 error on follow - authentication issue but not triggering logout');
        return {
          success: false,
          error: true,
          message: errorMessage,
          status: 401
        };
      }
      
      // Don't show toast for conflict errors (already following) - handled in component
      if (!error.isAuthError && status !== 409) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Unfollow a creator
   * @param {number} creatorId - Creator ID to unfollow
   * @returns {Promise} Unfollow response with success and message
   */
  unfollowCreator: async (creatorId) => {
    try {
      const response = await apiData('delete', API_ROUTES.FOLLOW.UNFOLLOW(creatorId));
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to unfollow creator';
      
      const status = error.response?.status;
      
      // For 401 errors on unfollow, return error object instead of throwing
      // This prevents the error from bubbling up to error boundary and triggering logout
      if (status === 401) {
        console.warn('401 error on unfollow - authentication issue but not triggering logout');
        return {
          success: false,
          error: true,
          message: errorMessage,
          status: 401
        };
      }
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  // ============================================
  // CONTENT
  // ============================================

  /**
   * Purchase PPV (Pay Per View) content
   * @param {string|number} contentId - Content ID to purchase
   * @returns {Promise} Purchase response
   */
  purchasePPVContent: async (contentId) => {
    try {
      const response = await apiData('post', API_ROUTES.CONTENT.PURCHASE(contentId));
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to purchase content';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  // ============================================
  // COMMENTS
  // ============================================

  /**
   * Get comments for a specific content
   * @param {string|number} contentId - Content ID to get comments for
   * @returns {Promise} Array of comments
   */
  getContentComments: async (contentId) => {
    try {
      const response = await apiData('get', API_ROUTES.COMMENT.GET_BY_CONTENT(contentId));
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch comments';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },
  // ============================================
  // CREATOR AGENT
  // ============================================

  /**
   * Get creator's current active agent contract
   * @returns {Promise} Current agent contract or null if no active contract
   */
  getMyAgent: async () => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.MY_AGENT);
      return response; // Can be null if no active contract
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch current agent';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Creator requests to join an agent
   * @param {string} agentIdentifier - Agent's username, referral code, or user ID
   * @param {number} proposedCommissionPercent - Proposed commission percentage
   * @param {number} proposedLockPeriodMonths - Proposed lock period in months
   * @returns {Promise} Request response
   */
  requestAgent: async (agentIdentifier, proposedCommissionPercent, proposedLockPeriodMonths) => {
    try {
      const response = await apiData('post', API_ROUTES.CREATOR.REQUEST_AGENT, {
        agentIdentifier,
        proposedCommissionPercent,
        proposedLockPeriodMonths,
      });
      toast.success('Request sent successfully! Waiting for agent approval.');
      return response;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to send request';
      
      // Handle specific error cases
      if (error.response?.status === 400) {
        const message = error.response?.data?.message || errorMessage;
        toast.error(message);
      } else if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Search for agents
   * @returns {Promise} Array of agents
   */
  searchAgents: async () => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.SEARCH_AGENTS);
      return response || [];
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch agents';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get creator agent notifications
   * Returns notifications for:
   * - Agent set terms
   * - Agent approved request
   * - Agent rejected request
   * - Lock period expired
   * - Left agent confirmation
   * @returns {Promise} Array of agent notifications
   */
  getCreatorAgentNotifications: async () => {
    try {
      const response = await apiData('get', API_ROUTES.CREATOR.AGENT_NOTIFICATIONS);
      return response || [];
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch agent notifications';
      
      // Don't show toast for 404 or auth errors
      if (!error.isAuthError && error.response?.status !== 404) {
        console.error('Failed to fetch agent notifications:', errorMessage);
      }
      return [];
    }
  },

  // ============================================
  // AGENT PLANS (PUBLIC)
  // ============================================

  /**
   * Get all active plans from all agents
   * @returns {Promise} Array of active plans
   */
  getAllAgentPlans: async () => {
    try {
      const response = await apiData('get', API_ROUTES.AGENT.PLANS_ALL); // Requires authentication
      return response || [];
    } catch (error) {
      // Don't show toast for 404 - endpoint may not be implemented yet
      // Return empty array for 404 errors so page can still function
      if (error.response?.status === 404) {
        console.warn('Agent plans endpoint not available (404)');
        return [];
      }
      
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch agent plans';
      
      // Only show toast for non-404 errors
      if (!error.isAuthError && error.response?.status !== 404) {
        toast.error(errorMessage);
      }
      // For other errors, still throw so caller can handle
      throw error;
    }
  },

  // ============================================
  // NOTIFICATIONS
  // ============================================

  /**
   * Get agent-related notifications for the current user
   * Includes notifications for:
   * - Creator signup via referral (agent receives)
   * - Agent set terms (creator receives)
   * - Creator request to join (agent receives)
   * - Agent approval (creator receives)
   * - Agent rejection (creator receives)
   * - Lock period expiry (creator receives)
   * - Creator left (agent receives)
   * @returns {Promise} Array of agent-related notifications
   */
  getAgentNotifications: async () => {
    try {
      const response = await apiData('get', API_ROUTES.NOTIFICATION.GET_AGENT_NOTIFICATIONS);
      return response || [];
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch agent notifications';
      
      if (!error.isAuthError) {
        toast.error(errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get user notifications for the current user
   * @returns {Promise} Array of user notifications
   */
  getUserNotifications: async () => {
    try {
      const response = await apiData('get', API_ROUTES.NOTIFICATION.GET_USER_NOTIFICATIONS);
      return response || [];
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch user notifications';
      
      // Don't show toast for auth errors (401/403 are handled by redirects)
      if (!error.isAuthError) {
        console.error('Failed to fetch user notifications:', errorMessage);
      }
      throw error;
    }
  },

  /**
   * Get unread notification count for the current user
   * @returns {Promise} Unread count number
   */
  getUnreadNotificationCount: async () => {
    try {
      const response = await apiData('get', API_ROUTES.NOTIFICATION.UNREAD_COUNT);
      return response || 0;
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch unread notification count';
      
      // Don't show toast for auth errors (401/403 are handled by redirects)
      if (!error.isAuthError) {
        console.error('Failed to fetch unread notification count:', errorMessage);
      }
      throw error;
    }
  },

  // ============================================
  // ADMIN - TOKENS
  // ============================================
  /**
   * Get active tokens (public endpoint, no auth required)
   * Used to display available payment tokens in the frontend
   * @returns {Promise<Array>} Array of active token objects
   */
  getActiveTokens: async () => {
    try {
      const response = await apiData('get', API_ROUTES.ADMIN.TOKENS.ACTIVE);
      // Backend returns: { tokens: [...], count: number }
      return response?.tokens || [];
    } catch (error) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to fetch active tokens';
      
      // Don't show toast for this error as it's not critical
      // Fallback to default tokens if backend fails
      console.warn('Failed to fetch active tokens from backend:', errorMessage);
      throw error;
    }
  },

  // ============================================
  // HOMEPAGE
  // ============================================
  /**
   * Get homepage content (public endpoint, no auth required)
   * @returns {Promise<Object>} Homepage content data
   */
  getHomepageContent: async () => {
    try {
      const response = await apiData('get', API_ROUTES.HOMEPAGE.CONTENT, null, null, {}, true);
      return response || {
        hero: null,
        statistics: null,
        features: null,
        pricing: null,
        cta: null,
        footer: null,
      };
    } catch (error) {
      // Don't show toast for this error as it's not critical
      // Return default structure if backend fails
      console.warn('Failed to fetch homepage content:', error.message);
      return {
        hero: null,
        statistics: null,
        features: null,
        pricing: null,
        cta: null,
        footer: null,
      };
    }
  },

  // ============================================
  // CONTACT
  // ============================================

  /**
   * Send contact form message
   * @param {Object} data - { name, email, subject, message }
   * @returns {Promise} Contact form response
   */
  sendContactMessage: async (data) => {
    try {
      // Contact endpoint doesn't require authentication - skip auth headers
      const response = await apiData('post', API_ROUTES.CONTACT.SEND_MESSAGE, data, null, {}, true);
      
      // Backend returns: { success: true, message: string }
      return response;
    } catch (error) {
      // Handle validation errors (400) - backend returns array of error messages
      if (error.response?.status === 400) {
        const backendData = error.response?.data || {};
        const errorMessages = Array.isArray(backendData.message) 
          ? backendData.message 
          : [backendData.message || 'Validation error'];
        
        // Create a formatted error with all validation messages
        const formattedError = new Error(errorMessages.join(', '));
        formattedError.validationErrors = errorMessages;
        throw formattedError;
      }
      
      // Handle other errors
      const backendData = error.response?.data || {};
      const errorMessage = 
        backendData.message ||
        error.message ||
        'Failed to send message. Please try again.';
      
      throw new Error(errorMessage);
    }
  },
};

/**
 * Export helper functions for direct use
 */
export { getAuthHeaders, apiCall, apiData };

/**
 * Get stored authentication token from cookies
 * @returns {string|null} Authentication token
 */
export const getAuthToken = () => {
  if (typeof window === 'undefined') return null;
  return cookieUtils.getAccessToken() || null;
};

/**
 * Check if user is authenticated
 * @returns {boolean} True if token exists
 */
export const isAuthenticated = () => {
  return !!getAuthToken();
};

/**
 * Export default as api object
 */
export default api;
