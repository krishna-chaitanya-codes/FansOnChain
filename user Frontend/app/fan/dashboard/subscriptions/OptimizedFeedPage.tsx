"use client";

import { Suspense } from "react";
import { OptimizedVideoFeed } from "@/components/video/OptimizedVideoFeed";
import { FeedSkeleton } from "@/components/ui/skeletons";

/**
 * Optimized Feed Page Component
 * Integrates the optimized video feed with lazy loading and infinite scroll
 * 
 * Usage: Replace or use alongside existing SubscriptionFeed
 */
export default function OptimizedFeedPage() {
  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-purple-900/30 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        <Suspense fallback={<FeedSkeleton count={8} />}>
          <OptimizedVideoFeed
            pageSize={20}
            autoPlay={false}
            enablePreloading={true}
          />
        </Suspense>
      </div>
    </div>
  );
}

