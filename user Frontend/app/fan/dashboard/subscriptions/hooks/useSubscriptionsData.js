"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/services";

/**
 * Hook for fetching subscriptions tab data
 * Includes subscribed creators, feed, following, and upcoming renewals
 */
export function useSubscriptionsData(creatorId = null) {
  const subscriptionsQuery = useQuery({
    queryKey: ["subscriptions", "list"],
    queryFn: async () => {
      return await api.getSubscribedCreators();
    },
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 5,
    refetchOnMount: false, // Don't refetch if data exists in cache
    refetchOnWindowFocus: false,
  });

  const feedQuery = useQuery({
    queryKey: ["subscriptions", "feed", creatorId],
    queryFn: async () => {
      if (creatorId) {
        return await api.getSubscribedCreatorFeed(creatorId, 1, 100); // Load 100 items
      }
      return await api.getFanFeed(1, 100); // Load 100 items initially
    },
    enabled: true,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 5,
    refetchOnMount: false, // Don't refetch if data exists in cache
    refetchOnWindowFocus: false,
  });

  const followingQuery = useQuery({
    queryKey: ["subscriptions", "following"],
    queryFn: async () => {
      return await api.getFollowing();
    },
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 5,
    refetchOnMount: false, // Don't refetch if data exists in cache
    refetchOnWindowFocus: false,
  });

  const renewalsQuery = useQuery({
    queryKey: ["subscriptions", "renewals"],
    queryFn: async () => {
      return await api.getUpcomingRenewals();
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchOnMount: false, // Don't refetch if data exists in cache
    refetchOnWindowFocus: false,
  });

  return {
    subscriptions: {
      data: subscriptionsQuery.data || [],
      isLoading: subscriptionsQuery.isLoading,
      error: subscriptionsQuery.error,
      refetch: subscriptionsQuery.refetch,
    },
    feed: {
      data: feedQuery.data || { items: [] },
      isLoading: feedQuery.isLoading,
      error: feedQuery.error,
      refetch: feedQuery.refetch,
    },
    following: {
      data: followingQuery.data || [],
      isLoading: followingQuery.isLoading,
      error: followingQuery.error,
      refetch: followingQuery.refetch,
    },
    renewals: {
      data: renewalsQuery.data || [],
      isLoading: renewalsQuery.isLoading,
      error: renewalsQuery.error,
      refetch: renewalsQuery.refetch,
    },
  };
}

