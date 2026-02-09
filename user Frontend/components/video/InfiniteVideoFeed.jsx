"use client";

import { Suspense, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { LazyVideoCard } from "./LazyVideoCard";
import { useVideoFeed } from "@/hooks/useVideoFeed";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { FeedSkeleton } from "@/components/ui/skeletons";
import { Loader2 } from "lucide-react";

/**
 * Infinite scroll video feed with lazy loading
 * - Fetches 20 items at a time
 * - Loads next page when scrolling to bottom
 * - Videos only load when visible
 */
export function InfiniteVideoFeed({ pageSize = 20 }) {
  const {
    items,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching, // Get isFetching to show loader on refresh
    isError,
    error,
  } = useVideoFeed({
    pageSize,
    enabled: true,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });

  // Infinite scroll hook
  const { loadMoreRef } = useInfiniteScroll({
    hasNextPage: hasNextPage ?? false,
    isFetchingNextPage,
    fetchNextPage,
    threshold: 0.8, // Load more at 80% scroll
    rootMargin: "200px",
  });

  // Track if this is the initial mount/refresh to show loader on refresh
  const isInitialMount = useRef(true);
  const hasRenderedContent = useRef(false);

  useEffect(() => {
    // Mark that we've rendered content
    if (items.length > 0) {
      hasRenderedContent.current = true;
    }
    // After first render, mark that we're no longer on initial mount
    const timer = setTimeout(() => {
      isInitialMount.current = false;
    }, 100);
    return () => clearTimeout(timer);
  }, [items.length]);

  // Show loader on BOTH initial load AND refresh/refetch
  // isLoading = first time loading (no cache) - always show
  // isFetching = loading including refresh (has cache but refetching)
  // On refresh: isFetching is true, items might exist from cache
  // Solution: Show loader if:
  // 1. isLoading (first load, no cache)
  // 2. isFetching AND no items yet (refetching with no cache)
  // 3. isFetching AND it's initial mount (refresh - show loader even if cache exists)
  const shouldShowLoader = 
    isLoading || 
    (isFetching && items.length === 0) ||
    (isFetching && isInitialMount.current);

  if (shouldShowLoader) {
    return (
      <div className="space-y-4">
        <FeedSkeleton count={6} />
      </div>
    );
  }

  if (isError) {
    const isNetworkError = 
      error?.message === 'Network Error' || 
      error?.code === 'ERR_NETWORK' || 
      error?.message?.includes('Network Error') ||
      error?.message?.includes('Failed to fetch') ||
      !error?.response;

    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <p className="text-white/60 text-lg">
          {isNetworkError ? "Unable to connect to server" : "Failed to load feed"}
        </p>
        <p className="text-white/40 text-sm">
          {isNetworkError 
            ? "Please check your internet connection" 
            : error?.message || "Unknown error"}
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-white/60">No content available</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Video Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {items.map((item, index) => (
          <LazyVideoCard
            key={item.id || index}
            item={item}
            index={index}
          />
        ))}
      </div>

      {/* Infinite Scroll Trigger */}
      {hasNextPage && (
        <div ref={loadMoreRef} className="flex justify-center py-8">
          {isFetchingNextPage ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-3 text-white/60"
            >
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Loading more...</span>
            </motion.div>
          ) : (
            <div className="h-20" />
          )}
        </div>
      )}

      {/* End of Feed */}
      {!hasNextPage && items.length > 0 && (
        <div className="flex justify-center py-8">
          <p className="text-white/40 text-sm">You've reached the end</p>
        </div>
      )}
    </div>
  );
}

