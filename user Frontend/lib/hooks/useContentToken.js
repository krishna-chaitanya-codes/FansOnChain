"use client";

import { useQuery } from "@tanstack/react-query";
import { getToken } from "@/lib/utils/auth";
import { API_ROUTES } from "@/lib/api/routes";

/**
 * React Query hook for fetching content media token
 * Automatically handles caching per contentId and type to prevent duplicate API calls
 * @param {string|number} contentId - Content ID
 * @param {string} type - Media type ('media' or 'thumbnail')
 * @param {boolean} enabled - Whether to fetch (default: true if contentId exists)
 */
export function useContentToken(contentId, type = 'media', enabled = true) {
  const token = typeof window !== 'undefined' ? getToken() : null;

  const tokenQuery = useQuery({
    queryKey: ["content-token", contentId, type],
    queryFn: async () => {
      if (!token || !contentId) {
        return null;
      }
      
      const response = await fetch(API_ROUTES.CONTENT.MEDIA_TOKEN(contentId, type), {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        cache: 'no-store',
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch content token: ${response.status}`);
      }
      
      const data = await response.json();
      return data?.data?.token || data?.token || null;
    },
    enabled: enabled && !!token && !!contentId,
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5, // 5 minutes cache
    refetchOnMount: false, // Don't refetch if data exists in cache
    refetchOnWindowFocus: false,
  });

  return {
    token: tokenQuery.data || null,
    isLoading: tokenQuery.isLoading,
    error: tokenQuery.error,
    refetch: tokenQuery.refetch,
  };
}

