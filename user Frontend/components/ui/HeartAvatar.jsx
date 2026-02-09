"use client";

import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * HeartAvatar Component
 * 
 * A reusable avatar component with a heart badge overlay
 * Used consistently across the Fans On Chain app for profile icons
 * 
 * @param {Object} props
 * @param {"sm" | "md" | "lg"} props.size - Avatar size (sm: 32px, md: 48px, lg: 80px)
 * @param {string} props.src - Optional image URL
 * @param {string} props.initials - Fallback initials to display
 * @param {boolean} props.isLiked - Whether the heart is filled/favorited
 * @param {Function} props.onToggleLike - Callback when heart is clicked
 * @param {string} props.alt - Alt text for image
 * @param {string} props.className - Additional classes for container
 * @param {boolean} props.showHeart - Whether to show heart badge (default: true)
 * @param {boolean} props.disabled - Disable heart interaction
 */
export function HeartAvatar({
  size = "md",
  src,
  initials = "?",
  isLiked = false,
  onToggleLike,
  alt = "Avatar",
  className = "",
  showHeart = true,
  disabled = false,
}) {
  // Size configurations
  const sizeConfig = {
    sm: {
      container: "h-8 w-8",
      avatar: "h-8 w-8",
      fallbackText: "text-xs",
      heartButton: "p-0.5",
      heartIcon: "h-2 w-2",
      heartPosition: "-bottom-0 -right-0",
    },
    md: {
      container: "h-10 w-10 sm:h-12 sm:w-12",
      avatar: "h-10 w-10 sm:h-12 sm:w-12",
      fallbackText: "text-sm sm:text-base",
      heartButton: "p-0.5 sm:p-1",
      heartIcon: "h-2.5 w-2.5 sm:h-3 sm:w-3",
      heartPosition: "-bottom-0 -right-0 sm:-bottom-0.5 sm:-right-0.5",
    },
    lg: {
      container: "h-20 w-20",
      avatar: "h-20 w-20",
      fallbackText: "text-2xl",
      heartButton: "p-1.5",
      heartIcon: "h-4 w-4",
      heartPosition: "-bottom-1 -right-1",
    },
  };

  const config = sizeConfig[size] || sizeConfig.md;

  const handleHeartClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && onToggleLike) {
      onToggleLike(e);
    }
  };

  return (
    <div className={cn("relative group/avatar", config.container, className)}>
      {/* Animated Glow Ring with breathing effect */}
      <div className="avatar-glow-ring absolute inset-0 rounded-full opacity-0 group-hover/avatar:opacity-100 transition-opacity duration-500 pointer-events-none" />
      
      {/* Pulsing Border */}
      <div className="avatar-pulse-ring absolute inset-0 rounded-full opacity-0 group-hover/avatar:opacity-100 pointer-events-none" />
      
      {/* Avatar */}
      <Avatar className={cn(
        "relative border-2 border-transparent group-hover/avatar:border-purple-400/50 rounded-full transition-all duration-500 z-10 feed-avatar",
        config.avatar
      )}>
        {src && src.trim() !== '' ? (
          <AvatarImage 
            src={src} 
            alt={alt}
            className="group-hover/avatar:scale-110 transition-transform duration-500 object-cover"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
            // 🔒 Security: Prevent easy extraction
            onContextMenu={(e) => e.preventDefault()}
            draggable={false}
            style={{ userSelect: 'none', pointerEvents: 'auto' }}
            onAuxClick={(e) => {
              if (e.button === 1) e.preventDefault(); // Middle mouse button
            }}
            onMouseDown={(e) => {
              // Prevent Ctrl+click (Windows) or Cmd+click (Mac) from opening in new tab
              if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
              }
            }}
          />
        ) : null}
        <AvatarFallback className={cn(
          "bg-linear-to-br from-purple-500/40 to-pink-500/40 text-white font-bold group-hover/avatar:from-purple-500/60 group-hover/avatar:to-pink-500/60 transition-all duration-500",
          config.fallbackText
        )}>
          {initials.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      
      {/* Heart Icon Overlay - Bottom Right */}
      {showHeart && (
        <button
          onClick={handleHeartClick}
          disabled={disabled}
          className={cn(
            "absolute z-20 group/heart rounded-full bg-linear-to-br from-pink-500 to-purple-600 border-2 border-white/20 shadow-lg transition-all duration-300",
            config.heartButton,
            config.heartPosition,
            !disabled && "hover:shadow-pink-500/50 hover:scale-110 active:scale-95 cursor-pointer",
            disabled && "opacity-50 cursor-not-allowed"
          )}
          title={isLiked ? "Remove from favorites" : "Add to favorites"}
        >
          <Heart 
            className={cn(
              "transition-all duration-300",
              config.heartIcon,
              isLiked 
                ? 'fill-white text-white drop-shadow-[0_0_4px_rgba(255,255,255,0.8)]' 
                : 'fill-white/70 text-white/70 group-hover/heart:fill-white group-hover/heart:text-white'
            )}
          />
        </button>
      )}
    </div>
  );
}

