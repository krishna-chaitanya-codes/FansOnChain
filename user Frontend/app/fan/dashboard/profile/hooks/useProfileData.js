"use client";

import { useUserQuery } from "@/lib/hooks/useUserQuery";

/**
 * Hook for fetching profile tab data
 * Includes user profile information
 * Uses the shared useUserQuery hook to prevent duplicate API calls
 */
export function useProfileData() {
  const { data, isLoading, error, refetch } = useUserQuery();

  return {
    profile: {
      data: data || null,
      isLoading: isLoading,
      error: error,
      refetch: refetch,
    },
  };
}

