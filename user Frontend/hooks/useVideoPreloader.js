"use client";

import { useEffect, useRef } from "react";

/**
 * Hook for preloading videos when they're about to enter viewport
 * Preloads next 2 videos and previous 1 video for smooth playback
 */
export function useVideoPreloader(
  currentIndex,
  items,
  enabled = true
) {
  const preloadedRef = useRef(new Set());

  useEffect(() => {
    if (!enabled || items.length === 0) return;

    const preloadVideo = (url) => {
      if (preloadedRef.current.has(url)) return;
      
      const video = document.createElement("video");
      video.preload = "metadata"; // Only load metadata, not full video
      video.src = url;
      video.muted = true;
      video.playsInline = true;
      
      video.addEventListener("loadedmetadata", () => {
        preloadedRef.current.add(url);
      });
      
      video.addEventListener("error", () => {
        // Silently fail - video might not be accessible
        preloadedRef.current.add(url); // Mark as attempted to avoid retries
      });
    };

    // Preload current video
    if (items[currentIndex]?.fileType === "video" && items[currentIndex]?.mediaUrl) {
      preloadVideo(items[currentIndex].mediaUrl);
    }

    // Preload next 2 videos
    for (let i = 1; i <= 2; i++) {
      const nextIndex = currentIndex + i;
      if (nextIndex < items.length && items[nextIndex]?.fileType === "video") {
        preloadVideo(items[nextIndex].mediaUrl);
      }
    }

    // Preload previous 1 video (for scroll back)
    const prevIndex = currentIndex - 1;
    if (prevIndex >= 0 && items[prevIndex]?.fileType === "video") {
      preloadVideo(items[prevIndex].mediaUrl);
    }

    // Cleanup: Remove videos that are far from current position
    const cleanup = () => {
      // Note: We keep the Set for tracking, but browser will handle cleanup
      // of actual video elements when they're no longer referenced
    };

    cleanup();
  }, [currentIndex, items, enabled]);

  return {
    preloadedCount: preloadedRef.current.size,
  };
}

