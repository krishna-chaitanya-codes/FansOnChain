"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  CheckCircle2,
  Users,
  UserPlus,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * FeaturedContentCard - Premium content card with TikTok-style interactions
 * 
 * A beautiful, interactive card component for displaying featured content
 * with animations, hover states, and social interactions.
 * 
 * @param {Object} props
 * @param {Object} props.item - Content item data
 * @param {number} props.index - Card index for staggered animations
 * @param {Function} props.onAction - Callback for interactive actions
 * @param {string} props.className - Additional CSS classes
 */
export function FeaturedContentCard({ 
  item, 
  index = 0, 
  onAction,
  className 
}) {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [showHeartAnimation, setShowHeartAnimation] = useState(false);

  // Handle like toggle with animation
  const handleLike = (e) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    if (!isLiked) {
      setShowHeartAnimation(true);
      setTimeout(() => setShowHeartAnimation(false), 1000);
    }
  };

  // Handle save toggle
  const handleSave = (e) => {
    e.stopPropagation();
    setIsSaved(!isSaved);
  };

  // Handle card click
  const handleCardClick = () => {
    onAction?.("view", item);
  };

  // Handle action button click
  const handleAction = (action) => (e) => {
    e.stopPropagation();
    onAction?.(action, item);
  };

  // Parse likes count for display
  const parseLikes = () => {
    const baseCount = parseInt(item.likes?.replace(/[^0-9]/g, '') || '0');
    return isLiked ? `${(baseCount / 1000 + 0.1).toFixed(1)}K` : item.likes;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{ 
        duration: 0.5, 
        delay: index * 0.12,
        ease: [0.25, 0.46, 0.45, 0.94] // Custom easing for smoothness
      }}
      whileHover={{ y: -6 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className={cn(
        "group relative rounded-2xl overflow-hidden",
        "glass-strong hover:bg-white/15",
        "transition-all duration-500",
        "hover:shadow-[0_20px_40px_rgba(168,85,247,0.22)]",
        "border border-white/10 hover:border-white/25",
        "max-w-full",
        className
      )}
    >
      {/* Animated border glow on hover */}
      <motion.div 
        className="absolute inset-0 rounded-2xl pointer-events-none z-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: isHovered ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        style={{
          background: `linear-gradient(135deg, rgba(168,85,247,0.3) 0%, rgba(236,72,153,0.3) 50%, rgba(168,85,247,0.3) 100%)`,
          filter: 'blur(15px)',
          transform: 'scale(1.02)',
        }}
      />

      {/* Image Section with TikTok-style overlay */}
      <button
        type="button"
        onClick={handleCardClick}
        className="relative aspect-[4/5] w-full overflow-hidden focus:outline-none cursor-pointer"
        aria-label={`View ${item.title}`}
      >
        {/* Background Image with zoom effect */}
        <Image
          src={item.media}
          alt={item.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className={cn(
            "object-cover transition-all duration-700 ease-out",
            isHovered && "scale-110 brightness-90"
          )}
          priority={index < 3}
          unoptimized
        />

        {/* Gradient Overlay - Enhanced depth */}
        <div className={cn(
          "absolute inset-0 transition-all duration-500",
          "bg-gradient-to-t from-black/95 via-black/40 to-black/10",
          isHovered && "from-black/90 via-black/50"
        )} />

        {/* Double-tap heart animation */}
        <AnimatePresence>
          {showHeartAnimation && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1.2, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"
            >
              <Heart className="w-16 h-16 text-pink-500" fill="currentColor" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Video Play Button - Shows for video content */}
        {item.type === "video" && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: isHovered ? 1 : 0.7 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"
          >
            <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-xl border-2 border-white/50 flex items-center justify-center shadow-xl animate-pulse">
              <Play className="w-7 h-7 text-white ml-0.5" fill="currentColor" />
            </div>
          </motion.div>
        )}

        {/* Side Action Buttons - TikTok style - Hidden on mobile for cleaner look */}
        <motion.div 
          className="absolute bottom-16 right-2 md:right-3 flex flex-col gap-2 md:gap-3 z-10 hidden sm:flex"
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: index * 0.1 + 0.3, duration: 0.4 }}
        >
          {/* Like Button */}
          <ActionButton
            icon={Heart}
            count={parseLikes()}
            isActive={isLiked}
            activeGradient="from-pink-500 to-red-500"
            onClick={handleLike}
            fill={isLiked}
            medium
          />

          {/* Comment Button */}
          <ActionButton
            icon={MessageCircle}
            count={item.comments}
            onClick={handleAction("comment")}
            medium
          />

          {/* Save Button */}
          <ActionButton
            icon={Bookmark}
            isActive={isSaved}
            activeGradient="from-purple-500 to-indigo-500"
            onClick={handleSave}
            fill={isSaved}
            medium
          />

          {/* Share Button */}
          <ActionButton
            icon={Share2}
            onClick={handleAction("share")}
            medium
          />
        </motion.div>

        {/* Bottom Content Overlay */}
        <motion.div 
          className="absolute bottom-2 md:bottom-3 left-2 md:left-3 right-2 sm:right-14 z-10"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: index * 0.1 + 0.2, duration: 0.5 }}
        >
          <div className="space-y-1 md:space-y-1.5">
            {/* Creator Info */}
            <CreatorInfo 
              creator={item.creator} 
              onFollow={handleAction("follow")}
              medium
            />

            {/* Title */}
            <p className="text-white text-xs md:text-sm font-medium max-w-full line-clamp-2 md:line-clamp-1 drop-shadow-lg leading-tight md:leading-normal">
              {item.title}
            </p>

            {/* Stats */}
            <div className="flex items-center gap-2 md:gap-3 text-[10px] md:text-xs text-white/80">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3 md:w-3.5 md:h-3.5" />
                {item.views}
              </span>
              <span className="text-white/40">•</span>
              <span>{item.timeAgo}</span>
            </div>
          </div>
        </motion.div>

        {/* Price/Badge Tag - Top Left */}
        <motion.span
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: index * 0.1 + 0.4, duration: 0.4 }}
          className={cn(
            "absolute top-2 md:top-3 left-2 md:left-3 rounded-full px-2.5 md:px-3 py-0.5 md:py-1 text-[10px] md:text-xs font-bold border-0 z-10",
            "shadow-lg transition-all duration-300",
            item.price
              ? "bg-gradient-to-r from-yellow-400 to-orange-500 text-black shadow-yellow-500/50"
              : "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-purple-500/50"
          )}
        >
          {item.price || item.badge}
        </motion.span>
      </button>

      {/* Card Footer Content */}
      <div className="relative z-10 p-2.5 sm:p-3 md:p-3 space-y-2 sm:space-y-2 md:space-y-2.5">
        {/* Subscribers & Price Info */}
        <div className="flex items-baseline justify-between gap-2 text-[9px] sm:text-[10px] md:text-xs">
          <span className="text-white/60 leading-tight">Premium Content</span>
          <span className={cn(
            "font-bold text-xs sm:text-sm md:text-base bg-clip-text text-transparent leading-tight",
            `bg-gradient-to-r ${item.buttonGradient}`
          )}>
            {item.price || "Free"}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-1.5 sm:gap-2 md:gap-1.5">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleAction("subscribe")}
            className={cn(
              "bg-gradient-to-r from-blue-500 to-cyan-500",
              "hover:opacity-90 text-white font-bold rounded-full",
              "shadow-lg shadow-blue-500/30",
              "transition-all duration-300",
              "h-9 sm:h-10 md:h-auto p-2 sm:p-2.5 md:p-2 min-w-[36px] sm:min-w-[44px] md:min-w-0 active:scale-90"
            )}
            aria-label="Subscribe to creator"
          >
            <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-3.5 md:h-3.5" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleAction("subscribe")}
            className={cn(
              "flex-1 hover:opacity-90 text-white font-bold text-[10px] sm:text-xs md:text-sm rounded-full",
              "shadow-lg transition-all duration-300",
              "h-9 sm:h-10 md:h-auto py-2 sm:py-2.5 md:py-2 active:scale-95",
              `bg-gradient-to-r ${item.buttonGradient}`
            )}
          >
            Subscribe
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * ActionButton - TikTok-style vertical action button
 */
