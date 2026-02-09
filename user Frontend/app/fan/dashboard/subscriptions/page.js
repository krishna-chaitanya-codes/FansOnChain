"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SubscriptionsTab } from "./SubscriptionsTab";
import { api } from "@/lib/api/services";
import { FeedSkeleton } from "@/components/ui/skeletons";
import { useSubscriptionsData } from "./hooks/useSubscriptionsData";
import { decryptCreatorId, isEncryptedCreatorId } from "@/lib/utils/encryptCreatorId";

/**
 * Subscriptions Page - Independent page for Subscriptions tab
 * Uses React Query hooks to prevent duplicate API calls
 */
export default function SubscriptionsPage() {
  const searchParams = useSearchParams();
  const creatorIdParam = searchParams.get('creatorId');
  
  // Decrypt creatorId if it's encrypted, otherwise use as-is
  const decryptedCreatorId = useMemo(() => {
    if (!creatorIdParam) return null;
    if (isEncryptedCreatorId(creatorIdParam)) {
      return decryptCreatorId(creatorIdParam);
    }
    return creatorIdParam; // Fallback for non-encrypted IDs
  }, [creatorIdParam]);
  
  // Use React Query hooks (prevents duplicate API calls)
  const { subscriptions, feed, following, renewals } = useSubscriptionsData(decryptedCreatorId);
  
  const [selectedCreatorId, setSelectedCreatorId] = useState(decryptedCreatorId || null);
  const [feedData, setFeedData] = useState({ general: [] });

  // Map subscriptions data to expected format
  const subscriptionFeed = useMemo(() => {
    if (!subscriptions.data || !Array.isArray(subscriptions.data)) {
      return [];
    }
    return subscriptions.data.map((creator, index) => ({
      id: creator.id || creator.creatorId || index + 1,
      creatorId: creator.creatorId || creator.id || null,
      creator: {
        name: creator.fullName || creator.username || 'Unknown Creator',
        handle: creator.username ? `@${creator.username}` : '@unknown',
        avatar: '', // Will be set by useProfileImage hook in components
        verified: false,
      },
      time: "Recently",
      copy: "Check out my latest content!",
      stats: {
        likes: "0",
        comments: "0",
        shares: "0",
      },
    }));
  }, [subscriptions.data]);

  // Map feed data
  useEffect(() => {
    if (feed.data && feed.data.items) {
      setFeedData((prev) => ({
        ...prev,
        general: feed.data.items || [],
      }));
    }
  }, [feed.data]);

  // Map upcoming renewals data
  const upcomingRenewals = useMemo(() => {
    if (!renewals.data || !Array.isArray(renewals.data)) {
      return [];
    }
    return renewals.data.map((renewal) => ({
      creatorId: renewal.creatorId || renewal.id,
      name: renewal.fullName || renewal.username || renewal.name || 'Unknown',
      avatar: '', // Will be set by useProfileImage hook in components
      date: renewal.renewalDateFormatted || renewal.renewalDate || renewal.date || 'Date TBD',
    }));
  }, [renewals.data]);

  // Update selected creator ID when URL param changes
  useEffect(() => {
    if (decryptedCreatorId) {
      setSelectedCreatorId(decryptedCreatorId);
    } else {
      setSelectedCreatorId(null);
    }
  }, [decryptedCreatorId]);

  // Get contentId from URL params
  const contentId = searchParams.get('contentId');

  return (
    <div className="min-h-screen">
      <Suspense fallback={<FeedSkeleton count={3} />}>
        <SubscriptionsTab 
          subscriptionFeed={subscriptionFeed}
          feedData={feedData}
          feedLoading={feed.isLoading}
          feedError={feed.error}
          upcomingRenewals={upcomingRenewals}
          upcomingRenewalsLoading={renewals.isLoading}
          following={following.data || []}
          followingLoading={following.isLoading}
          isLoading={subscriptions.isLoading}
          setFeedData={setFeedData}
          selectedCreatorId={selectedCreatorId}
          onCreatorSelected={setSelectedCreatorId}
          onShowAllFeed={() => feed.refetch()}
          targetContentId={contentId}
        />
      </Suspense>
    </div>
  );
}

