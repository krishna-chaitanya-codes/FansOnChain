"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * FeaturedContentSkeleton - Loading skeleton for featured content cards
 * 
 * A beautiful shimmer-effect skeleton that matches the FeaturedContentCard layout exactly.
 * 
 * @param {Object} props
 * @param {number} props.count - Number of skeleton cards to display (default: 3)
 * @param {string} props.className - Additional CSS classes
 */
export function FeaturedContentSkeleton({ count = 4, className }) {
  return (
    <>
      {/* Mobile: Horizontal Scrollable Carousel Skeleton */}
      <div className={cn("block sm:hidden", className)}>
        <div className="relative">
          <div className="featured-content-carousel overflow-x-auto overflow-y-visible scrollbar-hide pb-4"
            style={{
              scrollBehavior: 'smooth',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch',
              scrollSnapType: 'x mandatory',
              paddingLeft: '1rem',
              paddingRight: '1rem'
            }}
          >
            <div className="flex gap-4" style={{ width: 'max-content' }}>
              {Array.from({ length: count }).map((_, index) => (
                <div
                  key={index}
                  className="flex-shrink-0"
                  style={{
                    width: 'calc(100vw - 3rem)',
                    maxWidth: '360px',
                    scrollSnapAlign: 'start'
                  }}
                >
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 30, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ 
                      delay: index * 0.12, 
                      duration: 0.5,
                      ease: [0.25, 0.46, 0.45, 0.94]
                    }}
                    className={cn(
                      "group relative rounded-2xl overflow-hidden",
                      "glass-strong",
                      "transition-all duration-500",
                      "border border-white/10",
                      className
                    )}
                  >
                    {/* Image skeleton - matches card exactly */}
                    <div className="relative aspect-[4/5] w-full overflow-hidden">
                      <div className="absolute inset-0 loading-shimmer" />
                      
                      {/* Side action buttons skeleton - matches card position - Hidden on mobile */}
                      <div className="absolute bottom-16 right-2 md:right-3 flex flex-col gap-2 md:gap-3 z-10 hidden sm:flex">
                        {[...Array(4)].map((_, i) => (
                          <div key={i} className="flex flex-col items-center gap-1">
                            <div className="w-8 h-8 rounded-full bg-white/10 loading-shimmer" />
                          </div>
                        ))}
                      </div>

                      {/* Bottom content skeleton - matches card position */}
                      <div className="absolute bottom-2 md:bottom-3 left-2 md:left-3 right-2 sm:right-14 z-10 space-y-1 md:space-y-1.5">
                        {/* Creator info skeleton */}
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-white/10 loading-shimmer" />
                          <div className="w-16 h-3 rounded bg-white/10 loading-shimmer" />
                        </div>

                        {/* Title skeleton */}
                        <div className="w-3/4 h-3 rounded bg-white/10 loading-shimmer" />

                        {/* Stats skeleton */}
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-3 rounded bg-white/10 loading-shimmer" />
                          <div className="w-8 h-3 rounded bg-white/10 loading-shimmer" />
                        </div>
                      </div>

                      {/* Price badge skeleton - matches card position */}
                      <div className="absolute top-2 md:top-3 left-2 md:left-3 w-12 md:w-14 h-5 md:h-6 rounded-full bg-white/10 loading-shimmer z-10" />
                    </div>

                    {/* Footer skeleton - matches card exactly */}
                    <div className="relative z-10 p-3 md:p-3 space-y-2 md:space-y-2.5">
                      <div className="flex items-baseline justify-between text-xs">
                        <div className="w-20 h-3 rounded bg-white/10 loading-shimmer" />
                        <div className="w-10 h-4 rounded bg-white/10 loading-shimmer" />
                      </div>

                      <div className="flex gap-1.5">
                        <div className="w-8 h-8 rounded-full bg-white/10 loading-shimmer" />
                        <div className="flex-1 h-8 rounded-full bg-white/10 loading-shimmer" />
                      </div>
                    </div>
                  </motion.div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Desktop: Grid Layout Skeleton */}
      <div className={cn(
        "hidden sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-6",
        className
      )}>
        {Array.from({ length: count }).map((_, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ 
            delay: index * 0.12, 
            duration: 0.5,
            ease: [0.25, 0.46, 0.45, 0.94]
          }}
          className={cn(
            "group relative rounded-2xl overflow-hidden",
            "glass-strong",
            "transition-all duration-500",
            "border border-white/10",
            className
          )}
        >
          {/* Image skeleton - matches card exactly */}
          <div className="relative aspect-[4/5] w-full overflow-hidden">
            <div className="absolute inset-0 loading-shimmer" />
            
            {/* Side action buttons skeleton - matches card position - Hidden on mobile */}
            <div className="absolute bottom-16 right-2 md:right-3 flex flex-col gap-2 md:gap-3 z-10 hidden sm:flex">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className="w-8 h-8 rounded-full bg-white/10 loading-shimmer" />
                </div>
              ))}
            </div>

            {/* Bottom content skeleton - matches card position */}
            <div className="absolute bottom-2 md:bottom-3 left-2 md:left-3 right-2 sm:right-14 z-10 space-y-1 md:space-y-1.5">
              {/* Creator info skeleton */}
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-white/10 loading-shimmer" />
                <div className="w-16 h-3 rounded bg-white/10 loading-shimmer" />
              </div>

              {/* Title skeleton */}
              <div className="w-3/4 h-3 rounded bg-white/10 loading-shimmer" />

              {/* Stats skeleton */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-3 rounded bg-white/10 loading-shimmer" />
                <div className="w-8 h-3 rounded bg-white/10 loading-shimmer" />
              </div>
            </div>

            {/* Price badge skeleton - matches card position */}
            <div className="absolute top-2 md:top-3 left-2 md:left-3 w-12 md:w-14 h-5 md:h-6 rounded-full bg-white/10 loading-shimmer z-10" />
          </div>

          {/* Footer skeleton - matches card exactly */}
          <div className="relative z-10 p-3 md:p-3 space-y-2 md:space-y-2.5">
            <div className="flex items-baseline justify-between text-xs">
              <div className="w-20 h-3 rounded bg-white/10 loading-shimmer" />
              <div className="w-10 h-4 rounded bg-white/10 loading-shimmer" />
            </div>

            <div className="flex gap-1.5">
              <div className="w-8 h-8 rounded-full bg-white/10 loading-shimmer" />
              <div className="flex-1 h-8 rounded-full bg-white/10 loading-shimmer" />
            </div>
          </div>
        </motion.div>
      ))}
    </div>
    </>
  );
}

/**
 * SectionHeaderSkeleton - Loading skeleton for section headers
 */
export function SectionHeaderSkeleton({ className }) {
  return (
    <div className={cn("mb-8 flex items-center justify-between px-6", className)}>
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-white/10 loading-shimmer" />
        <div className="space-y-2">
          <div className="w-40 h-8 rounded bg-white/10 loading-shimmer" />
          <div className="w-24 h-4 rounded bg-white/10 loading-shimmer" />
        </div>
      </div>
      <div className="w-28 h-10 rounded-full bg-white/10 loading-shimmer" />
    </div>
  );
}

export default FeaturedContentSkeleton;

