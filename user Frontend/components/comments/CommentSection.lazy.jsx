"use client";

import dynamic from "next/dynamic";
import { FeedSkeleton } from "@/components/ui/skeletons";

/**
 * Code-split CommentSection component
 * Only loads when needed, reducing initial bundle size
 */
export const CommentSection = dynamic(
  () => import("./CommentSection").then((mod) => ({ default: mod.CommentSection })),
  {
    loading: () => (
      <div className="p-6 space-y-4">
        <div className="h-8 w-32 bg-white/10 rounded animate-pulse" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <div className="h-10 w-10 rounded-full bg-white/10 animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-24 bg-white/10 rounded animate-pulse" />
                <div className="h-4 w-full bg-white/10 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    ssr: false, // Disable SSR for this component since it uses client-side features
  }
);

