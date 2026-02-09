"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/services";
import { BASE_API_URL } from "@/lib/api/routes";
import { useTrendingContentRaw } from "./useTrendingContentRaw";

/**
 * Hook for fetching discover tab data
 * Fetches trending content only (single API call to /fan/trending-content)
 * Uses shared cache with useTrendingContentRaw to avoid duplicate API calls
 */
export function useDiscoverData() {
  // Use shared raw data hook (shares cache with CreatorsViewAll)
  const { data: rawData, isLoading: rawLoading, error: rawError, refetch: rawRefetch } = useTrendingContentRaw();

  // Map the raw data synchronously
  const mappedData = useMemo(() => {
    if (!rawData || !Array.isArray(rawData)) {
      return [];
    }

    return rawData.map((item) => {
      // Use secure proxy route for content preview image if contentId is available
      // Otherwise fallback to direct URL (for backward compatibility)
      let bannerSrc = null;
      if (item.contentId) {
        // If contentPreviewType is "thumbnail", it means it's a video
        // For videos: use type=media (not type=thumbnail) and extract thumbnail from response
        // For images: use type=media (same as before)
        const isVideo = item.contentPreviewType === 'thumbnail';
        // Always use type=media (both for images and videos)
        // For videos, thumbnail will be extracted from the media API response
        bannerSrc = `/api/content-media?contentId=${item.contentId}&type=media`;
      } else if (item.contentPreviewImage) {
        // Fallback: prepend BASE_URL if it's a relative path
        bannerSrc = item.contentPreviewImage.startsWith('/') 
          ? `${BASE_API_URL}${item.contentPreviewImage}`
          : item.contentPreviewImage;
      }
      
      // Use new profile image endpoint with creator's userId (synchronous)
      const creatorId = item.creatorId || item.id || null;
      const avatarSrc = creatorId ? api.getProfileImageUrl(creatorId) : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200';
      
      return {
        name: item.creatorName || 'Unknown Creator',
        handle: item.creatorUsername ? `@${item.creatorUsername}` : '@unknown',
        avatarSrc: avatarSrc,
        category: null, // Remove category display as per requirements
        subscribers: item.subscribers || '0',
        price: item.monthlyPrice ? `$${item.monthlyPrice.toFixed(2)}` : '$0.00',
        bannerSrc: bannerSrc || 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800',
        rating: null, // Remove rating display as per requirements
        isLive: false,
        theme: 'default',
        verified: false,
        creatorId: item.creatorId || item.id || null, // Creator ID for subscription
        contentId: item.contentId || null, // Content ID for secure media access
        contentPreviewType: item.contentPreviewType || 'media', // Preview type (media or thumbnail)
        isSubscribed: item.isSubscribed || false, // Subscription status from API
        isFollowed: item.isFollowed || false, // Follow status from API
      };
    });
  }, [rawData]);

  return {
    trending: {
      data: mappedData,
      isLoading: rawLoading,
      error: rawError,
      refetch: rawRefetch,
    },
  };
}

