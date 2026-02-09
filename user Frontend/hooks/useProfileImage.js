// import { useState, useEffect } from "react";
// import { api } from "@/lib/api";

// /**
//  * React hook to get profile image URL with token
//  * Handles the async flow: get token -> get image URL
//  * 
//  * @param {string|null} userId - User ID (null for current user, creator ID for creator profiles)
//  * @param {string} fallback - Fallback image URL if loading fails
//  * @returns {string} Profile image URL (or fallback while loading/on error)
//  */
// export function useProfileImage(userId = null, fallback = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=140") {
//   const [imageUrl, setImageUrl] = useState(fallback);
//   const [isLoading, setIsLoading] = useState(true);

//   useEffect(() => {
//     let isMounted = true;
//     let currentObjectUrl = null;

//     const loadImageUrl = async () => {
//       try {
//         setIsLoading(true);
        
//         // Step 1: Get profile image token
//         const tokenResponse = await api.getProfileImageToken(userId);
        
//         if (!tokenResponse || !tokenResponse.token) {
//           throw new Error('Failed to get profile image token');
//         }

//         // Step 2: Get base image URL
//         const baseUrl = api.getProfileImageUrl(userId);
        
//         // Step 3: Fetch image with token in x-image-token header and create object URL
//         const authToken = typeof window !== 'undefined' ? sessionStorage.getItem('token') : null;
//         if (!authToken) {
//           throw new Error('No authentication token found');
//         }

//         const response = await fetch(baseUrl, {
//           method: 'GET',
//           headers: {
//             'Authorization': `Bearer ${authToken}`,
//             'x-image-token': tokenResponse.token,
//           },
//         });

//         if (!response.ok) {
//           throw new Error(`Failed to load image: ${response.statusText}`);
//         }

//         const blob = await response.blob();
//         const objectUrl = URL.createObjectURL(blob);
//         currentObjectUrl = objectUrl;
        
//         if (isMounted) {
//           setImageUrl(objectUrl);
//         }
//       } catch (error) {
//         console.error('Failed to load profile image:', error);
//         if (isMounted) {
//           setImageUrl(fallback);
//         }
//       } finally {
//         if (isMounted) {
//           setIsLoading(false);
//         }
//       }
//     };

//     loadImageUrl();

//     return () => {
//       isMounted = false;
//       // Cleanup: revoke object URL when component unmounts or userId changes
//       if (currentObjectUrl) {
//         URL.revokeObjectURL(currentObjectUrl);
//       }
//     };
//   }, [userId, fallback]);

//   return imageUrl;
// }

// import { useState, useEffect, useRef } from 'react';

// export const useProfileImage = (userId) => {
//   const [imageData, setImageData] = useState<string>('');
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const isMountedRef = useRef(true);

//   useEffect(() => {
//     isMountedRef.current = true;
//     loadImage();

//     return () => {
//       isMountedRef.current = false;
//     };
//   }, [userId]);

//   const loadImage = async () => {
//     try {
//       setIsLoading(true);
//       setError(null);

//       // Step 1: Get token
//       const tokenResponse = await fetch(
//         `/api/storage/token/user/profileimage?userId=${userId}`,
//         {
//           headers: {
//             'Authorization': `Bearer ${sessionStorage.getItem('token')}`
//           }
//         }
//       );

//       if (!tokenResponse.ok) {
//         throw new Error('Failed to get token');
//       }

//       const { token } = await tokenResponse.json();

//       // Step 2: Fetch image with token
//       const imageResponse = await fetch(
//         `/api/storage/user/profileimage?userId=${userId}`,
//         {
//           headers: {
//             'Authorization': `Bearer ${sessionStorage.getItem('token')}`,
//             'x-image-token': token,
//           },
//         }
//       );

//       if (!imageResponse.ok) {
//         throw new Error('Failed to load image');
//       }

//       // Step 3: Convert to base64 data URL (NOT blob URL)
//       const blob = await imageResponse.blob();
//       const reader = new FileReader();
      
//       reader.onloadend = () => {
//         if (isMountedRef.current && typeof reader.result === 'string') {
//           setImageData(reader.result);
//           setIsLoading(false);
//         }
//       };

