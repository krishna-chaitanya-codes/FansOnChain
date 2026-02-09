"use client";

import { Suspense } from "react";
import { FeedSkeleton } from "@/components/ui/skeletons";
import { SubscriptionFeed } from "@/app/fan/dashboard/subscriptions/SubscriptionFeed";

/**
 * Wrapper component that adds Suspense boundary around feed items
 * This allows streaming SSR and progressive rendering
 */
export function FeedWithSuspense({ feedItems, onContentUpdate }) {
  return (
    <div className="space-y-6">
      {feedItems.map((item, index) => (
        <Suspense
          key={item.id || item.contentId || index}
          fallback={<FeedSkeleton count={1} />}
        >
          <SubscriptionFeed feedItem={item} onContentUpdate={onContentUpdate} />
        </Suspense>
      ))}
    </div>
  );
}

