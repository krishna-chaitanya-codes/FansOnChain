"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/services";
import { getToken } from "@/lib/utils/auth";

/**
 * React Query hook for fetching user notifications
 * Automatically handles caching, refetching, and prevents duplicate API calls
 * Only fetches when token is available
 */
export function useNotificationsQuery() {
  const token = typeof window !== 'undefined' ? getToken() : null;

  const notificationsQuery = useQuery({
    queryKey: ["notifications", "user"],
    queryFn: async () => {
      return await api.getUserNotifications();
    },
    enabled: !!token, // Only fetch when token is available
    staleTime: 1000 * 60 * 2, // 2 minutes - data is fresh for 2 minutes
    gcTime: 1000 * 60 * 5, // 5 minutes cache
    refetchOnMount: false, // Don't refetch on mount if data exists
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });

  const unreadCountQuery = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: async () => {
      return await api.getUnreadNotificationCount();
    },
    enabled: !!token, // Only fetch when token is available
    staleTime: 1000 * 60 * 1, // 1 minute - count updates more frequently
    gcTime: 1000 * 60 * 5, // 5 minutes cache
    refetchOnMount: false, // Don't refetch on mount if data exists
    refetchOnWindowFocus: false, // Don't refetch on window focus
  });

  return {
    notifications: {
      data: notificationsQuery.data || [],
      isLoading: notificationsQuery.isLoading,
      error: notificationsQuery.error,
      refetch: notificationsQuery.refetch,
    },
    unreadCount: {
      data: unreadCountQuery.data || 0,
      isLoading: unreadCountQuery.isLoading,
      error: unreadCountQuery.error,
      refetch: unreadCountQuery.refetch,
    },
  };
}

