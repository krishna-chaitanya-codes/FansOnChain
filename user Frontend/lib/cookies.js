/**
 * ============================================
 * COOKIE UTILITIES
 * ============================================
 * Secure cookie management for authentication tokens
 * 
 * Cookies persist across browser sessions (unlike sessionStorage)
 * and are automatically sent with requests when credentials: 'include' is used
 */

import Cookies from 'js-cookie';

const COOKIE_OPTIONS = {
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax', // Changed from 'strict' to 'lax' to allow cookies on redirects from external apps
  expires: 7, // 7 days (align with JWT_EXPIRES_IN)
  path: '/', // Ensure cookie is available site-wide
};

export const cookieKeys = {
  accessToken: 'accessToken',
  sessionId: 'sessionId', // Optional: extract from JWT if needed
  phantomDappKeyPair: 'phantom_dapp_keypair', // For Phantom wallet connection (shared across browser contexts)
};

export const cookieUtils = {
  /**
   * Set access token in cookie
   * @param {string} token - JWT access token
   */
  setAccessToken(token) {
    Cookies.set(cookieKeys.accessToken, token, COOKIE_OPTIONS);
  },

  /**
   * Get access token from cookie
   * @returns {string|undefined} Access token or undefined if not found
   */
  getAccessToken() {
    return Cookies.get(cookieKeys.accessToken);
  },

  /**
   * Remove access token cookie
   */
  removeAccessToken() {
    Cookies.remove(cookieKeys.accessToken, { path: '/' });
  },

  /**
   * Set session ID in cookie (optional, extracted from JWT)
   * @param {string} sessionId - Session ID
   */
  setSessionId(sessionId) {
    Cookies.set(cookieKeys.sessionId, sessionId, COOKIE_OPTIONS);
  },

  /**
   * Get session ID from cookie
   * @returns {string|undefined} Session ID or undefined if not found
   */
  getSessionId() {
    return Cookies.get(cookieKeys.sessionId);
  },

  /**
   * Remove session ID cookie
   */
  removeSessionId() {
    Cookies.remove(cookieKeys.sessionId, { path: '/' });
  },

  /**
   * Set Phantom dApp keypair in cookie (survives browser redirects)
   * @param {Object} keypair - { publicKey: string, secretKey: string }
   */
  setPhantomDappKeyPair(keypair) {
    if (!keypair?.publicKey || !keypair?.secretKey) {
      console.warn('⚠️ Invalid keypair provided to setPhantomDappKeyPair');
      return;
    }
    try {
      const keypairJson = JSON.stringify(keypair);
      // Check size (cookie limit is ~4KB)
      if (keypairJson.length > 3500) {
        console.error('❌ Keypair too large for cookie:', keypairJson.length);
        return;
      }
      Cookies.set(cookieKeys.phantomDappKeyPair, keypairJson, COOKIE_OPTIONS);
    } catch (error) {
      console.error('❌ Failed to set Phantom dApp keypair in cookie:', error);
    }
  },

  /**
   * Get Phantom dApp keypair from cookie
   * @returns {Object|null} { publicKey: string, secretKey: string } or null
   */
  getPhantomDappKeyPair() {
    try {
      const keypairStr = Cookies.get(cookieKeys.phantomDappKeyPair);
      if (!keypairStr) return null;
      return JSON.parse(keypairStr);
    } catch (error) {
      console.error('❌ Failed to get Phantom dApp keypair from cookie:', error);
      return null;
    }
  },

  /**
   * Remove Phantom dApp keypair cookie
   */
  removePhantomDappKeyPair() {
    Cookies.remove(cookieKeys.phantomDappKeyPair, { path: '/' });
  },

  /**
   * Clear all authentication cookies
   */
  clearAll() {
    this.removeAccessToken();
    this.removeSessionId();
    this.removePhantomDappKeyPair();
  },
};

