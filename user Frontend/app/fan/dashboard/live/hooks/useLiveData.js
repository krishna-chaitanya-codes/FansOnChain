"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/services";

/**
 * Hook for fetching live tab data
 * Includes live now events and upcoming live streams
 */
export function useLiveData() {
  // TODO: Replace with actual live API endpoints when available
  const liveNowQuery = useQuery({
    queryKey: ["live", "now"],
    queryFn: async () => {
      // Placeholder - replace with actual API call
      // return await api.getLiveNowEvents();
      return [];
    },
    staleTime: 1000 * 30, // 30 seconds for live data
    gcTime: 1000 * 60,
    refetchInterval: 1000 * 30, // Refetch every 30 seconds
  });

  const upcomingQuery = useQuery({
    queryKey: ["live", "upcoming"],
    queryFn: async () => {
      // Placeholder - replace with actual API call
      // return await api.getUpcomingLiveStreams();
      return [];
    },
    staleTime: 1000 * 60, // 1 minute
    gcTime: 1000 * 60 * 5,
  });

  return {
    liveNow: {
      data: liveNowQuery.data || [],
      isLoading: liveNowQuery.isLoading,
      error: liveNowQuery.error,
      refetch: liveNowQuery.refetch,
    },
    upcoming: {
      data: upcomingQuery.data || [],
      isLoading: upcomingQuery.isLoading,
      error: upcomingQuery.error,
      refetch: upcomingQuery.refetch,
    },
  };
}

