"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { ImageSkeleton } from "@/components/ui/skeletons";
import { motion, AnimatePresence } from "framer-motion";

/**
 * Progressive image component with blur-up effect
 * Shows a low-quality placeholder while the full image loads
 */
export function ProgressiveImage({
  src,
  alt,
  width,
  height,
  fill,
  sizes,
  className = "",
  blurDataURL,
  priority = false,
  onLoad,
  onError,
  ...props
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  // Validate src - ensure it's a valid non-empty string
  const validSrc = src && typeof src === 'string' && src.trim() !== '' ? src : null;
  const [imageSrc, setImageSrc] = useState(validSrc);

  useEffect(() => {
    const newSrc = src && typeof src === 'string' && src.trim() !== '' ? src : null;
    setImageSrc(newSrc);
    setIsLoading(true);
    setHasError(false);
  }, [src]);

  const handleLoad = () => {
    setIsLoading(false);
    if (onLoad) onLoad();
  };

  const handleError = (e) => {
    // Only log if src is valid (not empty/null)
    if (src && typeof src === 'string' && src.trim() !== '') {
      console.error('ProgressiveImage: Failed to load image', src);
    }
    setIsLoading(false);
    setHasError(true);
    if (onError) onError(e);
  };

  // Generate a simple blur data URL if not provided
  const defaultBlurDataURL =
    blurDataURL ||
    "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iIzMzMzMzMyIvPjwvc3ZnPg==";

  // When using fill, the wrapper needs to be absolute to take full parent height
  // Extract className to avoid applying it to wrapper when fill is used
  const imageClassName = fill ? className : '';
  const wrapperClassName = fill 
    ? `absolute inset-0 overflow-hidden`
    : `relative overflow-hidden ${className}`;

  return (
    <div className={wrapperClassName}>
      {/* Skeleton loader - shown while loading */}
      <AnimatePresence>
        {isLoading && !hasError && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 z-10"
          >
            <ImageSkeleton className="w-full h-full" aspectRatio="" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Blur placeholder - shown while loading */}
      {blurDataURL && isLoading && (
        <motion.div
          className="absolute inset-0 z-0"
          initial={{ opacity: 1, scale: 1.1 }}
          animate={{ opacity: isLoading ? 1 : 0 }}
          transition={{ duration: 0.3 }}
        >
          <Image
            src={blurDataURL}
            alt={alt}
            fill={fill || !width || !height}
            width={width}
            height={height}
            sizes={sizes}
            className="object-cover blur-md scale-110"
            unoptimized
            priority={priority}
          />
        </motion.div>
      )}

      {/* Main image */}
      {!hasError && imageSrc && imageSrc.trim() !== '' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isLoading ? 0 : 1 }}
          transition={{ duration: 0.3 }}
          className={fill ? "absolute inset-0" : "relative"}
        >
          <Image
            src={imageSrc}
            alt={alt || 'Image'}
            width={width}
            height={height}
            fill={fill || !width || !height}
            sizes={sizes}
            className={imageClassName}
            onLoad={handleLoad}
            onError={handleError}
            priority={priority}
            unoptimized={props.unoptimized !== false}
            {...props}
          />
        </motion.div>
      )}

      {/* Error fallback - try regular img tag as fallback */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <div className="text-center text-white/60">
            <p className="text-sm mb-2">Failed to load image</p>
            {/* Fallback to regular img tag - only if src is valid */}
            {src && typeof src === 'string' && src.trim() !== '' && (
              <img
                src={src}
                alt={alt || 'Image'}
                className={`${className} max-w-full max-h-full object-contain`}
                onError={(e) => {
                  console.error('Fallback img tag also failed:', src);
                  e.target.style.display = 'none';
                }}
                style={{ maxWidth: '100%', maxHeight: '100%' }}
              />
            )}
          </div>
        </div>
      )}
      
      {/* No valid src provided */}
      {!imageSrc && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <div className="text-center text-white/60">
            <p className="text-sm">No image available</p>
          </div>
        </div>
      )}
    </div>
  );
}

