"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { ProfileTab } from "./ProfileTab";
import { api } from "@/lib/api/services";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { FeedSkeleton } from "@/components/ui/skeletons";
import { useUserQuery } from "@/lib/hooks/useUserQuery";
import { cookieUtils } from "@/lib/cookies";

/**
 * Profile Page - Independent page for Profile tab
 * This page mounts the ProfileTab component independently
 * and handles its own routing, data fetching, and state management
 */
export default function ProfilePage() {
  const router = useRouter();
  const [fan, setFan] = useState({
    name: "User",
    avatar: "",
    totalSpend: 0,
    favoriteCreators: 0,
    liveReminders: 0,
  });
  const [fanData, setFanData] = useState(null);

  // Fetch user data using React Query (prevents duplicate API calls)
  const { data: userData, isLoading: fanLoading, error: userError, refetch: refetchUser } = useUserQuery();

  // Update local state when React Query data changes
  useEffect(() => {
    if (userData) {
      setFanData(userData);
      const fullName = [userData.firstName, userData.lastName].filter(Boolean).join(" ") || userData.username || "User";
      // Use new profile image endpoint - fan's own profile (no userId)
      // getProfileImageUrl() is synchronous and returns a string, not a Promise
      const profileImageUrl = api.getProfileImageUrl();
      setFan({
        name: fullName,
        avatar: profileImageUrl || "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=200",
        totalSpend: 1289.45, // TODO: Fetch from API if available
        favoriteCreators: 18, // TODO: Fetch from API if available
        liveReminders: 6, // TODO: Fetch from API if available
      });
    } else if (userError) {
      // Handle error
      if (userError.response?.status === 401 || userError.response?.status === 403) {
        if (typeof window !== 'undefined') {
          cookieUtils.clearAll();
          sessionStorage.removeItem('userRole');
        }
        router.replace('/sign-in');
        return;
      }
      // Set default values on error
      setFan({
        name: "User",
        avatar: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=200",
        totalSpend: 0,
        favoriteCreators: 0,
        liveReminders: 0,
      });
    }
  }, [userData, userError, router]);

  // Check authentication on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = cookieUtils.getAccessToken();
      if (!token) {
        router.replace('/sign-in');
        return;
      }
    }
  }, [router]);

  if (fanLoading) {
    return (
      <div className="min-h-screen">
        <FeedSkeleton count={3} />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Suspense fallback={<FeedSkeleton count={3} />}>
        <ProfileTab 
          fan={fan} 
          fanData={fanData} 
          onRefresh={refetchUser}
        />
      </Suspense>
    </div>
  );
}

