"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SubscriptionCard } from "./SubscriptionCard";

/**
 * TrendingCreatorsScroll Component
 * 
 * A modern, horizontally scrollable container for creator cards that automatically
 * switches to scrollable layout when there are more than 4 cards.
 * 
 * Features:
 * - Smooth horizontal scrolling with mouse wheel, click-and-drag, and touch/swipe
 * - Auto-scroll/carousel effect with pause on hover/interaction
 * - Optional arrow buttons for navigation
 * - Fully responsive, mobile-first design
 * - Hidden scrollbar by default, visible on hover
 * - Clean, flat background with rounded corners
 * 
 * @param {Array} creators - Array of creator objects to display
 * @param {boolean} isLoading - Loading state
 * @param {Error} error - Error state
 * @param {number} threshold - Number of cards before switching to scroll (default: 4)
 * @param {boolean} showArrows - Show navigation arrows (default: true)
 * @param {boolean} autoScroll - Enable auto-scroll/carousel (default: true)
 * @param {number} autoScrollSpeed - Auto-scroll speed in pixels per second (default: 30)
 * @param {number} autoScrollDelay - Delay before auto-scroll resumes after interaction (ms, default: 3000)
 * @param {string} className - Additional CSS classes
 */
export function TrendingCreatorsScroll({
  creators = [],
  isLoading = false,
  error = null,
  threshold = 4,
  showArrows = true,
  autoScroll = true,
  autoScrollSpeed = 30, // pixels per second
  autoScrollDelay = 3000, // milliseconds
  className = "",
}) {
  const scrollContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const autoScrollAnimationRef = useRef(null);
  const pauseTimeoutRef = useRef(null);

  // Check if we should use scrollable layout (more than threshold cards)
  const shouldScroll = creators.length > threshold;

  // Auto-scroll functionality with smooth animation using requestAnimationFrame
  const startAutoScroll = useCallback(() => {
    if (!autoScroll || !shouldScroll || !scrollContainerRef.current) return;

    // Cancel any existing animation frame
    if (autoScrollAnimationRef.current) {
      cancelAnimationFrame(autoScrollAnimationRef.current);
    }

    const container = scrollContainerRef.current;
    const scrollStep = autoScrollSpeed / 60; // Convert pixels/second to pixels per frame (60fps)

    const animate = () => {
      // Check if we should continue animating
      if (!container || isPaused || isDragging || isHovered) {
        autoScrollAnimationRef.current = requestAnimationFrame(animate);
        return;
      }

      const { scrollLeft, scrollWidth, clientWidth } = container;
      const maxScroll = scrollWidth - clientWidth;

      // Check if we've reached the end
      if (scrollLeft >= maxScroll - 1) {
        // Loop back to start smoothly
        container.scrollTo({
          left: 0,
          behavior: "smooth",
        });
        // Wait a bit before resuming auto-scroll after loop
        setTimeout(() => {
          if (autoScroll && shouldScroll && !isPaused && !isDragging && !isHovered) {
            autoScrollAnimationRef.current = requestAnimationFrame(animate);
          }
        }, 500);
      } else {
        // Continue scrolling smoothly
        container.scrollLeft += scrollStep;
        autoScrollAnimationRef.current = requestAnimationFrame(animate);
      }
    };

    // Start animation loop
    autoScrollAnimationRef.current = requestAnimationFrame(animate);
    // Note: autoScrollAnimationRef is intentionally omitted from deps as refs are stable
  }, [autoScroll, shouldScroll, autoScrollSpeed, isPaused, isDragging, isHovered]);

  // Pause auto-scroll on user interaction
  const pauseAutoScroll = useCallback(() => {
    setIsPaused(true);

    // Clear existing timeout
    if (pauseTimeoutRef.current) {
      clearTimeout(pauseTimeoutRef.current);
    }

    // Resume after delay
    pauseTimeoutRef.current = setTimeout(() => {
      setIsPaused(false);
    }, autoScrollDelay);
    // Note: pauseTimeoutRef is intentionally omitted from deps as refs are stable
  }, [autoScrollDelay]);

  // Initialize and manage auto-scroll
  useEffect(() => {
    if (autoScroll && shouldScroll && !isPaused && !isDragging && !isHovered) {
      startAutoScroll();
    } else {
      // Cancel animation frame if active
      if (autoScrollAnimationRef.current) {
        cancelAnimationFrame(autoScrollAnimationRef.current);
        autoScrollAnimationRef.current = null;
      }
    }

    return () => {
      // Cleanup animation frame
      if (autoScrollAnimationRef.current) {
        cancelAnimationFrame(autoScrollAnimationRef.current);
      }
      // Cleanup pause timeout
      if (pauseTimeoutRef.current) {
        clearTimeout(pauseTimeoutRef.current);
      }
    };
    // Note: Refs are intentionally omitted from deps as they are stable
  }, [autoScroll, shouldScroll, isPaused, isDragging, isHovered, startAutoScroll]);

  // Update scroll button visibility
  const updateScrollButtons = useCallback(() => {
    if (!scrollContainerRef.current) return;

    const container = scrollContainerRef.current;
    const { scrollLeft, scrollWidth, clientWidth } = container;

    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
  }, []);

  // Scroll handler
  const handleScroll = useCallback(() => {
    updateScrollButtons();
    // Pause auto-scroll on manual scroll
    if (autoScroll) {
      pauseAutoScroll();
    }
  }, [updateScrollButtons, autoScroll, pauseAutoScroll]);

  // Initialize scroll button states
  useEffect(() => {
    updateScrollButtons();
    
    // Update on window resize
    const handleResize = () => {
      updateScrollButtons();
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [updateScrollButtons, creators.length]);

  // Mouse wheel horizontal scrolling
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !shouldScroll) return;

    const handleWheel = (e) => {
      // Only handle horizontal scroll when holding Shift or when scrolling horizontally
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        container.scrollLeft += e.deltaX;
        // Pause auto-scroll on wheel scroll
        if (autoScroll) {
          pauseAutoScroll();
        }
      } else if (e.shiftKey) {
        // Shift + vertical scroll = horizontal scroll
        e.preventDefault();
        container.scrollLeft += e.deltaY;
        // Pause auto-scroll on wheel scroll
        if (autoScroll) {
          pauseAutoScroll();
        }
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [shouldScroll, autoScroll, pauseAutoScroll]);

  // Click and drag functionality
  const handleMouseDown = (e) => {
    if (!shouldScroll || !scrollContainerRef.current) return;
    
    setIsDragging(true);
    setStartX(e.pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
    scrollContainerRef.current.style.cursor = "grabbing";
    scrollContainerRef.current.style.userSelect = "none";
    
    // Pause auto-scroll on drag
    if (autoScroll) {
      pauseAutoScroll();
    }
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.style.cursor = "grab";
      scrollContainerRef.current.style.userSelect = "";
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.style.cursor = "grab";
      scrollContainerRef.current.style.userSelect = "";
    }
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !scrollContainerRef.current || !shouldScroll) return;
    e.preventDefault();
    
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 2; // Scroll speed multiplier
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  // Touch/swipe support
  const handleTouchStart = (e) => {
    if (!shouldScroll || !scrollContainerRef.current) return;
    setStartX(e.touches[0].pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
    
    // Pause auto-scroll on touch
    if (autoScroll) {
      pauseAutoScroll();
    }
  };

  const handleTouchMove = (e) => {
    if (!shouldScroll || !scrollContainerRef.current) return;
    const x = e.touches[0].pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 1.5; // Touch scroll speed
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
    
    // Keep auto-scroll paused during touch
    if (autoScroll) {
      pauseAutoScroll();
    }
  };

  // Arrow navigation
  const scroll = (direction) => {
    if (!scrollContainerRef.current) return;

    const container = scrollContainerRef.current;
    const cardWidth = container.querySelector(".creator-card")?.offsetWidth || 320;
    const gap = 24; // Match gap-6 (1.5rem = 24px)
    const scrollAmount = cardWidth + gap;

    container.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });

    // Pause auto-scroll on manual arrow navigation
    if (autoScroll) {
      pauseAutoScroll();
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className={`flex items-center justify-center py-12 ${className}`}>
        <div className="text-white/60">Loading trending creators...</div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={`flex items-center justify-center py-12 ${className}`}>
        <div className="text-red-400">Failed to load trending creators. Please try again.</div>
      </div>
    );
  }

  // Empty state
  if (creators.length === 0) {
    return (
      <div className={`flex items-center justify-center py-12 ${className}`}>
        <div className="text-white/60">No trending creators found.</div>
      </div>
    );
  }

  // Grid layout for 4 or fewer cards
  if (!shouldScroll) {
    return (
      <div className={`grid gap-6 lg:grid-cols-4 md:grid-cols-2 ${className}`}>
        {creators.map((creator, index) => (
          <motion.div
            key={`${creator.handle}-${index}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            whileHover={{ y: -6 }}
          >
            <SubscriptionCard
              bannerSrc={creator.bannerSrc}
              avatarSrc={creator.avatarSrc}
              name={creator.name}
              handle={creator.handle}
              verified={creator.verified}
              category={creator.category}
              subscribers={creator.subscribers}
              rating={creator.rating}
              price={creator.price}
              isLive={creator.isLive}
              theme={creator.theme}
              index={index}
              creatorId={creator.creatorId}
            />
          </motion.div>
        ))}
      </div>
    );
  }

  // Scrollable layout for more than 4 cards
  return (
    <div
      className={`relative rounded-[18px] ${className}`}
      onMouseEnter={() => {
        setIsHovered(true);
        // Pause auto-scroll on hover
        if (autoScroll) {
          pauseAutoScroll();
        }
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        handleMouseLeave();
        // Resume auto-scroll after delay when mouse leaves
        if (autoScroll) {
          pauseAutoScroll();
        }
      }}
    >

      {/* Left arrow button */}
      {showArrows && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => scroll("left")}
          disabled={!canScrollLeft}
          className={`absolute left-3 md:left-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-full bg-black/40 backdrop-blur-md border border-white/20 text-white hover:bg-black/60 hover:border-white/40 transition-all duration-200 disabled:opacity-0 disabled:pointer-events-none ${
            canScrollLeft ? "opacity-100" : "opacity-0"
          }`}
          aria-label="Scroll left"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
      )}

      {/* Right arrow button */}
      {showArrows && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => scroll("right")}
          disabled={!canScrollRight}
          className={`absolute right-3 md:right-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 rounded-full bg-black/40 backdrop-blur-md border border-white/20 text-white hover:bg-black/60 hover:border-white/40 transition-all duration-200 disabled:opacity-0 disabled:pointer-events-none ${
            canScrollRight ? "opacity-100" : "opacity-0"
          }`}
          aria-label="Scroll right"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      )}

      {/* Scrollable container */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        className={`
          trending-creators-scroll
          flex gap-6 overflow-x-auto overflow-y-hidden
          px-4 md:px-6 pb-4 pt-1
          rounded-[18px]
          transition-all duration-300
          ${isDragging ? "cursor-grabbing" : "cursor-grab"}
          snap-x snap-mandatory
          ${isHovered ? "scrollbar-visible" : "scrollbar-hidden"}
        `}
        style={{
          scrollbarWidth: "thin",
          scrollbarColor: isHovered ? "rgba(168, 85, 247, 0.3) transparent" : "transparent transparent",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {creators.map((creator, index) => (
          <motion.div
            key={`${creator.handle}-${index}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            whileHover={{ y: -6 }}
            className="creator-card shrink-0 w-[280px] sm:w-[300px] md:w-[320px] snap-start"
          >
            <SubscriptionCard
              bannerSrc={creator.bannerSrc}
              avatarSrc={creator.avatarSrc}
              name={creator.name}
              handle={creator.handle}
              verified={creator.verified}
              category={creator.category}
              subscribers={creator.subscribers}
              rating={creator.rating}
              price={creator.price}
              isLive={creator.isLive}
              theme={creator.theme}
              index={index}
              creatorId={creator.creatorId}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

