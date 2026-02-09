/**
 * Device Detection Utilities
 * Detects mobile/tablet devices based on screen resolution and user agent
 */

/**
 * Check if device is mobile or tablet based on screen resolution
 * Mobile: width <= 768px
 * Tablet: width > 768px and <= 1024px
 * Desktop: width > 1024px
 */
export function isMobileOrTablet() {
  if (typeof window === 'undefined') return false;
  
  const width = window.innerWidth || window.screen.width;
  const height = window.innerHeight || window.screen.height;
  
  // Check by screen resolution
  const isMobileByResolution = width <= 768;
  const isTabletByResolution = width > 768 && width <= 1024;
  
  // Also check user agent for additional detection
  const userAgent = navigator.userAgent || navigator.vendor || window.opera;
  const isMobileByUA = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase());
  
  return isMobileByResolution || isTabletByResolution || isMobileByUA;
}

/**
 * Check if device is mobile (not tablet)
 */
export function isMobile() {
  if (typeof window === 'undefined') return false;
  
  const width = window.innerWidth || window.screen.width;
  const isMobileByResolution = width <= 768;
  
  const userAgent = navigator.userAgent || navigator.vendor || window.opera;
  const isMobileByUA = /android|webos|iphone|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase());
  const isTabletByUA = /ipad/i.test(userAgent.toLowerCase());
  
  return (isMobileByResolution || isMobileByUA) && !isTabletByUA;
}

/**
 * Check if device is tablet
 */
export function isTablet() {
  if (typeof window === 'undefined') return false;
  
  const width = window.innerWidth || window.screen.width;
  const isTabletByResolution = width > 768 && width <= 1024;
  
  const userAgent = navigator.userAgent || navigator.vendor || window.opera;
  const isTabletByUA = /ipad/i.test(userAgent.toLowerCase());
  
  return isTabletByResolution || isTabletByUA;
}

/**
 * Check if device is desktop
 */
export function isDesktop() {
  if (typeof window === 'undefined') return true; // Default to desktop on server
  
  return !isMobileOrTablet();
}

/**
 * Get device type
 */
export function getDeviceType() {
  if (typeof window === 'undefined') return 'desktop';
  
  if (isMobile()) return 'mobile';
  if (isTablet()) return 'tablet';
  return 'desktop';
}