function ActionButton({ 
  icon: Icon, 
  count, 
  label, 
  isActive, 
  activeGradient,
  onClick,
  fill,
  small,
  medium
}) {
  const size = small ? "small" : medium ? "medium" : "large";
  const sizeClasses = {
    small: { gap: "gap-0.5", btn: "w-6 h-6", icon: "w-3 h-3", text: "text-[8px]" },
    medium: { gap: "gap-1", btn: "w-8 h-8 md:w-8 md:h-8", icon: "w-4 h-4", text: "text-[10px]" },
    large: { gap: "gap-1.5", btn: "w-12 h-12", icon: "w-6 h-6", text: "text-xs" }
  };

  return (
    <motion.div
      whileHover={{ scale: 1.15 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.(e);
        }
      }}
      className={cn("group/action flex flex-col items-center cursor-pointer", sizeClasses[size].gap)}
    >
      <div className={cn(
        "relative rounded-full glass-strong flex items-center justify-center",
        "transition-all duration-300",
        sizeClasses[size].btn,
        isActive 
          ? `bg-gradient-to-r ${activeGradient}` 
          : "hover:bg-white/20"
      )}>
        <Icon 
          className={cn(
            "transition-all duration-300",
            sizeClasses[size].icon,
            isActive ? "text-white like-active" : "text-white"
          )}
          fill={fill ? "currentColor" : "none"}
        />
      </div>
      {(count || label) && (
        <span className={cn("font-bold text-white drop-shadow-lg", sizeClasses[size].text)}>
          {count || label}
        </span>
      )}
    </motion.div>
  );
}

