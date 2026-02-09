"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import { TrendingCreatorCard } from "@/features/trending-creators/components/TrendingCreatorCard";

// Skeleton loading component
const SkeletonCard = () => {
  return (
    <div className="shrink-0 w-[320px] sm:w-[340px] md:w-[360px]">
      <div className="rounded-2xl border border-white/12 bg-linear-to-br from-[#ffffff26] via-[#cbb8ff1c] to-[#6d4aff1a] p-[1.5px] backdrop-blur-[30px] overflow-hidden">
        <div className="rounded-2xl bg-linear-to-b from-white/35 via-[#c6b6ff12] to-[#6f4aff08] p-6">
          <div className="h-48 w-full bg-white/10 rounded-t-2xl mb-4 animate-pulse" />
          <div className="h-4 w-3/4 bg-white/10 rounded mb-2 animate-pulse" />
          <div className="h-4 w-1/2 bg-white/10 rounded mb-4 animate-pulse" />
          <div className="h-10 w-full bg-white/10 rounded-lg animate-pulse" />
        </div>
      </div>
    </div>
  );
};

// 3 Glowing accent dots component
const GlowingDots = () => {
  return (
    <div className="flex items-center gap-2 mb-2">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full bg-linear-to-br from-purple-400 to-pink-400"
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.6, 1, 0.6],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            delay: i * 0.2,
            ease: "easeInOut",
          }}
          style={{
            boxShadow: "0 0 10px rgba(168, 85, 247, 0.8), 0 0 20px rgba(236, 72, 153, 0.6)",
          }}
        />
      ))}
    </div>
  );
};

