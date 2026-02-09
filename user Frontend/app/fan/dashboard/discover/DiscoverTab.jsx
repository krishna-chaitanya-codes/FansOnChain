"use client";

import { Suspense } from "react";
import { motion } from "framer-motion";
import { DiscoverContent } from "./components/DiscoverContent";
import { useDiscoverData } from "./hooks/useDiscoverData";
import { TrendingCreatorSkeleton } from "./components/TrendingCreatorSkeleton";

export function DiscoverTab({ onSubscriptionSuccess, onFollowSuccess }) {
  const { trending } = useDiscoverData();

  return (
    <Suspense fallback={<TrendingCreatorSkeleton count={4} />}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
      >
        <DiscoverContent
          trendingContent={trending.data}
          isLoading={trending.isLoading}
          error={trending.error}
          onSubscriptionSuccess={() => {
            trending.refetch();
          }}
          onFollowSuccess={async (shouldRedirect = true) => {
            // Call parent callback which handles cache invalidation and navigation
            // This will trigger a single refetch of trending data
            if (onFollowSuccess) {
              await onFollowSuccess(shouldRedirect);
            }
          }}
        />
      </motion.div>
    </Suspense>
  );
}

