"use client";

import { Suspense } from "react";
import { InfiniteVideoFeed } from "@/components/video/InfiniteVideoFeed";
import { FeedSkeleton } from "@/components/ui/skeletons";

/**
 * High-performance video feed page
 * Uses lazy loading - videos only load when scrolled into view
 */
export default function LazyVideoFeedPage() {
  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-purple-900/30 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        <Suspense fallback={<FeedSkeleton count={8} />}>
          <InfiniteVideoFeed pageSize={20} />
        </Suspense>
      </div>
    </div>
  );
}

