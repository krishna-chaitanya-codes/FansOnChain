"use client";

import { ImageSkeleton } from "./ImageSkeleton";
import { motion } from "framer-motion";

/**
 * Skeleton loader for feed items
 * Mimics the structure of feed cards
 */
export function FeedSkeleton({ count = 3, className = "" }) {
  return (
    <div className={`space-y-6 ${className}`}>
      {Array.from({ length: count }).map((_, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="feed-card relative overflow-hidden rounded-xl border border-white/10 bg-white/6 backdrop-blur-xl"
        >
          <div className="relative space-y-5 p-6">
            {/* Header skeleton */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 flex-1">
                {/* Avatar skeleton */}
                <motion.div
                  className="h-12 w-12 rounded-full bg-white/10"
                  animate={{
                    opacity: [0.5, 1, 0.5],
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
                <div className="flex-1 space-y-2">
                  <div className="h-5 w-32 bg-white/10 rounded" />
                  <div className="h-4 w-24 bg-white/10 rounded" />
                </div>
              </div>
              <div className="h-8 w-8 rounded-full bg-white/10" />
            </div>

            {/* Media skeleton */}
            <ImageSkeleton className="h-[550px] w-full" aspectRatio="" />

            {/* Actions skeleton */}
            <div className="flex items-center justify-between w-full pt-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-6 w-16 bg-white/10 rounded" />
              ))}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

