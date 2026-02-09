"use client";

import { motion } from "framer-motion";

/**
 * Skeleton loader for profile pages
 */
export function ProfileSkeleton({ className = "" }) {
  return (
    <div className={`space-y-6 ${className}`}>
      {/* Cover image skeleton */}
      <motion.div
        className="relative h-48 md:h-64 bg-white/5 rounded-xl overflow-hidden"
        animate={{
          opacity: [0.5, 1, 0.5],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Profile info skeleton */}
      <div className="container mx-auto px-6 space-y-4">
        <div className="flex items-start gap-4">
          {/* Avatar skeleton */}
          <motion.div
            className="h-24 w-24 md:h-32 md:w-32 rounded-full bg-white/10 border-4 border-slate-900"
            animate={{
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
          <div className="flex-1 space-y-3">
            <div className="h-8 w-48 bg-white/10 rounded" />
            <div className="h-5 w-32 bg-white/10 rounded" />
            <div className="h-4 w-full bg-white/10 rounded" />
            <div className="h-4 w-3/4 bg-white/10 rounded" />
          </div>
        </div>

        {/* Stats skeleton */}
        <div className="flex items-center gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-6 w-24 bg-white/10 rounded" />
          ))}
        </div>

        {/* Content grid skeleton */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4 mt-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              className="aspect-square bg-white/5 rounded-xl overflow-hidden"
              animate={{
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                delay: i * 0.1,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

