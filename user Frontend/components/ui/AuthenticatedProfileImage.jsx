"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/utils/auth";

/**
 * AuthenticatedProfileImage Component
 * Fetches profile images using authenticated endpoints
 * 
 * @param {string|null} userId - User ID (null for current user, creator ID for creator profiles)
 * @param {string} alt - Alt text for the image
 * @param {string} className - CSS classes
 * @param {function} onError - Error handler
 * @param {string} fallback - Fallback image URL
 */
export function AuthenticatedProfileImage({ 
  userId = null, 
  alt = "Profile", 
  className = "",
  onError,
  fallback = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=140"
}) {
  const [imageUrl, setImageUrl] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadImage = async () => {
      try {
        const authToken = getToken();
        if (!authToken) {
          setError(true);
          return;
        }

        // Step 1: Get profile image token
        const tokenResponse = await api.getProfileImageToken(userId);
        
        if (!tokenResponse || !tokenResponse.token) {
          setError(true);
          return;
        }

        // Step 2: Get base image URL (no query params)
        const imageUrl = api.getProfileImageUrl(userId);
        
        // Step 3: Fetch image with token in x-image-token header
        const response = await fetch(imageUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'x-image-token': tokenResponse.token,
          },
        });

        if (response.ok) {
          const blob = await response.blob();
          const objectUrl = URL.createObjectURL(blob);
          setImageUrl(objectUrl);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error('Failed to load profile image:', err);
        setError(true);
      }
    };

    loadImage();

    // Cleanup: revoke object URL when component unmounts or userId changes
    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [userId]);

  if (error || !imageUrl) {
    return (
      <img 
        src={fallback} 
        alt={alt} 
        className={className}
        onError={onError}
      />
    );
  }

  return (
    <img 
      src={imageUrl} 
      alt={alt} 
      className={className}
      onError={(e) => {
        setError(true);
        if (onError) onError(e);
      }}
    />
  );
}

