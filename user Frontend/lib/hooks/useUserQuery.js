"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/services";
import { getToken } from "@/lib/utils/auth";

/**
 * React Query hook for fetching current user data (/user/me)
 * Automatically handles caching, refetching, and prevents duplicate API calls
 * Only fetches when token is available
 * 
 * This hook should be used across all components that need user data
 * to ensure the API is only called once and cached properly
 */
export function useUserQuery() {
  const token = typeof window !== 'undefined' ? getToken() : null;

  const userQuery = useQuery({
    queryKey: ["user", "me"],
    queryFn: async () => {
      return await api.getUserMe();
    },
    enabled: !!token, // Only fetch when token is available
    staleTime: 1000 * 60 * 5, // 5 minutes - user data doesn't change frequently
    gcTime: 1000 * 60 * 10, // 10 minutes cache
    refetchOnMount: false, // Don't refetch on mount if data exists
    refetchOnWindowFocus: false, // Don't refetch on window focus
    retry: 1, // Only retry once on failure
  });

  return {
    data: userQuery.data || null,
    isLoading: userQuery.isLoading,
    error: userQuery.error,
    refetch: userQuery.refetch,
    isError: userQuery.isError,
  };
}

