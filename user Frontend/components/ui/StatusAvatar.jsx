"use client";

import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

/**
 * StatusAvatar Component
 * 
 * A reusable avatar component with an online status indicator.
 * Displays a circular avatar (image or initials) with a small status dot
 * at the bottom-right corner, similar to typical chat presence indicators.
 * 
 * Features:
 * - Shows avatar image or fallback initials
 * - Status dot overlay in bottom-right corner
 * - Two states: "active" (green with glow) and "inactive" (gray)
 * - Smooth transitions and animations
 * - Fully customizable with Tailwind CSS
 * 
 * @param {string} src - Avatar image URL
 * @param {string} alt - Alt text for avatar image
 * @param {string} initials - Fallback initials if image fails to load
 * @param {string} status - Status state: "active" or "inactive" (default: "active")
 * @param {string} className - Additional CSS classes for avatar container
 * @param {string} size - Avatar size: "sm", "md", "lg", "xl" (default: "lg")
 * @param {function} onError - Callback when image fails to load
 */
export function StatusAvatar({
  src,
  alt = "User avatar",
  initials = "U",
  status = "active",
  className = "",
  size = "lg",
  onError,
  ...props // Allow passing through security props
}) {
  // Size configurations for avatar and status dot
  const sizeConfig = {
    sm: {
      avatar: "h-12 w-12",
      border: "border-2",
      dot: "h-3 w-3",
      dotBorder: "border-2",
      dotPosition: "bottom-0 right-0",
    },
    md: {
      avatar: "h-16 w-16",
      border: "border-3",
      dot: "h-3.5 w-3.5",
      dotBorder: "border-2",
      dotPosition: "bottom-0 right-0",
    },
    lg: {
      avatar: "h-24 w-24",
      border: "border-4",
      dot: "h-4 w-4",
      dotBorder: "border-[3px]",
      dotPosition: "bottom-0.5 right-0.5",
    },
    xl: {
      avatar: "h-32 w-32",
      border: "border-4",
      dot: "h-5 w-5",
      dotBorder: "border-[3px]",
      dotPosition: "bottom-1 right-1",
    },
  };

  const config = sizeConfig[size] || sizeConfig.lg;

  return (
    <div className={cn("relative inline-block", className)}>
      {/* Avatar */}
      <Avatar className={cn(
        config.avatar,
        config.border,
        "border-white/40 shadow-xl transition-all duration-300"
      )}>
        <AvatarImage 
          src={src} 
          alt={alt}
          onError={onError}
          // 🔒 Security: Prevent easy extraction (can be overridden via props)
          onContextMenu={(e) => {
            if (props.onContextMenu) {
              props.onContextMenu(e);
            } else {
              e.preventDefault();
            }
          }}
          draggable={props.draggable !== undefined ? props.draggable : false}
          style={{ 
            userSelect: 'none', 
            pointerEvents: 'auto',
            ...props.style 
          }}
          onAuxClick={(e) => {
            if (e.button === 1) e.preventDefault(); // Middle mouse button
            if (props.onAuxClick) props.onAuxClick(e);
          }}
          onMouseDown={(e) => {
            // Prevent Ctrl+click (Windows) or Cmd+click (Mac) from opening in new tab
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
            }
            if (props.onMouseDown) props.onMouseDown(e);
          }}
        />
        <AvatarFallback className="bg-linear-to-br from-purple-500/40 to-pink-500/40 text-white font-bold text-xl">
          {initials}
        </AvatarFallback>
      </Avatar>

      {/* Status Dot - Bottom Right Corner - Only show when active */}
      {status === "active" && (
        <span
          className={cn(
            "absolute rounded-full transition-all duration-300",
            config.dot,
            config.dotBorder,
            config.dotPosition,
            "border-white bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)] animate-pulse"
          )}
          aria-label="Active"
        />
      )}
    </div>
  );
}

