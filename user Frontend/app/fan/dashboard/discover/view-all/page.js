"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CreatorsViewAll } from "./CreatorsViewAll";

/**
 * Discover View All Page
 * Shows all creators with New Creators and All Creators sections
 */
export default function DiscoverViewAllPage() {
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

  return <CreatorsViewAll onFollowSuccess={handleFollowSuccess} />;
}

