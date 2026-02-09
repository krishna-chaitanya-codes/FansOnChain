"use client";

import { SecureProfileImage } from "@/components/ui/SecureProfileImage";

/**
 * ProfileImage Component
 * Wrapper component that uses SecureProfileImage for maximum security
 * Canvas-based rendering prevents "Open image in new tab" functionality
 * 
 * @param {string|null} userId - User ID (null for current user, creator ID for creator profiles)
 * @param {string} fallback - Fallback image URL
 * @param {string} alt - Alt text
 * @param {string} className - CSS classes
 * @param {function} onError - Error handler
 * @param {number} width - Image width (default: 100)
 * @param {number} height - Image height (default: 100)
 */
export function ProfileImage({ 
  userId = null, 
  fallback = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=140",
  alt = "Profile",
  className = "",
  onError,
  width = 100,
  height = 100,
  ...props
}) {
  return (
    <SecureProfileImage
      userId={userId}
      fallback={fallback}
      alt={alt}
      className={className}
      onError={onError}
      width={width}
      height={height}
      {...props}
    />
  );
}

