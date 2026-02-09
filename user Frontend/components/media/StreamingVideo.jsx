"use client";

import { useState, useRef, useEffect } from "react";
import { VideoSkeleton } from "@/components/ui/skeletons";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Loader2 } from "lucide-react";

/**
 * Streaming video component with chunked loading and progress indicators
 * Supports HTTP range requests for efficient video streaming
 */
export function StreamingVideo({
  src,
  poster,
  className = "",
  controls = true,
  autoPlay = false,
  onPlay,
  onPause,
  onError,
  onTimeUpdate,
  controlsList,
  ...props
}) {
  const videoRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [progress, setProgress] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleCanPlay = () => {
      setIsLoading(false);
      setIsReady(true);
    };

    const handleLoadStart = () => {
      setIsLoading(true);
    };

    const handleProgress = () => {
      if (video.buffered.length > 0) {
        const bufferedEnd = video.buffered.end(video.buffered.length - 1);
        const duration = video.duration || 1;
        setBuffered((bufferedEnd / duration) * 100);
      }
    };

    const handleTimeUpdate = () => {
      if (video.duration) {
        setProgress((video.currentTime / video.duration) * 100);
      }
      if (onTimeUpdate) {
        onTimeUpdate(video.currentTime, video.duration);
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      if (onPlay) onPlay();
    };

    const handlePause = () => {
      setIsPlaying(false);
      if (onPause) onPause();
    };

    const handleError = (e) => {
      setIsLoading(false);
      setHasError(true);
      if (onError) onError(e);
    };

    const handleWaiting = () => {
      setIsLoading(true);
    };

    const handleCanPlayThrough = () => {
      setIsLoading(false);
    };

    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("loadstart", handleLoadStart);
    video.addEventListener("progress", handleProgress);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("error", handleError);
    video.addEventListener("waiting", handleWaiting);
    video.addEventListener("canplaythrough", handleCanPlayThrough);

    return () => {
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("loadstart", handleLoadStart);
      video.removeEventListener("progress", handleProgress);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("error", handleError);
      video.removeEventListener("waiting", handleWaiting);
      video.removeEventListener("canplaythrough", handleCanPlayThrough);
    };
  }, [onPlay, onPause, onError, onTimeUpdate]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
    }
  };

  return (
    <div className={`relative overflow-hidden rounded-xl ${className}`}>
      {/* Video skeleton - shown while loading */}
      <AnimatePresence>
        {isLoading && !hasError && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 z-20"
          >
            <VideoSkeleton className="w-full h-full" aspectRatio="" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video element */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        controls={controls}
        autoPlay={autoPlay}
        playsInline
        controlsList={controlsList}
        className="w-full h-full object-cover"
        preload="metadata"
        {...props}
      />

      {/* Loading overlay with progress */}
      {isLoading && !hasError && (
        <motion.div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-30"
          initial={{ opacity: 1 }}
          animate={{ opacity: isLoading ? 1 : 0 }}
        >
          <div className="text-center space-y-4">
            <Loader2 className="h-8 w-8 text-white animate-spin mx-auto" />
            <div className="w-64 h-1 bg-white/20 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                initial={{ width: "0%" }}
                animate={{ width: `${buffered}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <p className="text-white/80 text-sm">Loading video...</p>
          </div>
        </motion.div>
      )}

      {/* Custom play/pause button overlay (when not using native controls) */}
      {!controls && isReady && (
        <motion.button
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center z-10 bg-black/20 hover:bg-black/30 transition-colors"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <motion.div
            className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border-2 border-white/30"
            animate={{ scale: isPlaying ? 0.9 : 1 }}
          >
            {isPlaying ? (
              <Pause className="h-10 w-10 text-white" fill="currentColor" />
            ) : (
              <Play className="h-10 w-10 text-white ml-1" fill="currentColor" />
            )}
          </motion.div>
        </motion.button>
      )}

      {/* Progress bar overlay (when not using native controls) */}
      {!controls && isReady && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40 z-10">
          <motion.div
            className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
            initial={{ width: "0%" }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.1 }}
          />
        </div>
      )}

      {/* Error state */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-20">
          <div className="text-center text-white space-y-2">
            <p className="text-lg font-semibold">Failed to load video</p>
            <p className="text-sm text-white/60">Please check your connection</p>
          </div>
        </div>
      )}
    </div>
  );
}

