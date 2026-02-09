/**
 * Image URL Utility
 * Converts relative image URLs to absolute URLs using the backend API URL
 */

import { BASE_API_URL } from '@/lib/api/routes';

/**
 * Get absolute image URL
 * If URL is already absolute (starts with http), returns as-is
 * If URL is relative, prepends BASE_API_URL
 * @param {string} url - Image URL (relative or absolute)
 * @returns {string} Absolute image URL
 */
export const getImageUrl = (url) => {
  if (!url) return null;
  
  // If already absolute URL, return as-is
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // If it's a data URL, return as-is
  if (url.startsWith('data:')) {
    return url;
  }
  
  // If relative URL, prepend BASE_API_URL
  // Keep the leading slash to preserve the path structure
  // This handles URLs like /uploads/users/...?v=123 correctly
  return `${BASE_API_URL}${url.startsWith('/') ? url : '/' + url}`;
};

/**
 * Convert absolute URL back to relative path
 * Useful when editing content - backend expects relative paths
 * @param {string} url - Absolute or relative URL
 * @returns {string} Relative URL path
 */
export const getRelativeUrl = (url) => {
  if (!url) return null;
  
  // If it's already a relative URL, return as-is
  if (url.startsWith('/')) {
    return url;
  }
  
  // If it's a data URL, return as-is
  if (url.startsWith('data:')) {
    return url;
  }
  
  // If it's an absolute URL, extract the path
  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const urlObj = new URL(url);
      return urlObj.pathname + urlObj.search; // Include query parameters
    } catch {
      // If URL parsing fails, try to extract path manually
      const match = url.match(/^https?:\/\/[^\/]+(\/.*)$/);
      return match ? match[1] : url;
    }
  }
  
  // If it doesn't start with /, assume it's relative and add /
  return url.startsWith('/') ? url : '/' + url;
};

/**
 * Check if image URL is valid
 * @param {string} url - Image URL to validate
 * @returns {boolean} True if URL is valid
 */
export const isValidImageUrl = (url) => {
  if (!url) return false;
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
  } catch {
    // If URL parsing fails, check if it's a relative path
    return url.startsWith('/') || url.length > 0;
  }
};

