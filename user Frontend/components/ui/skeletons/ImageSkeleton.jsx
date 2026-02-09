"use client";

import { motion } from "framer-motion";

/**
 * Pulsating skeleton loader for images
 * Provides instant visual feedback while images load
 */
export function ImageSkeleton({ className = "", aspectRatio = "aspect-square" }) {
  return (
    <div className={`relative overflow-hidden bg-white/5 rounded-xl ${aspectRatio} ${className}`}>
      {/* Animated shimmer effect */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
        animate={{
          x: ["-100%", "100%"],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "linear",
        }}
      />
      
      {/* Pulsating background */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10"
        animate={{
          opacity: [0.3, 0.6, 0.3],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </div>
  );
}

