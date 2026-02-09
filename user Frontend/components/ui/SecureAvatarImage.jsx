"use client";

import { useEffect, useRef, useState, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { cookieUtils } from '@/lib/cookies';

/**
 * SecureAvatarImage Component
 * Uses image URL directly in img tag - backend security blocks opening in new tab
 * 
 * @param {Object} props
 * @param {string|null} props.userId - User ID (null for current user)
 * @param {string} props.fallback - Fallback image URL
 * @param {string} props.alt - Alt text
 * @param {string} props.className - CSS classes
 * @param {number} props.size - Size in pixels (default: 40)
 */
export function SecureAvatarImage({
  userId = null,
  fallback = null,
  alt = 'Profile',
  className = '',
  size = 40,
  ...props
}) {
  const [imageUrl, setImageUrl] = useState(null);
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const blobUrlRef = useRef(null);
  const isMountedRef = useRef(true);
  const retryCountRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    retryCountRef.current = 0;
    setHasError(false);

    const loadImage = async () => {
      try {
        setIsLoading(true);
        
        // Get token from cookies (we're using cookies now, not sessionStorage)
        const authToken = typeof window !== 'undefined' 
          ? cookieUtils.getAccessToken() 
          : null;

        if (!authToken) {
          throw new Error('No authentication token found');
        }

        // Set auth token in cookie for API route to access (API route expects 'token' cookie)
        // This prevents token exposure in URL
        const isSecure = window.location.protocol === 'https:';
        document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
        
        // Use Next.js API route proxy - this URL will be blocked if opened in new tab
        // The proxy reads token from cookie (not exposed in URL)
        let proxyUrl = '/api/profile-image';
        if (userId) {
          proxyUrl += `?userId=${userId}`;
        }
        
        // Store the proxy URL directly - no token in URL, no blob URL
        // When opened in new tab, API route will block it (missing/invalid referer)
        if (isMountedRef.current) {
          setImageUrl(proxyUrl);
          setIsLoading(false);
        }
        
      } catch (err) {
        console.error('[SecureAvatarImage] Error loading image:', err);
        if (isMountedRef.current) {
          setHasError(true);
          setIsLoading(false);
          setImageUrl(null);
        }
      }
    };

    loadImage();

    return () => {
      isMountedRef.current = false;
      // Clean up blob URL on unmount
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [userId]);

  // Handle image error - don't retry, just mark as error and hide immediately
  const handleError = useCallback((e) => {
    // Prevent infinite retry loop - only handle error once
    if (hasError || retryCountRef.current >= 1) {
      e.target.style.display = 'none';
      e.target.src = ''; // Clear src to prevent retries
      return;
    }
    
    retryCountRef.current += 1;
    setHasError(true);
    setIsLoading(false);
    // Immediately hide the image element and clear src to prevent browser retries
    e.target.style.display = 'none';
    e.target.src = ''; // Clear src to prevent browser from retrying
    setImageUrl(null); // Clear imageUrl state
  }, [hasError]);

  // Don't render image if there's an error or no valid URL
  // Let AvatarFallback handle the display (shows first letter)
  if (hasError || !imageUrl || imageUrl.trim() === '') {
    return null;
  }
  
  return (
    <img
      src={imageUrl}
      alt={alt}
      className={cn("aspect-square object-cover rounded-full", className)}
      style={{ 
        width: size, 
        height: size,
        userSelect: 'none',
        ...props.style 
      }}
      // 🔒 Security: Prevent easy extraction
      onContextMenu={(e) => e.preventDefault()}
      draggable={false}
      onAuxClick={(e) => {
        if (e.button === 1) e.preventDefault(); // Middle mouse button
      }}
      onMouseDown={(e) => {
        // Prevent Ctrl+click (Windows) or Cmd+click (Mac) from opening in new tab
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
        }
      }}
      onError={handleError}
      onLoad={() => {
        // Reset error state if image loads successfully
        if (hasError) {
          setHasError(false);
          retryCountRef.current = 0;
        }
      }}
      {...props}
    />
  );
}
