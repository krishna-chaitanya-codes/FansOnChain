"use client";

import { motion } from "framer-motion";
import { Play } from "lucide-react";

/**
 * Pulsating skeleton loader for video players
 * Shows play button icon while video loads
 */
export function VideoSkeleton({ className = "", aspectRatio = "aspect-video" }) {
  return (
    <div className={`relative overflow-hidden bg-black/20 rounded-xl ${aspectRatio} ${className}`}>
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
      
      {/* Play button icon */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border-2 border-white/30"
          animate={{
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <Play className="h-8 w-8 text-white/80 ml-1" fill="currentColor" />
        </motion.div>
      </div>
    </div>
  );
}

