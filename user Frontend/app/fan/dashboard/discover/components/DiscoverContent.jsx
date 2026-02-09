"use client";

import { Suspense, useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { ChevronLeft, ChevronRight, BadgeCheck, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/services";
import { BASE_API_URL } from "@/lib/api/routes";
import { HeartAvatar } from "@/components/ui/HeartAvatar";
import { TrendingCreatorsPreview } from "@/features/trending-creators";
import { useTrendingContentRaw } from "../hooks/useTrendingContentRaw";

// Local component imports
import { TrendingCreatorSkeleton } from "./TrendingCreatorSkeleton";

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Map API creator data to hero banner format
 * Uses response structure from /fan/trending-content API
 */
const mapCreatorToHero = (item, index) => {
  // Use creatorId from API response
  const creatorId = item.creatorId;
  // Use secure proxy route for profile images (same as TrendingCreatorCard)
  // This route handles authentication and token fetching internally
  const avatarSrc = creatorId ? `/api/profile-image?userId=${creatorId}` : null;
  
  // Handle media/content image - Use contentId and contentPreviewType from API response
  let mediaSrc = null;
  if (item.contentId) {
    // If contentPreviewType is "thumbnail", it means it's a video
    // For videos: use type=media (not type=thumbnail) and extract thumbnail from response
    // For images: use type=media (same as before)
    // Always use type=media - for videos, thumbnail will be extracted from media API response
    mediaSrc = `/api/content-media?contentId=${item.contentId}&type=media`;
  } else if (item.contentPreviewImage) {
    // Fallback to direct URL if contentId not available
    mediaSrc = item.contentPreviewImage.startsWith('/') 
      ? `${BASE_API_URL}${item.contentPreviewImage}` 
      : item.contentPreviewImage;
  }

  // Check if media is video based on contentPreviewType
  // contentPreviewType === "thumbnail" means it's a video
  const isVideo = item.contentPreviewType === 'thumbnail';

  return {
    id: item.creatorId || `featured-${index}`,
    name: item.creatorName || 'Unknown Creator',
    username: item.creatorUsername ? `@${item.creatorUsername}` : '@unknown',
    avatar: avatarSrc,
    mediaType: isVideo ? "video" : "image",
    mediaUrl: mediaSrc,
    posterUrl: mediaSrc || avatarSrc, // Will be updated with thumbnail for videos
    contentId: item.contentId,
    contentPreviewType: item.contentPreviewType, // "thumbnail" for videos, "media" for images
    // description: item.creatorName || '',
    stats: {
      views: item.subscribers ? `${item.subscribers} subscribers` : '0 subscribers',
      likes: '0',
      comments: '0',
      saves: '0',
    },
    timeAgo: '',
    verified: false,
    creatorId: item.creatorId,
    subscribers: item.subscribers || '0',
    monthlyPrice: item.monthlyPrice || 0,
  };
};

// ============================================
// COMPONENTS
// ============================================

/**
 * HeroBanner - Featured creator banner with video support and carousel functionality
 */
function HeroBanner({ creators }) {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [thumbnailUrls, setThumbnailUrls] = useState({}); // Store thumbnails for videos by contentId

  const creator = creators[currentIndex];
  
  // Fetch thumbnail from media API for videos (same pattern as SubscriptionFeed)
  useEffect(() => {
    const fetchThumbnailForVideo = async (item) => {
      // Only fetch for videos with contentId and mediaUrl
      if (item.contentPreviewType !== 'thumbnail' || !item.contentId || !item.mediaUrl) {
        return;
      }
      
      try {
        // Fetch the media API response to get thumbnailUrl
        // This uses the same token security system (proxy, get token first, then get content)
        const response = await fetch(item.mediaUrl, {
          method: 'GET',
          credentials: 'include', // Include cookies for token-based auth
        });
        
        if (response.ok) {
          const contentType = response.headers.get('content-type') || '';
          
          // Check if response is JSON (legacy Cloudflare Stream)
          if (contentType.includes('application/json')) {
            const data = await response.json();
            if (data.thumbnailUrl) {
              setThumbnailUrls(prev => ({ ...prev, [item.contentId]: data.thumbnailUrl }));
            }
          }
          // Check if response is HLS manifest (new format)
          else if (contentType.includes('application/vnd.apple.mpegurl') || contentType.includes('application/x-mpegURL')) {
            // Extract thumbnailUrl from response header
            const thumbnailUrl = response.headers.get('x-thumbnail-url');
            if (thumbnailUrl) {
              setThumbnailUrls(prev => ({ ...prev, [item.contentId]: thumbnailUrl }));
            }
          }
        }
      } catch (error) {
        console.error('DiscoverContent: Error fetching thumbnail from media API:', error);
      }
    };
    
    // Fetch thumbnails for all video creators
    creators.forEach(item => {
      if (item.contentPreviewType === 'thumbnail' && item.contentId && item.mediaUrl) {
        fetchThumbnailForVideo(item);
      }
    });
  }, [creators]);
  
  // Get image URL to display
  // For videos (contentPreviewType === "thumbnail"), use the thumbnail extracted from media API response
  // For images, use the mediaUrl directly
  // Always show thumbnail for videos, never play the video
  const displayImageUrl = creator?.contentPreviewType === 'thumbnail' && creator?.contentId 
    ? (thumbnailUrls[creator.contentId] || creator.posterUrl || creator.mediaUrl || creator.avatar) // Use thumbnail if available, otherwise fallback
    : (creator.posterUrl || creator.mediaUrl || creator.avatar);

  // Navigate to creator profile
  const handleCreatorClick = () => {
    if (creator?.creatorId) {
      router.push(`/profile/${creator.creatorId}`);
    }
  };

  // Handle previous content
  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? creators.length - 1 : prev - 1));
  };

  // Handle next content
  const handleNext = () => {
    setCurrentIndex((prev) => (prev === creators.length - 1 ? 0 : prev + 1));
  };


  if (!creator) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative w-full h-[450px] rounded-3xl overflow-hidden mb-8 group cursor-pointer"
      onClick={handleCreatorClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCreatorClick();
        }
      }}
    >
      {/* Video/Image Background */}
      <AnimatePresence mode="wait">
        <motion.div
          key={creator.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0"
        >
          {/* Display thumbnail/image - For videos, only show thumbnail (no video playback) */}
          <Image
            src={displayImageUrl}
            alt={creator.name}
            fill
            className="object-cover"
            sizes="100vw"
            unoptimized
          />
          {/* Gradient overlays for readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-black/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* Left Arrow Button - Navigate Previous */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        onClick={(e) => {
          e.stopPropagation();
          handlePrevious();
        }}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-black/40 backdrop-blur-sm border border-white/20 flex items-center justify-center hover:bg-black/60 transition-all"
      >
        <ChevronLeft className="w-6 h-6 text-white" />
      </motion.button>

      {/* Creator Info - Bottom Left */}
      <div className="absolute bottom-6 left-6 z-10">
        {/* Avatar and Name Row */}
        <div className="flex items-center gap-3 mb-3">
          {/* Heart Frame Profile Picture */}
          <HeartAvatar
            size="md"
            src={creator.avatar || (creator.id ? `/api/profile-image?userId=${creator.id}` : null)}
            initials={creator.name?.charAt(0) || 'C'}
            isLiked={false}
            alt={creator.name}
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white">{creator.name}</h2>
              {creator.verified && (
                <BadgeCheck className="w-5 h-5 text-[#1D9BF0]" fill="#1D9BF0" stroke="white" strokeWidth={2.5} />
              )}
            </div>
            <p className="text-sm text-white/60">{creator.username}</p>
          </div>
        </div>

        {/* Description */}
        {creator.description && (
          <p className="text-white font-medium mb-2">{creator.description}</p>
        )}
        
        {/* Stats Row */}
        <div className="flex items-center gap-2 text-sm text-white/60">
          <Users className="w-4 h-4" />
          <span>{creator.stats.views}</span>
        </div>
      </div>

      {/* Right Side Action Buttons */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center gap-4 z-20">
        {/* Next Arrow Button - Navigate Next */}
        <motion.button 
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-sm border border-white/20 flex items-center justify-center hover:bg-black/60 transition-all">
            <ChevronRight className="w-6 h-6 text-white" />
          </div>
        </motion.button>
      </div>

      {/* Carousel dots - Bottom Center */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
        {creators.map((_, index) => (
          <button
            key={index}
            onClick={(e) => {
              e.stopPropagation();
              setCurrentIndex(index);
            }}
            className={cn(
              "h-2 rounded-full transition-all duration-300",
              index === currentIndex 
                ? "w-8 bg-white" 
                : "w-2 bg-white/50 hover:bg-white/70"
            )}
          />
        ))}
      </div>
    </motion.div>
  );
}

// ============================================
// COMPONENT: DiscoverContent
// ============================================

/**
 * DiscoverContent - Main discover page content component
 * 
 * Displays trending creators and featured content sections with
 * beautiful animations, interactions, and visual effects.
 * 
 * @param {Object} props
 * @param {Array} props.trendingContent - Trending creators data
 * @param {boolean} props.isLoading - Loading state
 * @param {Error} props.error - Error state
 * @param {Function} props.onSubscriptionSuccess - Subscription callback
 * @param {Function} props.onFollowSuccess - Follow callback
 */
export function DiscoverContent({ 
  trendingContent, 
  isLoading, 
  error,
  onSubscriptionSuccess,
  onFollowSuccess 
}) {
  const router = useRouter();

  // Set auth token in cookie for secure API routes (profile images, content media)
  useEffect(() => {
    const authToken = typeof window !== 'undefined' 
      ? sessionStorage.getItem('token') 
      : null;
    
    if (authToken && typeof document !== 'undefined') {
      const isSecure = window.location.protocol === 'https:';
      document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
    }
  }, []);

  // Get raw API data for carousel (uses same cache as useDiscoverData)
  const { data: rawTrendingData } = useTrendingContentRaw();

  // Map featured creators for hero banner (first 5) using raw API data
  const featuredCreators = useMemo(() => {
    if (!rawTrendingData || !Array.isArray(rawTrendingData)) return [];
    return rawTrendingData.slice(0, 5).map((item, index) => mapCreatorToHero(item, index));
  }, [rawTrendingData]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="mt-0 md:mt-8 pt-0 md:pt-0 space-y-0 pb-20 sm:pb-8 md:pb-8"
    >
      {/* ============================================
          SECTION 0: Hero Banner Carousel
          ============================================ */}
      {featuredCreators.length > 0 && (
        <section className="relative px-4 md:px-6">
          <HeroBanner creators={featuredCreators} />
        </section>
      )}

      {/* ============================================
          SECTION 1: All Creators
          ============================================ */}
      <section className="relative">
      <Suspense fallback={<TrendingCreatorSkeleton count={4} />}>
        <TrendingCreatorsPreview
          creators={trendingContent}
          isLoading={isLoading}
          error={error}
          onSubscriptionSuccess={onSubscriptionSuccess}
          onFollowSuccess={onFollowSuccess}
        />
      </Suspense>
      </section>

    </motion.div>
  );
}

export default DiscoverContent;