//       reader.onerror = () => {
//         throw new Error('Failed to read image');
//       };

//       reader.readAsDataURL(blob);

//     } catch (err) {
//       console.error('Image load error:', err);
//       if (isMountedRef.current) {
//         setError(err.message);
//         setIsLoading(false);
//       }
//     }
//   };

//   return { imageData, isLoading, error, reload: loadImage };
// };
// hooks/useProfileImage.js
import { useState, useEffect, useRef, useCallback } from 'react';
import { cookieUtils } from '@/lib/cookies';

/**
 * Secure hook for loading profile images via API route proxy
 * Uses Next.js API route proxy which blocks direct access (opening in new tab)
 * The proxy URL is secure and doesn't expose tokens in the URL
 * 
 * @param {Object} options - Configuration options
 * @param {string} [options.userId] - User ID (optional, if not provided fetches current user)
 * @param {string} [options.fallback='/default-avatar.png'] - Fallback image URL
 * @param {boolean} [options.autoRefresh=true] - Auto-refresh before token expires
 * @param {boolean} [options.returnObject=false] - Return full object instead of just URL
 * @returns {string|Object} Image URL string (API route proxy URL) or object with imageUrl, isLoading, error, reload
 */
export const useProfileImage = (options = {}) => {
  // Handle null/undefined explicitly to prevent destructuring errors
  const safeOptions = options || {};
  const {
    userId,
    fallback = '/default-avatar.png',
    autoRefresh = true,
    returnObject = false,
  } = safeOptions;

  const [imageUrl, setImageUrl] = useState(fallback);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const isMountedRef = useRef(true);
  const refreshTimerRef = useRef(null);
  const currentBlobUrlRef = useRef(null); // Track blob URL for cleanup (backward compatibility)

  const loadImage = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Get auth token from cookies (we're using cookies now, not sessionStorage)
      const authToken = typeof window !== 'undefined' 
        ? cookieUtils.getAccessToken() 
        : null;

      if (!authToken) {
        throw new Error('No authentication token found');
      }

      // Set auth token in cookie for API route to access
      // This prevents token exposure in URL
      // The API route will fetch the image token internally
      const isSecure = typeof window !== 'undefined' && window.location.protocol === 'https:';
      if (typeof document !== 'undefined') {
        document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
      }

      // Use Next.js API route proxy instead of blob URLs
      // The proxy URL will be blocked if opened in new tab (missing/invalid referer)
      // This is more secure than blob URLs and prevents direct access
      // The API route handles token fetching and image retrieval internally
      let proxyUrl = '/api/profile-image';
      if (userId) {
        proxyUrl += `?userId=${userId}`;
      }
      
          if (isMountedRef.current) {
        // Clean up previous blob URL if it exists (backward compatibility)
        if (currentBlobUrlRef.current) {
          URL.revokeObjectURL(currentBlobUrlRef.current);
          currentBlobUrlRef.current = null;
      }

        // Store the proxy URL directly - no token in URL, no blob URL
        // When opened in new tab, API route will block it (missing/invalid referer)
        setImageUrl(proxyUrl);
          setIsLoading(false);

        // Note: Auto-refresh is not needed since the API route handles token refresh
        // The image will be fetched fresh each time the component renders
      }

    } catch (err) {
      console.error('[useProfileImage] Error loading image:', err);
      
      if (isMountedRef.current) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to load image';
        setError(errorMessage);
        setImageUrl(fallback);
        setIsLoading(false);
      }
    }
  }, [userId, fallback, autoRefresh]);

  useEffect(() => {
    isMountedRef.current = true;
    loadImage();

    return () => {
      isMountedRef.current = false;
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
      // Clean up blob URL on unmount (if any exists - backward compatibility)
      if (currentBlobUrlRef.current) {
        URL.revokeObjectURL(currentBlobUrlRef.current);
        currentBlobUrlRef.current = null;
      }
    };
  }, [loadImage]);

  // Return based on returnObject flag
  if (returnObject) {
    return {
      imageUrl,
      isLoading,
      error,
      reload: loadImage,
    };
  }

  return imageUrl;
};