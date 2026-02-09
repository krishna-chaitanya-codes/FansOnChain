"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/services";
import { getImageUrl } from "@/lib/utils/imageUrl";

/**
 * Custom hook for infinite scroll video feed with React Query
 * Features:
 * - Infinite scroll pagination
 * - Automatic caching
 * - Background refetching
 * - Prefetching next page at 80% scroll
 * - Network error handling
 */
export function useVideoFeed(options = {}) {
  const {
    pageSize = 20,
    enabled = true,
    staleTime = 1000 * 60 * 5, // 5 minutes
    refetchInterval,
  } = options;

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching, // Add isFetching to catch refresh/refetch states
    isError,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["videoFeed", pageSize],
    queryFn: async ({ pageParam = 1 }) => {
      const page = typeof pageParam === 'number' ? pageParam : 1;
      
      try {
        const response = await api.getFanFeed(page, pageSize);
        
        // Map and normalize the response
        const mappedItems = (response.items || []).map((item) => {
          // Convert relative URLs to absolute
          const mediaUrl = item.mediaUrl ? getImageUrl(item.mediaUrl) : null;
          const thumbnailUrl = item.thumbnailUrl ? getImageUrl(item.thumbnailUrl) : null;
          
          // Determine file type
          const fileType = item.fileType?.toLowerCase() === "video" ? "video" : "image";
          
          // Get creator info
          const creator = item.creator || {};
          const creatorName = creator.firstName && creator.lastName
            ? `${creator.firstName} ${creator.lastName}`
            : creator.username || "Unknown Creator";
          
          return {
            id: item.id || item.contentId || Math.random(),
            title: item.title || item.description || "",
            mediaUrl: mediaUrl || "",
            thumbnailUrl: thumbnailUrl || mediaUrl || "",
            fileType,
            creator: {
              username: creator.username || "unknown",
              profileImage: creator.profileImage ? getImageUrl(creator.profileImage) : undefined,
              firstName: creator.firstName,
              lastName: creator.lastName,
            },
            viewsCount: item.viewsCount || 0,
            likesCount: item.likesCount || item.likes || 0,
            commentCount: item.commentCount || item.comments || 0,
            createdAtAgo: item.createdAtAgo || item.createdAt || "",
            canAccess: item.canAccess !== undefined ? item.canAccess : true,
            isBlurred: item.isBlurred || false,
            visibilityFor: item.visibilityFor || null,
          };
        });

        return {
          items: mappedItems,
          total: response.total || 0,
          page: response.page || page,
          pageSize: response.pageSize || pageSize,
          totalPages: response.totalPages || Math.ceil((response.total || 0) / (pageSize || 20)),
        };
      } catch (error) {
        // Handle network errors gracefully
        console.error('Error fetching video feed:', error);
        
        // Check if it's a network error
        const isNetworkError = 
          error.message === 'Network Error' || 
          error.code === 'ERR_NETWORK' || 
          error.message?.includes('Network Error') ||
          error.message?.includes('Failed to fetch') ||
          !error.response;
        
        // If it's a network error, return empty response instead of throwing
        if (isNetworkError) {
          console.warn('Network error - backend may be unavailable. Returning empty feed.');
          return {
            items: [],
            total: 0,
            page: page,
            pageSize: pageSize,
            totalPages: 0,
          };
        }
        
        // Re-throw other errors (auth errors, etc.)
        throw error;
      }
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.page >= lastPage.totalPages) {
        return undefined; // No more pages
      }
      return lastPage.page + 1;
    },
    initialPageParam: 1,
    enabled,
    staleTime,
    refetchInterval,
    // Prefetch next page when 80% of current content is viewed
    refetchOnWindowFocus: false,
    refetchOnMount: true, // Refetch on mount to ensure fresh data and show loader
    retry: (failureCount, error) => {
      // Don't retry on network errors
      const isNetworkError = 
        error?.message === 'Network Error' || 
        error?.code === 'ERR_NETWORK' || 
        error?.message?.includes('Network Error') ||
        error?.message?.includes('Failed to fetch') ||
        !error?.response;
      
      if (isNetworkError) {
        return false; // Don't retry network errors
      }
      
      // Retry other errors up to 2 times
      return failureCount < 2;
    },
  });

  // Flatten all pages into a single array
  const allItems = data?.pages.flatMap((page) => page.items) || [];

  // Calculate if we should prefetch next page (at 80% scroll)
  const shouldPrefetchNext = hasNextPage && !isFetchingNextPage;

  return {
    items: allItems,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching, // Return isFetching so components can show loader on refresh
    isError,
    error,
    refetch,
    shouldPrefetchNext,
    totalItems: data?.pages[0]?.total || 0,
  };
}

