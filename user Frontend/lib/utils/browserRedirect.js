/**
 * Browser Redirect Utilities
 * Handles redirecting from Phantom browser back to Chrome/Safari
 * Similar to Magic Eden's implementation
 */

/**
 * Detect if we're in Phantom's in-app browser
 */
export function isInPhantomBrowser() {
  if (typeof window === 'undefined') return false;
  
  // Check for Phantom browser indicators
  const userAgent = navigator.userAgent || '';
  const isPhantomUA = /Phantom/i.test(userAgent);
  const hasPhantomProvider = typeof window.phantom !== 'undefined';
  const hasPhantomSolana = typeof window.phantom?.solana !== 'undefined';
  
  return isPhantomUA || hasPhantomProvider || hasPhantomSolana;
}

/**
 * Get the original browser URL from sessionStorage
 * This is stored before redirecting to Phantom
 */
export function getOriginalBrowserUrl() {
  if (typeof window === 'undefined') return null;
  
  try {
    const stored = sessionStorage.getItem('phantom_original_browser_url');
    if (!stored) return null;
    
    const data = JSON.parse(stored);
    
    // Check if stored URL is recent (within 10 minutes)
    const maxAge = 10 * 60 * 1000; // 10 minutes
    if (Date.now() - data.timestamp > maxAge) {
      sessionStorage.removeItem('phantom_original_browser_url');
      return null;
    }
    
    return data.url;
  } catch (error) {
    console.error('Failed to get original browser URL:', error);
    return null;
  }
}

/**
 * Store the original browser URL before redirecting to Phantom
 */
export function saveOriginalBrowserUrl() {
  if (typeof window === 'undefined') return;
  
  try {
    const currentUrl = window.location.href;
    const data = {
      url: currentUrl,
      timestamp: Date.now(),
    };
    sessionStorage.setItem('phantom_original_browser_url', JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save original browser URL:', error);
  }
}

/**
 * Redirect back to Chrome/Safari browser
 * Uses different methods for Android and iOS
 */
export function redirectToOriginalBrowser(targetUrl) {
  if (typeof window === 'undefined') return;
  
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isAndroid = /Android/i.test(navigator.userAgent);
  
  if (isAndroid) {
    // Android: Use intent:// URL to open in Chrome
    // Format: intent://[host]/[path]#Intent;scheme=https;package=com.android.chrome;end
    try {
      const url = new URL(targetUrl);
      const intentUrl = `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(targetUrl)};end`;
      
      window.location.href = intentUrl;
      
      // Fallback: Try direct URL after a short delay
      setTimeout(() => {
        if (document.visibilityState === 'visible') {
          window.location.href = targetUrl;
        }
      }, 1000);
    } catch (error) {
      console.error('Intent URL error, using direct redirect:', error);
      window.location.href = targetUrl;
    }
  } else if (isIOS) {
    // iOS: Use universal link or direct URL
    // Safari should handle https:// URLs automatically
    window.location.href = targetUrl;
  } else {
    // Desktop or unknown: Use direct redirect
    window.location.href = targetUrl;
  }
}

/**
 * Check if we should redirect to original browser
 * Called on callback page to detect if we're in Phantom browser
 */
export function shouldRedirectToOriginalBrowser() {
  if (typeof window === 'undefined') return false;
  
  // Only redirect if we're in Phantom browser
  if (!isInPhantomBrowser()) {
    return false;
  }
  
  // Check if we have an original browser URL stored
  const originalUrl = getOriginalBrowserUrl();
  return !!originalUrl;
}

/**
 * Handle redirect from Phantom browser back to Chrome/Safari
 * Call this on the callback page
 */
export function handlePhantomBrowserRedirect() {
  if (typeof window === 'undefined') return;
  
  // Check if we should redirect
  if (!shouldRedirectToOriginalBrowser()) {
    return;
  }
  
  // Get the original URL
  const originalUrl = getOriginalBrowserUrl();
  if (!originalUrl) {
    return;
  }
  
  // Parse the original URL and add callback params
  try {
    const originalUrlObj = new URL(originalUrl);
    const currentUrlObj = new URL(window.location.href);
    
    // Copy all params from current URL (callback params) to original URL
    currentUrlObj.searchParams.forEach((value, key) => {
      originalUrlObj.searchParams.set(key, value);
    });
    
    // Add hash params if any
    if (currentUrlObj.hash) {
      originalUrlObj.hash = currentUrlObj.hash;
    }
    
    const redirectUrl = originalUrlObj.toString();
    
    // Redirect immediately
    redirectToOriginalBrowser(redirectUrl);
  } catch (error) {
    // Fallback: redirect to home
    redirectToOriginalBrowser(originalUrl);
  }
}

