"use client";

import { useState, useRef, useEffect } from "react";
import { ProgressiveImage } from "./ProgressiveImage";
import { StreamingVideo } from "./StreamingVideo";
import { ImageSkeleton } from "@/components/ui/skeletons";

/**
 * Lazy loading component for images and videos
 * Only loads media when it enters the viewport
 */
export function LazyMedia({
  type = "image", // "image" | "video"
  src,
  thumbnail,
  alt,
  width,
  height,
  fill,
  sizes,
  className = "",
  videoProps = {},
  imageProps = {},
  ...props
}) {
  const [isInView, setIsInView] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            setHasIntersected(true);
            // Once loaded, we can disconnect the observer
            if (containerRef.current) {
              observer.unobserve(containerRef.current);
            }
          }
        });
      },
      {
        // Start loading when element is 200px away from viewport
        rootMargin: "200px",
        threshold: 0.01,
      }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      if (containerRef.current) {
        observer.unobserve(containerRef.current);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className={className}>
      {!hasIntersected ? (
        // Show skeleton while waiting to load
        <ImageSkeleton className="w-full h-full" aspectRatio="" />
      ) : type === "video" ? (
        <StreamingVideo
          src={src}
          poster={thumbnail}
          className={className}
          {...videoProps}
          {...props}
        />
      ) : (
        <ProgressiveImage
          src={src}
          alt={alt}
          width={width}
          height={height}
          fill={fill}
          sizes={sizes}
          className={className}
          blurDataURL={thumbnail}
          {...imageProps}
          {...props}
        />
      )}
    </div>
  );
}

