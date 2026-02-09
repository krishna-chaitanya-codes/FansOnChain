/**
 * SafeImage Component
 * Handles images from private IPs and external sources safely
 * Falls back to regular img tag when Next.js Image component has issues
 */

'use client';

import Image from 'next/image';
import { useState } from 'react';

/**
 * Safe Image Component that handles private IPs and external sources
 * @param {Object} props - Image props
 * @param {string} props.src - Image source URL
 * @param {string} props.alt - Alt text
 * @param {boolean} [props.useFallback] - Force use of regular img tag
 */
export function SafeImage({ src, alt, useFallback = false, ...props }) {
  const [useImgTag, setUseImgTag] = useState(useFallback);
  const [hasError, setHasError] = useState(false);

  // Check if URL is from private IP or localhost
  const isPrivateIP = (url) => {
    if (!url) return false;
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;
      
      // Check for private IP ranges
      if (hostname.startsWith('192.168.') || 
          hostname.startsWith('10.') || 
          hostname.startsWith('172.16.') ||
          hostname.startsWith('172.17.') ||
          hostname.startsWith('172.18.') ||
          hostname.startsWith('172.19.') ||
          hostname.startsWith('172.20.') ||
          hostname.startsWith('172.21.') ||
          hostname.startsWith('172.22.') ||
          hostname.startsWith('172.23.') ||
          hostname.startsWith('172.24.') ||
          hostname.startsWith('172.25.') ||
          hostname.startsWith('172.26.') ||
          hostname.startsWith('172.27.') ||
          hostname.startsWith('172.28.') ||
          hostname.startsWith('172.29.') ||
          hostname.startsWith('172.30.') ||
          hostname.startsWith('172.31.') ||
          hostname === 'localhost' ||
          hostname === '127.0.0.1') {
        return true;
      }
    } catch (e) {
      // If URL parsing fails, assume it's safe to try Next.js Image
      return false;
    }
    return false;
  };

  // Determine if we should use img tag
  const shouldUseImgTag = useImgTag || useFallback || isPrivateIP(src) || hasError;

  if (shouldUseImgTag) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setHasError(true)}
        {...props}
      />
    );
  }

  // Use Next.js Image component for public URLs
  return (
    <Image
      src={src}
      alt={alt}
      onError={() => {
        setHasError(true);
        setUseImgTag(true);
      }}
      unoptimized={isPrivateIP(src)}
      {...props}
    />
  );
}

