"use client";

import { motion } from "framer-motion";
import { Flame } from "lucide-react";

/**
 * TrendingCreatorSkeleton - Skeleton loader for trending creator cards
 * Matches the structure and styling of TrendingCreatorCard
 */
export function TrendingCreatorSkeleton({ count = 4 }) {
  // Skeleton Card Component - matches TrendingCreatorCard structure
  const SkeletonCard = ({ index }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="rounded-3xl overflow-hidden glass-strong hover-lift transition-all duration-500"
    >
      {/* Image skeleton with aspect ratio matching TrendingCreatorCard */}
      <div className="relative aspect-[8/9] w-full overflow-hidden bg-white/10 animate-pulse">
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute bottom-4 left-4 flex items-center gap-3">
          {/* Avatar skeleton with glow effect */}
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-pink-500/30 via-purple-500/30 to-blue-500/30 blur-md animate-pulse" />
            <div className="relative w-14 h-14 rounded-full bg-white/20 animate-pulse border-2 border-white/30" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-28 bg-white/25 rounded-full animate-pulse" />
            <div className="h-3 w-20 bg-white/15 rounded-full animate-pulse" />
          </div>
        </div>
      </div>
      
      {/* Content skeleton - matches padding and styling */}
      <div className="p-4 md:p-5 space-y-3 md:space-y-4">
        {/* Stats skeleton */}
        <div className="flex justify-between items-baseline">
          <div className="space-y-2">
            <div className="h-3 w-20 bg-white/15 rounded-full animate-pulse" />
            <div className="h-5 w-16 bg-white/25 rounded-full animate-pulse" />
          </div>
          <div className="space-y-2 text-right">
            <div className="h-3 w-16 bg-white/15 rounded-full animate-pulse" />
            <div className="h-8 w-20 bg-gradient-to-r from-pink-500/30 to-purple-500/30 rounded-full animate-pulse" />
          </div>
        </div>
        {/* Button skeleton - matches reference style */}
        <div className="flex gap-2">
          <div className="flex-1 h-11 md:h-10 bg-gradient-to-r from-purple-500/30 to-pink-500/30 rounded-full animate-pulse" />
          <div className="w-11 h-11 md:w-10 md:h-10 bg-white/15 rounded-full animate-pulse" />
        </div>
      </div>
    </motion.div>
  );

  return (
    <section className="relative mb-8 md:mb-12 lg:mb-16 pb-0 pt-1 md:pt-0">
      <div className="relative z-10 max-w-[1800px] mx-auto">
        {/* Title section - matches TrendingCreatorsPreview */}
        <div className="mb-6 md:mb-8 flex items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3 md:gap-4">
            <div className="relative w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl overflow-hidden flex-shrink-0">
              <div className="absolute inset-0 bg-gradient-to-br from-red-500 via-orange-500 to-yellow-500 animate-gradient blur-sm" />
              <div className="relative w-full h-full glass-strong flex items-center justify-center backdrop-blur-xl border border-white/20 shadow-2xl shadow-orange-500/30">
                <Flame className="w-5 h-5 md:w-7 md:h-7 text-white animate-pulse" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl md:text-3xl font-black text-white text-balance leading-tight md:leading-normal">All Creators</h2>
              <p className="text-xs md:text-sm text-white/60 mt-0.5 md:mt-0">Loading creators...</p>
            </div>
          </div>
        </div>
        
        {/* Loading skeleton grid - matches TrendingCreatorsPreview grid */}
        <div className="grid gap-4 md:gap-6 lg:grid-cols-4 md:grid-cols-2 sm:grid-cols-1 px-4 md:px-6">
          {[...Array(count)].map((_, i) => (
            <SkeletonCard key={i} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

