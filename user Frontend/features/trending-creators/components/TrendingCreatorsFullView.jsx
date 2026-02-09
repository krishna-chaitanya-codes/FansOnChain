"use client";

import React from "react";
import { motion } from "framer-motion";
import { TrendingCreatorsCarousel } from "@/components/TrendingCreatorsCarousel";

/**
 * TrendingCreatorsFullView Component
 * 
 * Displays all trending creators with horizontal carousel scrolling.
 * Uses the TrendingCreatorsCarousel component to maintain the same
 * smooth auto-scrolling carousel behavior as before.
 * 
 * Features:
 * - Shows all trending creators in infinite carousel
 * - Smooth auto-scroll with pause on hover
 * - Mouse wheel, drag, and touch support
 * - Seamless looping animation
 * - Loading and error states
 * 
 * @param {Array} creators - Array of all creator objects
 * @param {boolean} isLoading - Loading state
 * @param {Error} error - Error state
 */
export function TrendingCreatorsFullView({
  creators = [],
  isLoading = false,
  error = null,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative w-full overflow-visible"
    >
      {/* Use TrendingCreatorsCarousel for smooth infinite scrolling */}
      <TrendingCreatorsCarousel
        creators={creators}
        isLoading={isLoading}
        error={error}
      />
    </motion.div>
  );
}

