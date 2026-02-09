"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/services";

/**
 * Hook for fetching raw trending content (unmapped)
 * Shares cache with useDiscoverData to avoid duplicate API calls
 * Use this when you need raw API data before mapping
 */
export function useTrendingContentRaw() {
  const trendingQuery = useQuery({
    queryKey: ["trending-content"], // Same base key - React Query will deduplicate API calls
    queryFn: async () => {
      return await api.getTrendingContent();
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5,
    refetchOnMount: false, // Don't refetch if data exists in cache
    refetchOnWindowFocus: false,
  });

  return {
    data: trendingQuery.data || [],
    isLoading: trendingQuery.isLoading,
    error: trendingQuery.error,
    refetch: trendingQuery.refetch,
  };
}

