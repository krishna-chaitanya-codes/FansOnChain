"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/services";

/**
 * React Query hook for fetching fan feed
 * Automatically handles caching and prevents duplicate API calls
 * @param {number} page - Page number (default: 1)
 * @param {number} pageSize - Items per page (default: 100)
 */
export function useFanFeedQuery(page = 1, pageSize = 100) {
  const feedQuery = useQuery({
    queryKey: ["fan-feed", page, pageSize],
    queryFn: async () => {
      return await api.getFanFeed(page, pageSize);
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5,
    refetchOnMount: false, // Don't refetch if data exists in cache
    refetchOnWindowFocus: false,
  });

  return {
    data: feedQuery.data || { items: [] },
    isLoading: feedQuery.isLoading,
    error: feedQuery.error,
    refetch: feedQuery.refetch,
  };
}

/**
 * React Query hook for fetching creator feed
 * Automatically handles caching and prevents duplicate API calls
 * @param {string|number} creatorId - Creator ID
 * @param {number} page - Page number (default: 1)
 * @param {number} pageSize - Items per page (default: 100)
 */
export function useCreatorFeedQuery(creatorId, page = 1, pageSize = 100) {
  const feedQuery = useQuery({
    queryKey: ["creator-feed", creatorId, page, pageSize],
    queryFn: async () => {
      if (!creatorId) {
        return { items: [] };
      }
      return await api.getCreatorFeed(creatorId, page, pageSize);
    },
    enabled: !!creatorId,
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5,
    refetchOnMount: false, // Don't refetch if data exists in cache
    refetchOnWindowFocus: false,
  });

  return {
    data: feedQuery.data || { items: [] },
    isLoading: feedQuery.isLoading,
    error: feedQuery.error,
    refetch: feedQuery.refetch,
  };
}
