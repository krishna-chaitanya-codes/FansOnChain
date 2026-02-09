"use client";

import React, { useCallback, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { DiscoverTab } from "./DiscoverTab";
import { TrendingCreatorSkeleton } from "./components/TrendingCreatorSkeleton";

/**
 * Discover Page - Independent page for Discover tab
 * This page mounts the DiscoverTab component independently
 * Data fetching is handled by the useDiscoverData hook in DiscoverTab
 */
export default function DiscoverPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Handle follow/unfollow success - refresh data and optionally redirect
  const handleFollowSuccess = useCallback(async (shouldRedirect = true) => {
    // Invalidate and refetch queries to get updated data
    try {
      
      // Use refetchQueries to force refetch even if no component is observing
      // This ensures both APIs are called
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ["trending-content"] }),
        queryClient.refetchQueries({ queryKey: ["subscriptions", "following"] })
      ]);
      
      
      // Small delay to ensure UI updates before navigation
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (error) {
      console.error('Error refreshing follow data:', error);
    }
    
    // Only redirect if shouldRedirect is true (for follow action, not unfollow)
    if (shouldRedirect) {
      // Redirect to subscriptions tab general feed (not specific creator)
      // Use replace instead of push to avoid back button issues
      router.replace(`/fan/dashboard/subscriptions`);
    }
  }, [router, queryClient]);

  return (
    <div className="min-h-screen">
      <Suspense fallback={<TrendingCreatorSkeleton count={4} />}>
        <DiscoverTab 
          onFollowSuccess={handleFollowSuccess}
        />
      </Suspense>
    </div>
  );
}

