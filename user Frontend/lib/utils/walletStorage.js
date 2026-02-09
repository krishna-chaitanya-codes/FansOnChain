/**
 * Wallet Storage Utilities
 * Persists wallet connection state across page reloads and redirects
 */

const WALLET_STORAGE_KEY = 'phantom_wallet_connection';
const PHANTOM_REDIRECT_KEY = 'phantom_redirect_state';

/**
 * Save wallet connection state to localStorage
 */
export function saveWalletState(walletState) {
  if (typeof window === 'undefined') return;
  
  try {
    const stateToSave = {
      walletName: walletState.walletName,
      accountAddress: walletState.accountAddress,
      isManualEntry: walletState.isManualEntry || false,
      timestamp: Date.now(),
    };
    localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(stateToSave));
  } catch (error) {
    console.error('Failed to save wallet state:', error);
  }
}

/**
 * Load wallet connection state from localStorage
 */
export function loadWalletState() {
  if (typeof window === 'undefined') return null;
  
  try {
    const saved = localStorage.getItem(WALLET_STORAGE_KEY);
    if (!saved) return null;
    
    const state = JSON.parse(saved);
    
    // Check if state is older than 24 hours (expire old states)
    const maxAge = 24 * 60 * 60 * 1000; // 24 hours
    if (Date.now() - state.timestamp > maxAge) {
      localStorage.removeItem(WALLET_STORAGE_KEY);
      return null;
    }
    
    return state;
  } catch (error) {
    console.error('Failed to load wallet state:', error);
    return null;
  }
}

/**
 * Clear wallet connection state
 */
export function clearWalletState() {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.removeItem(WALLET_STORAGE_KEY);
    localStorage.removeItem(PHANTOM_REDIRECT_KEY);
  } catch (error) {
    console.error('Failed to clear wallet state:', error);
  }
}

/**
 * Save redirect state before redirecting to Phantom
 */
export function saveRedirectState(currentUrl) {
  if (typeof window === 'undefined') return;
  
  try {
    const redirectState = {
      originalUrl: currentUrl,
      timestamp: Date.now(),
      redirecting: true,
    };
    sessionStorage.setItem(PHANTOM_REDIRECT_KEY, JSON.stringify(redirectState));
  } catch (error) {
    console.error('Failed to save redirect state:', error);
  }
}

/**
 * Check if we're returning from Phantom redirect
 */
export function isReturningFromPhantom() {
  if (typeof window === 'undefined') return false;
  
  try {
    const redirectState = sessionStorage.getItem(PHANTOM_REDIRECT_KEY);
    if (!redirectState) return false;
    
    const state = JSON.parse(redirectState);
    
    // Check if redirect was recent (within 5 minutes)
    const maxAge = 5 * 60 * 1000; // 5 minutes
    if (Date.now() - state.timestamp > maxAge) {
      sessionStorage.removeItem(PHANTOM_REDIRECT_KEY);
      return false;
    }
    
    return state.redirecting === true;
  } catch (error) {
    console.error('Failed to check redirect state:', error);
    return false;
  }
}

/**
 * Clear redirect state after handling return
 */
export function clearRedirectState() {
  if (typeof window === 'undefined') return;
  
  try {
    sessionStorage.removeItem(PHANTOM_REDIRECT_KEY);
  } catch (error) {
    console.error('Failed to clear redirect state:', error);
  }
}

