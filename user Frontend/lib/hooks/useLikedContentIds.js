"use client";

import { useQuery } from "@tanstack/react-query";
import { getToken } from "@/lib/utils/auth";
import { API_ROUTES } from "@/lib/api/routes";

/**
 * React Query hook for fetching liked content IDs
 * Automatically handles caching and prevents duplicate API calls
 * Only fetches when token is available
 */
export function useLikedContentIds() {
  const token = typeof window !== 'undefined' ? getToken() : null;

  const likedContentIdsQuery = useQuery({
    queryKey: ["liked-content-ids"],
    queryFn: async () => {
      if (!token) {
        return [];
      }
      
      const response = await fetch(API_ROUTES.USER_LIKES.LIKED_CONTENT_IDS, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch liked content IDs');
      }
      
      return await response.json();
    },
    enabled: !!token, // Only fetch when token is available
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5, // 5 minutes cache
    refetchOnMount: false, // Don't refetch if data exists in cache
    refetchOnWindowFocus: false,
  });

  return {
    data: likedContentIdsQuery.data || [],
    isLoading: likedContentIdsQuery.isLoading,
    error: likedContentIdsQuery.error,
    refetch: likedContentIdsQuery.refetch,
  };
}

