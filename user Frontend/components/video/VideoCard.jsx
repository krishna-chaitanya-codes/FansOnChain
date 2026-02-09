"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useInView } from "react-intersection-observer";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Loader2, Eye, Heart, MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ProgressiveImage } from "@/components/media/ProgressiveImage";
import { api } from "@/lib/api";

export function VideoCard({
  item,
  index,
  onPlay,
  onPause,
  autoPlay = false,
  preload = "metadata",
}) {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [isCloudflareStream, setIsCloudflareStream] = useState(false);
  const [videoUrl, setVideoUrl] = useState(null);
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);

  const { ref: inViewRef, inView } = useInView({
    threshold: 0.3,
    triggerOnce: false,
    rootMargin: "100px",
  });

  const setRefs = useCallback(
    (node) => {
      containerRef.current = node;
      inViewRef(node);
    },
    [inViewRef]
  );

  // Load HLS.js dynamically
  const loadHlsJs = useCallback(async () => {
    if (typeof window === 'undefined') return null;
    
    try {
      const Hls = (await import('hls.js')).default;
      return Hls;
    } catch (error) {
      return null;
    }
  }, []);

  // Initialize HLS player
  const initializeHlsPlayer = useCallback(async (playbackUrl) => {
    if (!videoRef.current) {
      return;
    }

    const Hls = await loadHlsJs();
    
    if (Hls && Hls.isSupported()) {
      
      // Clean up existing HLS instance
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
      
      const hls = new Hls({
        debug: false,
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        xhrSetup: function(xhr, url) {
          // Add credentials for authenticated proxy requests
          xhr.withCredentials = true;
        },
      });
      
      hls.loadSource(playbackUrl);
      hls.attachMedia(videoRef.current);
      
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false);
        setHasError(false);
      });
      
      hls.on(Hls.Events.ERROR, (event, errorData) => {
        if (errorData.fatal) {
          // Check if it's an expiration error (403/401)
          if (errorData.type === Hls.ErrorTypes.NETWORK_ERROR) {
            const httpStatus = errorData.response?.code;
            if (httpStatus === 403 || httpStatus === 401) {
              // URL expired - reload the source to get a new proxy URL
              console.log('[VideoCard] URL expired, reloading...');
              setTimeout(() => {
                loadVideoSource();
              }, 1000);
              return;
            }
          }
          
          switch (errorData.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.log('[VideoCard] Network error, retrying...');
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.log('[VideoCard] Media error, recovering...');
              hls.recoverMediaError();
              break;
            default:
              setHasError(true);
              setIsLoading(false);
              break;
          }
        }
      });
      
      hlsRef.current = hls;
    } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS support (Safari)
      videoRef.current.src = playbackUrl;
      setIsLoading(false);
    } else {
      setHasError(true);
      setIsLoading(false);
    }
  }, [loadHlsJs]);

  // Track if we've already loaded this video to prevent duplicate calls
  const loadedVideoUrlRef = useRef(null);
  
  // Fetch and determine video source
  const loadVideoSource = useCallback(async () => {
    if (!item.mediaUrl) {
      return;
    }
    
    // Prevent duplicate loads for the same URL
    if (loadedVideoUrlRef.current === item.mediaUrl) {
      return;
    }

    try {
      setIsLoading(true);
      loadedVideoUrlRef.current = item.mediaUrl; // Mark as loading
      
      const response = await fetch(item.mediaUrl);
      const contentType = response.headers.get('content-type') || '';
      
      
      if (contentType.includes('application/vnd.apple.mpegurl') || contentType.includes('application/x-mpegURL')) {
        // It's an HLS manifest - use it directly
        setIsCloudflareStream(true);
        setVideoUrl(item.mediaUrl);
        
        // Wait a tick for state to update
        setTimeout(() => {
          initializeHlsPlayer(item.mediaUrl);
        }, 100);
      } else if (contentType.includes('application/json')) {
        // Legacy JSON response (fallback)
        const data = await response.json();
        
        if (data.type === 'cloudflare_stream' && data.playbackUrl) {
          setIsCloudflareStream(true);
          setVideoUrl(data.playbackUrl);
          
          setTimeout(() => {
            initializeHlsPlayer(data.playbackUrl);
          }, 100);
        }
      } else {
        // Regular blob video
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        setIsCloudflareStream(false);
        setVideoUrl(blobUrl);
        setIsLoading(false);
      }
    } catch (error) {
      // Reset on error so we can retry
      loadedVideoUrlRef.current = null;
      setHasError(true);
      setIsLoading(false);
    }
  }, [item.mediaUrl, initializeHlsPlayer]);

  // Start loading video when in viewport
  useEffect(() => {
    if (inView && item.fileType === "video" && !shouldLoadVideo) {
      setShouldLoadVideo(true);
    }
  }, [inView, item.fileType, shouldLoadVideo]);

  // Load video source when needed
  useEffect(() => {
    if (shouldLoadVideo) {
      loadVideoSource();
    }
    
    // Cleanup
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (videoUrl && !isCloudflareStream) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [shouldLoadVideo, loadVideoSource]);

  const handleCanPlay = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
  }, []);

  const handleLoadStart = useCallback(() => {
    setIsLoading(true);
  }, []);

  const handleError = useCallback((e) => {
    if (!isCloudflareStream) {
      setHasError(true);
      setIsLoading(false);
    }
  }, [isCloudflareStream]);

  const handlePlay = useCallback(() => {
    setIsPlaying(true);
    if (onPlay) onPlay(item);
  }, [item, onPlay]);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
    if (onPause) onPause(item);
  }, [item, onPause]);

  // Pause video when out of viewport
  useEffect(() => {
    if (!inView && isPlaying && videoRef.current) {
      videoRef.current.pause();
    }
  }, [inView, isPlaying]);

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

  const thumbnailUrl = item.thumbnailUrl;

  return (
    <motion.div
      ref={setRefs}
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
            {/* Thumbnail Placeholder - Always shown first */}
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

            {/* Video Element */}
            {shouldLoadVideo && (
              <AnimatePresence>
                {!hasError && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isLoading ? 0.3 : 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="absolute inset-0 z-10"
                  >
                    <video
                      ref={videoRef}
                      src={!isCloudflareStream && videoUrl ? videoUrl : undefined}
                      poster={thumbnailUrl}
                      className="w-full h-full object-contain"
                      playsInline
                      preload={preload}
                      onCanPlay={handleCanPlay}
                      onLoadStart={handleLoadStart}
                      onError={handleError}
                      onPlay={handlePlay}
                      onPause={handlePause}
                      muted={!autoPlay}
                      loop
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            )}

            {/* Loading Overlay */}
            {isLoading && !hasError && (
              <motion.div
                className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-20"
                initial={{ opacity: 1 }}
                animate={{ opacity: isLoading ? 1 : 0 }}
              >
                <div className="text-center space-y-3">
                  <Loader2 className="h-8 w-8 text-white animate-spin mx-auto" />
                  <p className="text-white/80 text-sm">
                    {isCloudflareStream ? 'Loading stream...' : 'Loading video...'}
                  </p>
                </div>
              </motion.div>
            )}

            {/* Play Button Overlay */}
            {!isPlaying && !isLoading && !hasError && (
              <motion.button
                onClick={() => {
                  if (videoRef.current) {
                    videoRef.current.play();
                  }
                }}
                className="absolute inset-0 flex items-center justify-center z-30 bg-black/20 hover:bg-black/30 transition-colors"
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
                  <p className="text-sm text-white/60">
                    {isCloudflareStream ? 'Stream error' : 'Connection error'}
                  </p>
                </div>
              </div>
            )}
          </>
        ) : (
          /* Image Content */
          <div className="relative w-full h-full">
            <ProgressiveImage
              src={item.mediaUrl || thumbnailUrl || "/placeholder.svg"}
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