export function TrendingCreatorsCarousel({
  creators = [],
  isLoading = false,
  error = null,
}) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const scrollPositionRef = useRef(0);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartScrollRef = useRef(0);
  const animationFrameRef = useRef(null);
  const currentSpeedRef = useRef(1.2); // Smooth speed interpolation
  const isButtonInteractionRef = useRef(false); // Track button interactions
  const touchStartXRef = useRef(0);
  const touchStartScrollRef = useRef(0);
  const isTouchingRef = useRef(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [cardWidth, setCardWidth] = useState(220);

  // Calculate responsive card width
  useEffect(() => {
    const updateCardWidth = () => {
      if (typeof window === "undefined") return;
      if (window.innerWidth < 640) {
        setCardWidth(220);
      } else if (window.innerWidth < 1024) {
        setCardWidth(250);
      } else {
        setCardWidth(280);
      }
    };

    updateCardWidth();
    window.addEventListener("resize", updateCardWidth);
    return () => window.removeEventListener("resize", updateCardWidth);
  }, []);

  const gap = 12; // gap-3 = 12px (reduced gap between cards)
  const cardWithGap = cardWidth + gap;
  const singleSetWidth = creators.length * cardWithGap - gap;

  // Triple duplication technique for seamless infinite loop
  const loopedCreators = creators.length > 0
    ? [...creators, ...creators, ...creators]
    : [];

  // Smooth speed interpolation
  useEffect(() => {
    const baseSpeed = 1.2; // pixels per frame
    const hoverSpeed = 0.4; // slower on hover
    const targetSpeed = isHovered ? hoverSpeed : baseSpeed;
    const speedChangeRate = 0.15; // Smooth interpolation rate (0-1, lower = smoother)

    const interpolateSpeed = () => {
      const currentSpeed = currentSpeedRef.current;
      const diff = targetSpeed - currentSpeed;
      
      if (Math.abs(diff) > 0.01) {
        currentSpeedRef.current += diff * speedChangeRate;
        requestAnimationFrame(interpolateSpeed);
      } else {
        currentSpeedRef.current = targetSpeed;
      }
    };

    interpolateSpeed();
  }, [isHovered]);

  // Start/restart animation function
  const startAnimation = useCallback(() => {
    if (isLoading || creators.length === 0 || isDraggingRef.current || isTouchingRef.current || animationFrameRef.current) return;

    const animate = () => {
      // Continue animation loop, only pause if actively dragging, touching, or interacting with button
      if (!contentRef.current || creators.length === 0 || isDraggingRef.current || isTouchingRef.current) {
        animationFrameRef.current = null;
        return;
      }

      // Only pause scroll if button interaction is active, but keep animation loop running
      if (!isButtonInteractionRef.current) {
        const currentScroll = scrollPositionRef.current;
        const maxScroll = singleSetWidth * 2; // End of second set
        const speed = currentSpeedRef.current; // Use interpolated speed

        // When we reach end of second set, reset to start of second set (seamless)
        if (currentScroll >= maxScroll) {
          scrollPositionRef.current = singleSetWidth; // Reset to start of second set
          if (contentRef.current) {
            contentRef.current.style.transition = "none";
            contentRef.current.style.transform = `translate3d(-${singleSetWidth}px, 0, 0)`;
            void contentRef.current.offsetWidth; // Force reflow
            contentRef.current.style.transition = "";
          }
        } else if (currentScroll < singleSetWidth) {
          // When we scroll before start of second set, reset to end of second set
          scrollPositionRef.current = maxScroll - (singleSetWidth - currentScroll);
          if (contentRef.current) {
            contentRef.current.style.transition = "none";
            contentRef.current.style.transform = `translate3d(-${scrollPositionRef.current}px, 0, 0)`;
            void contentRef.current.offsetWidth;
            contentRef.current.style.transition = "";
          }
        } else {
          // Normal scrolling within second set - use smooth transform
          scrollPositionRef.current = currentScroll + speed;
          if (contentRef.current) {
            // Use transform3d for hardware acceleration and smoother animation
            contentRef.current.style.transform = `translate3d(-${scrollPositionRef.current}px, 0, 0)`;
            contentRef.current.style.willChange = "transform";
          }
        }
      }

      // Always continue animation loop to check button interaction state
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    // Initialize to start of second set (middle set) if needed
    if (scrollPositionRef.current === 0) {
      scrollPositionRef.current = singleSetWidth;
      if (contentRef.current) {
        contentRef.current.style.transition = "none";
        contentRef.current.style.transform = `translate3d(-${singleSetWidth}px, 0, 0)`;
        contentRef.current.style.willChange = "transform";
        void contentRef.current.offsetWidth;
        contentRef.current.style.transition = "";
      }
    }

    animationFrameRef.current = requestAnimationFrame(animate);
  }, [isLoading, creators.length, singleSetWidth]);

  // Continuous auto-scroll
  useEffect(() => {
    startAnimation();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [startAnimation]);

  // Mouse drag handlers
  const handleMouseDown = useCallback((e) => {
    if (!contentRef.current) return;
    
    // Check if the click is on a button or interactive element
    const target = e.target;
    const isButtonClick = target.closest('button') !== null || 
                         target.closest('[role="button"]') !== null ||
                         target.closest('a') !== null;
    
    // If it's a button click, pause scroll but don't start dragging
    if (isButtonClick) {
      isButtonInteractionRef.current = true;
      return;
    }
    
    // Start dragging - pause auto-scroll
    isDraggingRef.current = true;
    setIsDragging(true);
    dragStartXRef.current = e.clientX;
    dragStartScrollRef.current = scrollPositionRef.current;
    
    // Don't cancel animation frame - let it pause naturally by checking isDraggingRef
  }, []);

  const handleMouseMove = useCallback((e) => {
    if (!isDraggingRef.current || !contentRef.current) return;
    
    const deltaX = dragStartXRef.current - e.clientX;
    let newScroll = dragStartScrollRef.current + deltaX;
    
    // Handle seamless looping
    if (newScroll >= singleSetWidth * 2) {
      newScroll = singleSetWidth + (newScroll - singleSetWidth * 2);
      scrollPositionRef.current = newScroll;
      contentRef.current.style.transition = "none";
      contentRef.current.style.transform = `translateX(-${newScroll}px)`;
      void contentRef.current.offsetWidth;
      contentRef.current.style.transition = "";
      dragStartScrollRef.current = newScroll;
      dragStartXRef.current = e.clientX;
    } else if (newScroll < singleSetWidth) {
      newScroll = singleSetWidth * 2 - (singleSetWidth - newScroll);
      scrollPositionRef.current = newScroll;
      contentRef.current.style.transition = "none";
      contentRef.current.style.transform = `translateX(-${newScroll}px)`;
      void contentRef.current.offsetWidth;
      contentRef.current.style.transition = "";
      dragStartScrollRef.current = newScroll;
      dragStartXRef.current = e.clientX;
    } else {
      scrollPositionRef.current = newScroll;
      contentRef.current.style.transform = `translateX(-${newScroll}px)`;
    }
  }, [singleSetWidth]);

  const handleMouseUp = useCallback(() => {
    const wasDragging = isDraggingRef.current;
    const wasButtonInteraction = isButtonInteractionRef.current;
    isDraggingRef.current = false;
    setIsDragging(false);
    
    // Reset button interaction after mouse up (with slight delay to allow click to complete)
    setTimeout(() => {
      isButtonInteractionRef.current = false;
      
      // Restart animation if it was stopped during drag or button interaction
      if ((wasDragging || wasButtonInteraction) && !animationFrameRef.current && !isLoading && creators.length > 0 && !isDraggingRef.current) {
        startAnimation();
      }
    }, 150);
  }, [isLoading, creators.length, startAnimation]);

  const handleMouseLeave = useCallback(() => {
    const wasDragging = isDraggingRef.current;
    const wasButtonInteraction = isButtonInteractionRef.current;
    isDraggingRef.current = false;
    setIsDragging(false);
    // Reset button interaction state when mouse leaves
    isButtonInteractionRef.current = false;
    
    // Restart animation if it was stopped during drag or button interaction
    if ((wasDragging || wasButtonInteraction) && !animationFrameRef.current && !isLoading && creators.length > 0) {
      // Small delay to ensure state is fully reset
      setTimeout(() => {
        if (!isDraggingRef.current && !isButtonInteractionRef.current && !animationFrameRef.current) {
          startAnimation();
        }
      }, 50);
    }
  }, [isLoading, creators.length, startAnimation]);

  // Touch handlers
  const handleTouchStart = useCallback((e) => {
    if (!contentRef.current) return;
    isTouchingRef.current = true;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartScrollRef.current = scrollPositionRef.current;
    
    // Don't cancel animation frame - let it pause naturally by checking isTouchingRef
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (!isTouchingRef.current || !contentRef.current) return;
    
    const deltaX = touchStartXRef.current - e.touches[0].clientX;
    let newScroll = touchStartScrollRef.current + deltaX;
    
    // Handle seamless looping
    if (newScroll >= singleSetWidth * 2) {
      newScroll = singleSetWidth + (newScroll - singleSetWidth * 2);
      scrollPositionRef.current = newScroll;
      contentRef.current.style.transition = "none";
      contentRef.current.style.transform = `translateX(-${newScroll}px)`;
      void contentRef.current.offsetWidth;
      contentRef.current.style.transition = "";
      touchStartScrollRef.current = newScroll;
      touchStartXRef.current = e.touches[0].clientX;
    } else if (newScroll < singleSetWidth) {
      newScroll = singleSetWidth * 2 - (singleSetWidth - newScroll);
      scrollPositionRef.current = newScroll;
      contentRef.current.style.transition = "none";
      contentRef.current.style.transform = `translateX(-${newScroll}px)`;
      void contentRef.current.offsetWidth;
      contentRef.current.style.transition = "";
      touchStartScrollRef.current = newScroll;
      touchStartXRef.current = e.touches[0].clientX;
    } else {
      scrollPositionRef.current = newScroll;
      contentRef.current.style.transform = `translateX(-${newScroll}px)`;
    }
  }, [singleSetWidth]);

  const handleTouchEnd = useCallback(() => {
    const wasTouching = isTouchingRef.current;
    isTouchingRef.current = false;
    
    // Restart animation after touch ends
    if (wasTouching && !animationFrameRef.current && !isLoading && creators.length > 0) {
      setTimeout(() => {
        if (!isTouchingRef.current && !isDraggingRef.current && !animationFrameRef.current) {
          startAnimation();
        }
      }, 100);
    }
  }, [isLoading, creators.length, startAnimation]);

  // Mouse wheel handler
  const handleWheel = useCallback((e) => {
    if (!contentRef.current) return;
    e.preventDefault();
    
    const delta = e.deltaY > 0 ? 50 : -50;
    let newScroll = scrollPositionRef.current + delta;
    
    // Handle seamless looping
    if (newScroll >= singleSetWidth * 2) {
      newScroll = singleSetWidth + (newScroll - singleSetWidth * 2);
      scrollPositionRef.current = newScroll;
      contentRef.current.style.transition = "none";
      contentRef.current.style.transform = `translateX(-${newScroll}px)`;
      void contentRef.current.offsetWidth;
      contentRef.current.style.transition = "";
    } else if (newScroll < singleSetWidth) {
      newScroll = singleSetWidth * 2 - (singleSetWidth - newScroll);
      scrollPositionRef.current = newScroll;
      contentRef.current.style.transition = "none";
      contentRef.current.style.transform = `translateX(-${newScroll}px)`;
      void contentRef.current.offsetWidth;
      contentRef.current.style.transition = "";
    } else {
      scrollPositionRef.current = newScroll;
      contentRef.current.style.transform = `translateX(-${newScroll}px)`;
    }
  }, [singleSetWidth]);

  // Add global mouse event listeners for drag
  useEffect(() => {
    if (isDraggingRef.current) {
      const handleGlobalMouseMove = (e) => handleMouseMove(e);
      const handleGlobalMouseUp = () => handleMouseUp();
      
      window.addEventListener("mousemove", handleGlobalMouseMove);
      window.addEventListener("mouseup", handleGlobalMouseUp);
      
      return () => {
        window.removeEventListener("mousemove", handleGlobalMouseMove);
        window.removeEventListener("mouseup", handleGlobalMouseUp);
      };
    }
  }, [handleMouseMove, handleMouseUp]);

  // Loading state
  if (isLoading) {
    return (
      <div className="relative w-full overflow-hidden">
        <div className="flex gap-6">
          {[...Array(6)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-400">Failed to load trending creators. Please try again.</div>
      </div>
    );
  }

  // Empty state
  if (creators.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white/60">No trending creators found.</div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-visible [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        handleMouseLeave();
        // Ensure button interaction is reset when leaving container
        isButtonInteractionRef.current = false;
        
        // Ensure animation restarts when leaving container
        if (!animationFrameRef.current && !isLoading && creators.length > 0 && !isDraggingRef.current) {
          setTimeout(() => {
            if (!isButtonInteractionRef.current && !animationFrameRef.current) {
              startAnimation();
            }
          }, 100);
        }
      }}
      onWheel={handleWheel}
      style={{
        cursor: isDragging ? "grabbing" : "grab",
        scrollbarWidth: "none",
        msOverflowStyle: "none",
      }}
    >
      <div
        ref={contentRef}
        className="flex gap-17 pt-8"
        style={{
          width: `${singleSetWidth * 3}px`,
          scrollSnapType: "none", // We handle snapping manually for better control
          willChange: "transform",
          backfaceVisibility: "hidden",
          perspective: 1000,
        }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {loopedCreators.map((creator, index) => {
          const gradientIndex = index % 5;
          const originalIndex = index % creators.length;
          
          return (
            <motion.div
              key={`${creator.handle || creator.creatorId || creator.creatorUsername || 'creator'}-${index}`}
              className="shrink-0 w-[220px] sm:w-[250px] md:w-[280px] snap-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: originalIndex * 0.05 }}
              whileHover={{ 
                scale: 1.02, 
                y: -4, 
                transition: { 
                  duration: 0.3, 
                  ease: "easeOut",
                  type: "spring",
                  stiffness: 300,
                  damping: 20
                } 
              }}
              style={{ willChange: "transform" }}
            >
              <div 
                data-card-index={index}
                onMouseEnter={(e) => {
                  // Check if mouse is over a button when entering card
                  const target = e.target;
                  const isOverButton = target.closest('button') !== null || 
                                     target.closest('[role="button"]') !== null ||
                                     target.closest('a') !== null;
                  if (isOverButton) {
                    isButtonInteractionRef.current = true;
                  }
                }}
                onMouseMove={(e) => {
                  // Check if we're over a button - update state accordingly
                  const target = e.target;
                  const isOverButton = target.closest('button') !== null || 
                                     target.closest('[role="button"]') !== null ||
                                     target.closest('a') !== null;
                  isButtonInteractionRef.current = isOverButton;
                }}
                onMouseLeave={() => {
                  // Reset button interaction when mouse leaves card
                  isButtonInteractionRef.current = false;
                  
                  // Ensure animation restarts if it was paused
                  if (!animationFrameRef.current && !isLoading && creators.length > 0 && !isDraggingRef.current) {
                    setTimeout(() => {
                      if (!isButtonInteractionRef.current && !animationFrameRef.current) {
                        startAnimation();
                      }
                    }, 100);
                  }
                }}
              >
                <div className="transform scale-x-[1.20] scale-y-[1.15] hover:-translate-y-2 transition-transform duration-300">
                  <TrendingCreatorCard
                    creator={creator}
                    index={originalIndex}
                    enableHover={true}
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
      
    </div>
  );
}

// Export component with title section including glowing dots
export function TrendingCreatorsSection({
  creators = [],
  isLoading = false,
  error = null,
}) {
  return (
    <section className="relative overflow-x-visible">
      <div className="relative z-10">
        {/* Title section */}
        <div className="mb-6 px-6">
          <h2 className="text-4xl font-bold flex items-center gap-2">
            <Flame className="w-8 h-8 text-white" />
            <span className="text-white">Trending </span>
            <span className="text-purple-200">Creators</span>
          </h2>
        </div>
        
        {/* Carousel - breaks out of container to edge of screen with overflow effect */}
        <div className="relative left-1/2 -translate-x-1/2 w-screen overflow-x-visible px-6">
          <TrendingCreatorsCarousel
            creators={creators}
            isLoading={isLoading}
            error={error}
          />
        </div>
      </div>
    </section>
  );
}
