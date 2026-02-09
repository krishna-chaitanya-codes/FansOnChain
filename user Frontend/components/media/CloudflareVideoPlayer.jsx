"use client";

import { useRef, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

/**
 * Video player that supports both regular videos and Cloudflare HLS streams
 */
export function CloudflareVideoPlayer({ src, poster, className = "", autoPlay = false, ...props }) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const loadedSrcRef = useRef(null); // Track loaded src to prevent duplicate loads
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCloudflareStream, setIsCloudflareStream] = useState(false);

  useEffect(() => {
    const loadVideo = async () => {
      if (!src || !videoRef.current) return;
      
      // Prevent duplicate loads for the same src
      if (loadedSrcRef.current === src) {
        return;
      }
      
      loadedSrcRef.current = src; // Mark as loading

      try {
        setIsLoading(true);
        setError(null);

        // Check if it's HLS manifest or regular video
        const response = await fetch(src);
        
        // Handle 202 Accepted status (video still processing)
        if (response.status === 202) {
          const contentType = response.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            try {
              const data = await response.json();
              if (data.status === 'processing' || data.message?.includes('processing')) {
                setError('Video is still being processed by Cloudflare. Please wait...');
                setIsLoading(false);
                // Retry after 5 seconds for newly uploaded videos
                setTimeout(() => {
                  if (videoRef.current && loadedSrcRef.current === src) {
                    console.log('[CloudflareVideoPlayer] Retrying video load after processing status...');
                    loadedSrcRef.current = null; // Reset to allow retry
                    loadVideo();
                  }
                }, 5000);
                return;
              }
            } catch (jsonError) {
              // If JSON parsing fails, treat as processing
              setError('Video is still being processed. Please wait...');
              setIsLoading(false);
              return;
            }
          } else {
            // 202 without JSON, treat as processing
            setError('Video is still being processed. Please wait...');
            setIsLoading(false);
            return;
          }
        }
        
        if (!response.ok && response.status !== 202) {
          throw new Error(`Failed to load video: ${response.status} ${response.statusText}`);
        }
        
        const contentType = response.headers.get('content-type') || '';

        if (contentType.includes('application/vnd.apple.mpegurl') || contentType.includes('application/x-mpegURL')) {
          // It's an HLS manifest - use it directly as video source
          setIsCloudflareStream(true);
          
          // Load HLS.js
          const Hls = (await import('hls.js')).default;
          
          if (Hls.isSupported()) {
            // Clean up existing instance
            if (hlsRef.current) {
              hlsRef.current.destroy();
            }

            const hls = new Hls({
              debug: false,
              enableWorker: true,
              xhrSetup: (xhr, url) => {
                // Add credentials for authenticated requests
                xhr.withCredentials = true;
              },
            });

            hls.loadSource(src); // Use the proxy URL directly
            hls.attachMedia(videoRef.current);

            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              setIsLoading(false);
              setError(null);
            });

            hls.on(Hls.Events.ERROR, (event, errorData) => {
              console.error('[CloudflareVideoPlayer] HLS error:', errorData);
              
              if (errorData.fatal) {
                // Check if it's an expiration error (403/401)
                if (errorData.type === Hls.ErrorTypes.NETWORK_ERROR) {
                  const httpStatus = errorData.response?.code;
                  if (httpStatus === 403 || httpStatus === 401) {
                    // URL expired - reload the source to get a new manifest
                    console.log('[CloudflareVideoPlayer] URL expired, reloading...');
                    setTimeout(() => {
                      loadVideo();
                    }, 1000);
                    return;
                  }
                }
                
                // Try to recover from non-fatal errors
                switch (errorData.type) {
                  case Hls.ErrorTypes.NETWORK_ERROR:
                    console.log('[CloudflareVideoPlayer] Network error, retrying...');
                    hls.startLoad();
                    break;
                  case Hls.ErrorTypes.MEDIA_ERROR:
                    console.log('[CloudflareVideoPlayer] Media error, recovering...');
                    hls.recoverMediaError();
                    break;
                  default:
                    setError('Failed to load video stream');
                    setIsLoading(false);
                    hls.destroy();
                    break;
                }
              }
            });

            hlsRef.current = hls;
          } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
            // Native HLS support (Safari)
            videoRef.current.src = src;
            setIsLoading(false);
          } else {
            setError('HLS not supported in this browser');
            setIsLoading(false);
          }
        } else if (contentType.includes('application/json')) {
          // Check if it's a processing status response
          const data = await response.json();
          
          if (data.status === 'processing' || response.status === 202) {
            setError('Video is still being processed by Cloudflare. Please wait...');
            setIsLoading(false);
            // Retry after 5 seconds
            setTimeout(() => {
              if (videoRef.current && loadedSrcRef.current === src) {
                loadVideo();
              }
            }, 5000);
            return;
          }
          
          // Legacy JSON response (fallback)
          if (data.type === 'cloudflare_stream' && data.playbackUrl) {
            setIsCloudflareStream(true);
            const Hls = (await import('hls.js')).default;
            
            if (Hls.isSupported()) {
              if (hlsRef.current) {
                hlsRef.current.destroy();
              }

              const hls = new Hls({
                debug: false,
                enableWorker: true,
                xhrSetup: (xhr) => {
                  xhr.withCredentials = true;
                },
              });

              hls.loadSource(data.playbackUrl);
              hls.attachMedia(videoRef.current);

              hls.on(Hls.Events.MANIFEST_PARSED, () => {
                setIsLoading(false);
                setError(null);
              });

              hls.on(Hls.Events.ERROR, (event, errorData) => {
                console.error('[CloudflareVideoPlayer] HLS error:', errorData);
                if (errorData.fatal) {
                  setError('Failed to load video stream');
                  setIsLoading(false);
                }
              });

              hlsRef.current = hls;
            } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
              videoRef.current.src = data.playbackUrl;
              setIsLoading(false);
            } else {
              setError('HLS not supported in this browser');
              setIsLoading(false);
            }
          }
        } else {
          // Regular video blob
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          videoRef.current.src = blobUrl;
          setIsCloudflareStream(false);
          setIsLoading(false);

          // Cleanup blob URL when component unmounts
          return () => URL.revokeObjectURL(blobUrl);
        }
      } catch (err) {
        console.error('[CloudflareVideoPlayer] Error:', err);
        // Check if it's a processing status (202)
        if (err.message?.includes('202') || err.message?.includes('processing')) {
          setError('Video is still being processed. Please wait...');
          setIsLoading(false);
          return;
        }
        // Reset on error so we can retry
        loadedSrcRef.current = null;
        setError('Failed to load video');
        setIsLoading(false);
      }
    };

    loadVideo();

    // Cleanup
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      // Reset loaded src when src changes
      if (loadedSrcRef.current !== src) {
        loadedSrcRef.current = null;
      }
    };
  }, [src]);

  return (
    <div className={`relative ${className}`}>
      <video
        ref={videoRef}
        poster={poster}
        controls
        controlsList="nodownload"
        autoPlay={autoPlay}
        playsInline
        crossOrigin="anonymous"
        className="w-full h-full max-h-[90vh] object-contain"
        onCanPlay={() => setIsLoading(false)}
        {...props}
      >
        Your browser does not support the video tag.
      </video>

      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="text-center text-white">
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-2" />
            <p className="text-sm">Loading video...</p>
          </div>
        </div>
      )}

      {/* Error overlay */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="text-center text-white">
            <p className="text-lg mb-2">Failed to load video</p>
            <p className="text-sm text-white/60">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}