/**
 * CreatorInfo - Creator avatar and info with follow button
 */
function CreatorInfo({ creator, onFollow, small, medium }) {
  const size = small ? "small" : medium ? "medium" : "large";
  const sizeClasses = {
    small: { gap: "gap-1.5", avatar: "w-6 h-6", name: "text-[10px]", badge: "w-2.5 h-2.5" },
    medium: { gap: "gap-1.5 md:gap-2", avatar: "w-7 h-7 md:w-8 md:h-8", name: "text-[11px] md:text-xs", badge: "w-2.5 h-2.5 md:w-3 md:h-3" },
    large: { gap: "gap-3", avatar: "w-12 h-12", name: "text-lg", badge: "w-5 h-5" }
  };

  return (
    <div className={cn("flex items-center", sizeClasses[size].gap)}>
      {/* Avatar with glow effect */}
      <div className="relative group/avatar">
        <div className={cn(
          "absolute inset-0 rounded-full bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 animate-pulse-glow blur-sm opacity-70"
        )} />
        <div className={cn(
          "relative rounded-full overflow-hidden border border-white shadow-lg",
          sizeClasses[size].avatar
        )}>
          <Image
            src={creator.avatar}
            alt={creator.name}
            fill
            className="object-cover transition-transform duration-300 group-hover/avatar:scale-110"
            unoptimized
          />
        </div>
      </div>

      {/* Name and username */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <h3 className={cn(
            "font-bold text-white drop-shadow-lg truncate",
            sizeClasses[size].name
          )}>{creator.name}</h3>
          {creator.verified && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="verified-badge-glow flex-shrink-0"
            >
              <CheckCircle2 className={cn("text-blue-400", sizeClasses[size].badge)} fill="currentColor" />
            </motion.div>
          )}
        </div>
        {size === "large" && <p className="text-sm text-white/70">{creator.username}</p>}
      </div>

      {/* Follow button - only shown in large mode */}
      {size === "large" && (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onFollow}
          className={cn(
            "ml-auto bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500",
            "hover:opacity-90 text-white font-bold rounded-full px-6 py-2",
            "shadow-xl hover:shadow-2xl transition-all duration-300"
          )}
        >
          Follow
        </motion.button>
      )}
    </div>
  );
}

export default FeaturedContentCard;

