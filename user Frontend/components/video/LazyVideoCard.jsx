"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useInView } from "react-intersection-observer";
import { motion } from "framer-motion";
import { Play, Loader2, Eye, Heart, MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ProgressiveImage } from "@/components/media/ProgressiveImage";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { api } from "@/lib/api";

/**
 * High-performance lazy-loading video card
 * - Shows thumbnail instantly
 * - Only loads video when scrolled into view
 * - Play button overlay on thumbnail
 */
export function LazyVideoCard({ item, index }) {
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const videoRef = useRef(null);

  // Intersection Observer: Only load video when in viewport
  const { ref, inView } = useInView({
    threshold: 0.2, // Start loading when 20% visible
    triggerOnce: false,
    rootMargin: "50px", // Start loading 50px before entering viewport
  });

  // Start loading video when it enters viewport
  useEffect(() => {
    if (inView && item.fileType === "video" && !shouldLoadVideo) {
      setShouldLoadVideo(true);
    }
  }, [inView, item.fileType, shouldLoadVideo]);

  // Pause video when it leaves viewport
  useEffect(() => {
    if (!inView && isPlaying && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, [inView, isPlaying]);

  // Video event handlers
  const handleCanPlay = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
  }, []);

  const handleLoadStart = useCallback(() => {
    setIsLoading(true);
  }, []);

  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  const handlePlay = useCallback(() => {
    setIsPlaying(true);
  }, []);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handlePlayClick = useCallback(() => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
    }
  }, [isPlaying]);

  // Format numbers
  const formatNumber = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const creatorName =
    item.creator?.firstName && item.creator?.lastName
      ? `${item.creator.firstName} ${item.creator.lastName}`
      : item.creator?.username || "Unknown Creator";

  // Use new profile image endpoint with creator's userId
  const creatorId = item.creator?.id || item.creatorId;
  const creatorAvatar = creatorId ? api.getProfileImageUrl(creatorId) : undefined;

  const thumbnailUrl = item.thumbnailUrl ? getImageUrl(item.thumbnailUrl) : null;
  const mediaUrl = item.mediaUrl ? getImageUrl(item.mediaUrl) : null;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="relative w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden hover:bg-white/10 hover:shadow-[0_20px_40px_rgba(168,85,247,0.3)] transition-all"
    >
      {/* Creator Header */}
      <div className="p-3 flex items-center gap-3 border-b border-white/10">
        <Avatar className="h-10 w-10 ring-2 ring-purple-500/30 flex-shrink-0">
          <AvatarImage src={creatorAvatar} alt={creatorName} />
          <AvatarFallback className="bg-purple-500/20 text-white">
            {creatorName.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-white truncate">{creatorName}</p>
          <p className="text-xs text-white/60 truncate">@{item.creator?.username || "unknown"}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-white/60">
          <span className="flex items-center gap-1">
            <Eye className="h-3 w-3" />
            {formatNumber(item.viewsCount || 0)}
          </span>
        </div>
      </div>

      {/* Media Container */}
      <div className="relative aspect-[4/3] bg-black/20 overflow-hidden">
        {item.fileType === "video" ? (
          <>
            {/* Thumbnail - Always shown first */}
            {thumbnailUrl && (
              <div className="absolute inset-0">
                <ProgressiveImage
                  src={thumbnailUrl}
                  alt={item.title || "Video thumbnail"}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover"
                  blurDataURL={thumbnailUrl}
                  unoptimized
                />
              </div>
            )}

            {/* Video - Only loads when in viewport */}
            {shouldLoadVideo && mediaUrl && (
              <video
                ref={videoRef}
                src={mediaUrl}
                poster={thumbnailUrl}
                className="absolute inset-0 w-full h-full object-contain"
                playsInline
                preload="metadata" // Only load metadata initially
                onCanPlay={handleCanPlay}
                onLoadStart={handleLoadStart}
                onError={handleError}
                onPlay={handlePlay}
                onPause={handlePause}
                muted={false}
                loop
                style={{
                  opacity: isLoading ? 0 : isPlaying ? 1 : 0.3,
                  transition: "opacity 0.3s ease-in-out",
                }}
              />
            )}

            {/* Loading Overlay */}
            {isLoading && !hasError && (
              <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-10">
                <div className="text-center space-y-3">
                  <Loader2 className="h-8 w-8 text-white animate-spin mx-auto" />
                  <p className="text-white/80 text-sm">Loading video...</p>
                </div>
              </div>
            )}

            {/* Play Button Overlay - Shows when video not playing */}
            {!isPlaying && !isLoading && (
              <motion.button
                onClick={handlePlayClick}
                className="absolute inset-0 flex items-center justify-center z-20 bg-black/20 hover:bg-black/30 transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <motion.div
                  className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border-2 border-white/30"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Play className="h-10 w-10 text-white ml-1" fill="currentColor" />
                </motion.div>
              </motion.button>
            )}

            {/* Error State */}
            {hasError && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-20">
                <div className="text-center text-white space-y-2">
                  <p className="text-lg font-semibold">Failed to load video</p>
                  <p className="text-sm text-white/60">Please check your connection</p>
                </div>
              </div>
            )}
          </>
        ) : (
          /* Image Content - Loads normally */
          <div className="relative w-full h-full">
            <ProgressiveImage
              src={mediaUrl || thumbnailUrl || "/placeholder.svg"}
              alt={item.title || "Post"}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className={`object-contain ${item.isBlurred ? "blur-md" : ""}`}
              blurDataURL={thumbnailUrl}
              unoptimized
            />
          </div>
        )}
      </div>

      {/* Actions & Info */}
      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-1.5 text-white/60 hover:text-pink-400 transition-colors group">
              <Heart className="h-5 w-5 group-hover:fill-pink-400" />
              <span className="text-sm font-medium">{formatNumber(item.likesCount || 0)}</span>
            </button>
            <button className="flex items-center gap-1.5 text-white/60 hover:text-white transition-colors">
              <MessageCircle className="h-5 w-5" />
              <span className="text-sm font-medium">{formatNumber(item.commentCount || 0)}</span>
            </button>
          </div>
        </div>
        {item.title && (
          <p className="text-sm text-white/80 leading-relaxed line-clamp-2">{item.title}</p>
        )}
        <p className="text-xs text-white/60">{item.createdAtAgo || ""}</p>
      </div>
    </motion.div>
  );
}

