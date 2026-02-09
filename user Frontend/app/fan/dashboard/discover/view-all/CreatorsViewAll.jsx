"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTrendingContentRaw } from "../hooks/useTrendingContentRaw";
import {
  Search,
  Filter,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  BadgeCheck,
  Users,
  Star,
  Play,
  Eye,
  Clock,
  Sparkles,
  TrendingUp,
  Crown,
  Zap,
  Loader2,
  AlertCircle,
  UserPlus,
  Check,
  ArrowRight,
  X,
  Lock,
  Shield,
  CreditCard,
  Wallet,
  Copy,
  ExternalLink,
  QrCode,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api/services";
import { BASE_API_URL } from "@/lib/api/routes";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { toast } from "react-hot-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HeartAvatar } from "@/components/ui/HeartAvatar";
import { useSolana } from "@/features/wallet/solana/providers/SolanaProvider";
import { SOLANA_NETWORK, getSolanaRpcUrl, getSplTokenMint } from "@/lib/config/solana";
import { useConnect } from "@wallet-standard/react";
import { getWalletFeature } from "@wallet-standard/ui-features";
import { PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL, Connection } from "@solana/web3.js";
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, TOKEN_PROGRAM_ID, createAssociatedTokenAccountInstruction } from "@solana/spl-token";
import { generatePhantomPaymentUrls, checkOnChainTransaction } from "@/lib/utils/phantom-deeplinks";
import QRCode from "react-qr-code";
import QrTransactionModal from "@/components/modals/QrTransactionModal";
import { pollTransactionStatusByReference } from "@/lib/services/TransactionReferenceService";
import { refreshAfterSubscription } from "@/lib/utils/subscriptionRefresh";
import { usePhantomWallet } from '@/hooks/usePhantomWallet';
import { isMobileOrTablet } from '@/lib/utils/deviceDetection';
import bs58 from "bs58";

// ============================================
// SOLANA WALLET BUTTON COMPONENT
// ============================================

// Solana Wallet Button Component
function SolanaWalletButton({ wallet, setWalletAndAccount, onConnect }) {
  const [isConnecting, connect] = useConnect(wallet);
  
  const handleConnect = async () => {
    if (isConnecting) return;
    try {
      const accounts = await connect();
      if (accounts && accounts.length > 0) {
        setWalletAndAccount(wallet, accounts[0]);
        if (onConnect) onConnect();
      }
    } catch (err) {
      console.error(`Failed to connect ${wallet.name}:`, err);
      toast.error(`Failed to connect ${wallet.name}`);
    }
  };

  return (
    <motion.button
      onClick={handleConnect}
      disabled={isConnecting}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="w-full flex items-center justify-between px-5 py-4 rounded-xl border-2 border-white/20 bg-white/5 hover:bg-gradient-to-r hover:from-purple-500/10 hover:to-pink-500/10 hover:border-purple-400/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 group shadow-sm hover:shadow-md hover:shadow-purple-500/20"
    >
      <div className="flex items-center gap-4">
        {wallet.icon && (
          <div className="relative w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-purple-500/20 to-pink-500/20 p-1 border-2 border-white/20 group-hover:border-purple-400/50 transition-all duration-200">
            <img src={wallet.icon} alt={wallet.name} className="w-full h-full rounded-full object-cover" />
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-purple-500/0 to-pink-500/0 group-hover:from-purple-500/20 group-hover:to-pink-500/20 transition-all duration-200" />
          </div>
        )}
        <div className="text-left">
          <span className="text-base font-semibold text-white block">{wallet.name}</span>
          <span className="text-xs text-[#D8B4FE]">Solana Wallet</span>
        </div>
      </div>
      {isConnecting ? (
        <div className="flex items-center gap-2">
          <Loader2 className="h-5 w-5 border-2 border-purple-400/30 border-t-purple-400 rounded-full animate-spin" />
          <span className="text-xs text-purple-300 font-medium">Connecting...</span>
        </div>
      ) : (
        <div className="w-8 h-8 rounded-full bg-white/10 group-hover:bg-purple-500/20 flex items-center justify-center transition-all duration-200">
          <ArrowRight className="h-4 w-4 text-white/70 group-hover:text-purple-300 transition-colors" />
        </div>
      )}
    </motion.button>
  );
}

// ============================================
// HELPER FUNCTIONS - Map API data to component format
// ============================================

/**
 * Map API creator data to component format for cards
 */
const mapCreatorToCard = (item, index, category = "all") => {
  // Use new profile image endpoint with creator's userId
  const creatorId = item.creatorId || item.id;
  const avatarSrc = creatorId ? api.getProfileImageUrl(creatorId) : null;

  // Handle banner/content image - Use contentId and contentPreviewType for secure API route
  // Similar to TrendingCreatorCard, use /api/content-media route
  let bannerSrc = null;
  if (item.contentId) {
    // If contentPreviewType is "thumbnail", it means it's a video
    // For videos: use type=media (not type=thumbnail) and extract thumbnail from response
    // For images: use type=media (same as before)
    // Always use type=media - for videos, thumbnail will be extracted from media API response
    bannerSrc = `/api/content-media?contentId=${item.contentId}&type=media`;
  } else if (item.contentPreviewImage) {
    // Fallback to direct URL if contentId not available
    bannerSrc = item.contentPreviewImage.startsWith('/') 
      ? `${BASE_API_URL}${item.contentPreviewImage}`
      : item.contentPreviewImage;
  }

  // Determine badge based on category and position
  let badge = null;
  let badgeColor = null;
  
  if (category === "top") {
    badge = "Top Earner";
    badgeColor = "from-yellow-500 to-orange-500";
  } else if (category === "new") {
    badge = "New";
    badgeColor = "from-green-500 to-emerald-500";
  } else if (index < 3) {
    badge = "Featured";
    badgeColor = "from-purple-500 to-indigo-500";
  }

  return {
    id: item.creatorId || item.id || index,
    name: item.creatorName || item.fullName || 'Unknown Creator',
    username: item.creatorUsername ? `@${item.creatorUsername}` : '@unknown',
    avatar: avatarSrc, // Only use profile image for avatar
    bannerSrc: bannerSrc, // Use content preview image for banner
    contentId: item.contentId, // Include contentId for secure API route
    contentPreviewType: item.contentPreviewType, // Include preview type
    subscribers: item.subscribers ? `${item.subscribers} subscribers` : '0 subscribers',
    price: item.monthlyPrice ? `$${Number(item.monthlyPrice).toFixed(2)}` : '$0.00',
    badge,
    badgeColor,
    verified: item.verified !== false,
    isSubscribed: item.isSubscribed || false,
    isFollowed: item.isFollowed || false,
    creatorId: item.creatorId || item.id,
  };
};

/**
 * Map API creator data to hero banner format
 */
const mapCreatorToHero = (item, index) => {
  // Use new profile image endpoint with creator's userId (for avatar only)
  const creatorId = item.creatorId || item.id;
  const avatarSrc = creatorId ? api.getProfileImageUrl(creatorId) : null;
  
  // Handle media/content image - Use contentId and contentPreviewType for secure API route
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
  } else if (item.mediaUrl) {
    mediaSrc = item.mediaUrl.startsWith('/') 
      ? `${BASE_API_URL}${item.mediaUrl}` 
      : item.mediaUrl;
  }

  // Check if media is video
  const isVideo = item.mediaType === 'video' || 
                  (mediaSrc && (mediaSrc.includes('.mp4') || mediaSrc.includes('.webm') || mediaSrc.includes('.mov')));

  return {
    id: item.creatorId || item.id || `featured-${index}`,
    name: item.creatorName || item.fullName || 'Unknown Creator',
    username: item.creatorUsername ? `@${item.creatorUsername}` : '@unknown',
    avatar: avatarSrc, // Only use profile image for avatar
    mediaType: isVideo ? "video" : "image",
    mediaUrl: mediaSrc, // Use content preview image for media
    posterUrl: mediaSrc || avatarSrc, // Use media as poster, fallback to avatar
    contentId: item.contentId, // Include contentId for secure API route
    contentPreviewType: item.contentPreviewType, // Include preview type
    description: item.creatorName || item.fullName || 'Creator Content',
    stats: {
      views: item.views ? String(item.views) : `${(Math.floor(Math.random() * 10) + 1) * 1000}`,
      likes: item.likesCount ? `${item.likesCount}` : `${Math.floor(Math.random() * 200) + 50}K`,
      comments: item.commentCount ? `${item.commentCount}` : `${Math.floor(Math.random() * 10) + 1}K`,
      saves: item.savesCount ? `${item.savesCount}` : `${Math.floor(Math.random() * 50) + 10}K`,
    },
    timeAgo: item.createdAtAgo || `${Math.floor(Math.random() * 7) + 1} days ago`,
    verified: item.verified !== false,
    creatorId: item.creatorId || item.id,
  };
};

// ============================================
// COMPONENTS
// ============================================

/**
 * HeroBanner - Featured creator banner with video support and carousel functionality
 * Matches the TikTok-style screenshot design
 * Click on banner navigates to creator profile
 */
function HeroBanner({ creators }) {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRef = React.useRef(null);

  const creator = creators[currentIndex];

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

  // Toggle video play/pause
  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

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
          {creator.mediaType === "video" ? (
            <video
              ref={videoRef}
              src={creator.mediaUrl}
              poster={creator.posterUrl}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover"
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
            />
          ) : (
            <Image
              src={creator.posterUrl || creator.mediaUrl || creator.avatar}
              alt={creator.name}
              fill
              className="object-cover"
              sizes="100vw"
              unoptimized
            />
          )}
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
            src={creator.id ? api.getProfileImageUrl(creator.id) : creator.avatar}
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
        <p className="text-white font-medium mb-2">{creator.description}</p>
        
        {/* Stats Row */}
        <div className="flex items-center gap-2 text-sm text-white/60">
          <Users className="w-4 h-4" />
          <span>{creator.stats.views} views</span>
          <span className="text-white/40">•</span>
          <span>{creator.timeAgo}</span>
        </div>
      </div>

      {/* Right Side Action Buttons - TikTok Style (matching screenshot exactly) */}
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

      {/* Video Play/Pause indicator */}
      {creator.mediaType === "video" && !isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <div className="w-20 h-20 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
            <Play className="w-10 h-10 text-white ml-1" fill="currentColor" />
          </div>
        </div>
      )}
    </motion.div>
  );
}

// Array of different gradient colors for subscribe buttons
const SUBSCRIBE_BUTTON_GRADIENTS = [
  { from: "from-green-500", to: "to-emerald-600", shadow: "shadow-green-500/30", hoverFrom: "hover:from-green-400", hoverTo: "hover:to-emerald-500" },
  { from: "from-purple-500", to: "to-indigo-600", shadow: "shadow-purple-500/30", hoverFrom: "hover:from-purple-400", hoverTo: "hover:to-indigo-500" },
  { from: "from-pink-500", to: "to-rose-600", shadow: "shadow-pink-500/30", hoverFrom: "hover:from-pink-400", hoverTo: "hover:to-rose-500" },
  { from: "from-blue-500", to: "to-cyan-600", shadow: "shadow-blue-500/30", hoverFrom: "hover:from-blue-400", hoverTo: "hover:to-cyan-500" },
  { from: "from-orange-500", to: "to-amber-600", shadow: "shadow-orange-500/30", hoverFrom: "hover:from-orange-400", hoverTo: "hover:to-amber-500" },
  { from: "from-teal-500", to: "to-green-600", shadow: "shadow-teal-500/30", hoverFrom: "hover:from-teal-400", hoverTo: "hover:to-green-500" },
  { from: "from-fuchsia-500", to: "to-purple-600", shadow: "shadow-fuchsia-500/30", hoverFrom: "hover:from-fuchsia-400", hoverTo: "hover:to-purple-500" },
  { from: "from-red-500", to: "to-rose-600", shadow: "shadow-red-500/30", hoverFrom: "hover:from-red-400", hoverTo: "hover:to-rose-500" },
];

// Array of follow button gradient colors
const FOLLOW_BUTTON_GRADIENTS = [
  { from: "from-pink-500", to: "to-purple-600", shadow: "shadow-pink-500/30" },
  { from: "from-blue-500", to: "to-indigo-600", shadow: "shadow-blue-500/30" },
  { from: "from-cyan-500", to: "to-teal-600", shadow: "shadow-cyan-500/30" },
  { from: "from-violet-500", to: "to-purple-600", shadow: "shadow-violet-500/30" },
  { from: "from-rose-500", to: "to-pink-600", shadow: "shadow-rose-500/30" },
  { from: "from-emerald-500", to: "to-green-600", shadow: "shadow-emerald-500/30" },
  { from: "from-amber-500", to: "to-orange-600", shadow: "shadow-amber-500/30" },
  { from: "from-indigo-500", to: "to-blue-600", shadow: "shadow-indigo-500/30" },
];

/**
 * CreatorCard - Individual creator card matching screenshot design exactly
 * Large card size matching the reference screenshot
 */
function CreatorCard({ creator, index, size = "large", hideActions = false, onFollowSuccess }) {
  const router = useRouter();
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isFollowed, setIsFollowed] = useState(creator.isFollowed || false);
  const [isSubscribed, setIsSubscribed] = useState(creator.isSubscribed || false);
  const [isFollowingLoading, setIsFollowingLoading] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [showTierModal, setShowTierModal] = useState(false);
  const [tiers, setTiers] = useState([]);
  const [isLoadingTiers, setIsLoadingTiers] = useState(false);
  
  // Display price state - fetch from tiers like TrendingCreatorCard
  // Display price - use price from creator prop (no automatic API call)
  const displayPrice = creator.price || '$0.00';
  
  // Token-based content media URL - use secure proxy route
  const [bannerSrc, setBannerSrc] = useState(creator.bannerSrc || '');
  
  // For videos (contentPreviewType === "thumbnail"), extract thumbnail from media API response
  const [thumbnailUrlFromMedia, setThumbnailUrlFromMedia] = useState(null);
  
  // Check if this is a video based on contentPreviewType
  const isVideo = creator.contentPreviewType === 'thumbnail';
  
  // Set auth token in cookie and use secure proxy routes for content media
  useEffect(() => {
    const setupSecureMedia = () => {
      // Set auth token in cookie for API route to access
      const authToken = typeof window !== 'undefined' 
        ? sessionStorage.getItem('token') 
        : null;
      
      if (authToken && typeof document !== 'undefined') {
        const isSecure = window.location.protocol === 'https:';
        document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
      }
      
      // Use secure proxy route for content media if contentId is available
      // For videos (contentPreviewType === "thumbnail"), use type=media and extract thumbnail from response
      // For images, use type=media (same as before)
      if (creator.contentId) {
        // Always use type=media (both for images and videos)
        // For videos, thumbnail will be extracted from the media API response
        const contentProxyUrl = `/api/content-media?contentId=${creator.contentId}&type=media`;
        setBannerSrc(contentProxyUrl);
      } else if (creator.bannerSrc) {
        // Use bannerSrc from mapped creator data
        setBannerSrc(creator.bannerSrc);
      } else {
        // Fallback to empty string (will show lock placeholder)
        setBannerSrc('');
      }
    };
    
    setupSecureMedia();
  }, [creator.contentId, creator.contentPreviewType, creator.bannerSrc]);
  
  // Fetch thumbnail from media API response for videos (same pattern as SubscriptionFeed)
  useEffect(() => {
    const fetchThumbnailFromMedia = async () => {
      // Only fetch for videos with contentId
      if (!isVideo || !creator.contentId || !bannerSrc) {
        setThumbnailUrlFromMedia(null);
        return;
      }
      
      try {
        // Fetch the media API response to get thumbnailUrl
        // This uses the same token security system (proxy, get token first, then get content)
        // We're NOT making a separate thumbnail API call - we're extracting thumbnailUrl from the media response
        const response = await fetch(bannerSrc, {
          method: 'GET',
          credentials: 'include', // Include cookies for token-based auth
        });
        
        if (response.ok) {
          const contentType = response.headers.get('content-type') || '';
          
          // Check if response is JSON (legacy Cloudflare Stream)
          if (contentType.includes('application/json')) {
            const data = await response.json();
            // Extract thumbnailUrl from Cloudflare Stream response
            if (data.thumbnailUrl) {
              setThumbnailUrlFromMedia(data.thumbnailUrl);
            } else {
              setThumbnailUrlFromMedia(null);
            }
          }
          // Check if response is HLS manifest (new format)
          else if (contentType.includes('application/vnd.apple.mpegurl') || contentType.includes('application/x-mpegURL')) {
            // Extract thumbnailUrl from response header
            const thumbnailUrl = response.headers.get('x-thumbnail-url');
            if (thumbnailUrl) {
              setThumbnailUrlFromMedia(thumbnailUrl);
            } else {
              setThumbnailUrlFromMedia(null);
            }
          } else {
            // Not JSON or HLS (regular video blob), so no thumbnailUrl available from this response
            setThumbnailUrlFromMedia(null);
          }
        } else {
          setThumbnailUrlFromMedia(null);
        }
      } catch (error) {
        console.error('CreatorsViewAll: Error fetching thumbnail from media API:', error);
        setThumbnailUrlFromMedia(null);
      }
    };
    
    if (isVideo && bannerSrc) {
      fetchThumbnailFromMedia();
    } else {
      // Reset thumbnail for non-videos
      setThumbnailUrlFromMedia(null);
    }
  }, [isVideo, creator.contentId, bannerSrc]);
  
  // Payment modal state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPaymentConfirmation, setShowPaymentConfirmation] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [selectedTier, setSelectedTier] = useState(null);
  
  // Wallet integration
  const { 
    selectedAccount, 
    isConnected: isSolanaConnected, 
    selectedWallet,
    wallets,
    setWalletAndAccount,
    desktopSignAndSendTransaction,
  } = useSolana();
  
  const walletAddress = selectedAccount?.address || null;
  
  let publicKey = null;
  if (walletAddress) {
    try {
      const trimmedAddress = String(walletAddress).trim();
      if (trimmedAddress && trimmedAddress.length >= 32 && trimmedAddress.length <= 44) {
        publicKey = new PublicKey(trimmedAddress);
      }
    } catch (error) {
      console.error('Failed to create PublicKey:', error);
    }
  }
  
  const isSolanaWalletConnected = isSolanaConnected && !!walletAddress && !!publicKey;
  const isWalletConnected = isSolanaWalletConnected;
  
  // ✅ CRITICAL: Use usePhantomWallet for mobile Phantom transactions
  const {
    isConnected: isPhantomMobileConnected,
    publicKey: phantomMobilePublicKey,
    signAndSendTransaction: signAndSendTransactionPhantomMobile,
  } = usePhantomWallet();
  
  // Detect mobile device
  const isMobile = typeof window !== 'undefined' ? isMobileOrTablet() : false;
  
  const [userSelectedPaymentMethod, setUserSelectedPaymentMethod] = useState('wallet'); // Default to wallet
  const [selectedToken, setSelectedToken] = useState('USDT');
  const [showWalletOptions, setShowWalletOptions] = useState(false);
  const [tokenAmount, setTokenAmount] = useState(null); // Amount in selected token (USDT/USDC/SOL)
  const [paymentMethodType, setPaymentMethodType] = useState('wallet');
  const [qrPaymentData, setQrPaymentData] = useState(null);
  const [isLoadingQR, setIsLoadingQR] = useState(false);
  const [backendTokens, setBackendTokens] = useState([]);
  const [isLoadingTokens, setIsLoadingTokens] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [paymentStatusMessage, setPaymentStatusMessage] = useState('');
  const [transactionHash, setTransactionHash] = useState(null);
  const paymentPollIntervalRef = useRef(null);
  const qrExpiryIntervalRef = useRef(null);
  
  // QR Transaction Modal state
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrTransactionParams, setQrTransactionParams] = useState(null);
  const [qrPaymentInfo, setQrPaymentInfo] = useState(null);
  
  // QR Code data for inline display
  const [qrCodeData, setQrCodeData] = useState(null);
  const [qrExpiryTime, setQrExpiryTime] = useState(null);
  const [qrRemainingTime, setQrRemainingTime] = useState(120);
  const [transactionReference, setTransactionReference] = useState(null); // Reference from QR generation for polling
  const [pollingStatus, setPollingStatus] = useState(null); // Polling status for UI
  
  const defaultPaymentMethod = useMemo(() => {
    const hasValidSolana = isSolanaWalletConnected && publicKey;
    
    if (hasValidSolana) {
      return 'solana';
    }
    return null;
  }, [isWalletConnected, isSolanaWalletConnected, walletAddress, publicKey]);
  
  const connection = new Connection(getSolanaRpcUrl(), {
    commitment: 'confirmed',
    confirmTransactionInitialTimeout: 60000,
  });
  
  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      if (qrExpiryIntervalRef.current) {
        clearInterval(qrExpiryIntervalRef.current);
        qrExpiryIntervalRef.current = null;
      }
      if (paymentPollIntervalRef.current) {
        clearInterval(paymentPollIntervalRef.current);
        paymentPollIntervalRef.current = null;
      }
    };
  }, []);

  // Function to fetch active tokens from backend (called when Subscribe Now is clicked)
  const fetchActiveTokens = async () => {
    // Only fetch if tokens haven't been loaded yet
    if (backendTokens.length > 0) {
      return;
    }
    
    setIsLoadingTokens(true);
    try {
      const tokens = await api.getActiveTokens();
      const mappedTokens = tokens.map(token => ({
        symbol: token.symbol,
        name: token.name,
        address: token.address,
        chain: token.chain,
        decimals: token.decimals,
        isActive: token.isActive,
        iconUrl: token.iconUrl,
        mintAddress: {
          devnet: token.chain === 'solana' ? (token.symbol === 'SOL' ? 'So11111111111111111111111111111111111111112' : token.address) : token.address,
          mainnet: token.address,
        },
        isNative: token.symbol === 'SOL' && token.chain === 'solana',
        icon: token.iconUrl ? '🪙' : (token.symbol === 'SOL' ? '🟣' : token.symbol === 'USDC' ? '💵' : token.symbol === 'USDT' ? '💲' : '🪙'),
      }));
      
      setBackendTokens(mappedTokens);
      
      // Set default selected token to USDT, fallback to SOL, then first available
      if (mappedTokens.length > 0 && selectedToken === 'USDT') {
        const usdtToken = mappedTokens.find(t => t.symbol === 'USDT');
        if (!usdtToken) {
          const solToken = mappedTokens.find(t => t.symbol === 'SOL');
          if (solToken) {
            setSelectedToken('SOL');
          } else if (mappedTokens.length > 0) {
            setSelectedToken(mappedTokens[0].symbol);
          }
        }
      } else if (mappedTokens.length > 0 && !selectedToken) {
        const defaultToken = mappedTokens.find(t => t.symbol === 'USDT') || mappedTokens.find(t => t.symbol === 'SOL') || mappedTokens[0];
        setSelectedToken(defaultToken.symbol);
      }
    } catch (error) {
      console.error('Failed to fetch tokens:', error);
      setBackendTokens([]);
    } finally {
      setIsLoadingTokens(false);
    }
  };
  
  // Cleanup payment polling on unmount
  useEffect(() => {
    return () => {
      if (paymentPollIntervalRef.current) {
        clearInterval(paymentPollIntervalRef.current);
        paymentPollIntervalRef.current = null;
      }
    };
  }, []);

  // Function to get priority price and tier name from tiers (basic > premium > vip) - same as TrendingCreatorCard
  const getPriorityPriceAndTier = (tiers) => {
    if (!tiers || tiers.length === 0) {
      return null;
    }
    
    // Priority order: basic > premium > vip
    const priorityOrder = ['basic', 'premium', 'vip'];
    
    // Find tier by priority order
    for (const priorityName of priorityOrder) {
      const tier = tiers.find(t => 
        t.name && t.name.toLowerCase() === priorityName
      );
      
      if (tier) {
        // Format price
        let price = null;
        if (tier.priceUsd) {
          price = `$${parseFloat(tier.priceUsd).toFixed(2)}`;
        } else if (tier.priceCrypto) {
          price = `${parseFloat(tier.priceCrypto).toFixed(4)} ${tier.currency || 'SOL'}`;
        }
        
        if (price) {
          return {
            price,
            tierName: tier.name || priorityName.charAt(0).toUpperCase() + priorityName.slice(1)
          };
        }
      }
    }
    
    // If no priority tier found, use first tier
    const firstTier = tiers[0];
    if (firstTier) {
      let price = null;
      if (firstTier.priceUsd) {
        price = `$${parseFloat(firstTier.priceUsd).toFixed(2)}`;
      } else if (firstTier.priceCrypto) {
        price = `${parseFloat(firstTier.priceCrypto).toFixed(4)} ${firstTier.currency || 'SOL'}`;
      }
      
      if (price) {
        return {
          price,
          tierName: firstTier.name || 'Plan'
        };
      }
    }
    
    return null;
  };
  
  // Note: getCreatorTiers is only called when subscribe button is clicked, not on mount

  // Card width based on size prop
  const cardWidth = size === "large" ? "w-[280px]" : "w-[200px]";

  // Get gradient colors based on index
  const subscribeGradient = SUBSCRIBE_BUTTON_GRADIENTS[index % SUBSCRIBE_BUTTON_GRADIENTS.length];
  const followGradient = FOLLOW_BUTTON_GRADIENTS[index % FOLLOW_BUTTON_GRADIENTS.length];

  // Update state when props change
  useEffect(() => {
    setIsFollowed(creator.isFollowed || false);
  }, [creator.isFollowed, creator.creatorId]);

  useEffect(() => {
    setIsSubscribed(creator.isSubscribed || false);
  }, [creator.isSubscribed, creator.creatorId]);

  // Handle follow button click
  const handleFollowClick = async () => {
    if (!creator.creatorId) {
      toast.error('Creator ID is required to follow');
      return;
    }

    setIsFollowingLoading(true);

    try {
      if (isFollowed) {
        // Unfollow: DELETE /follow/:creatorId
        const result = await api.unfollowCreator(Number(creator.creatorId));
        
        // Check if result indicates an error (returned instead of thrown)
        if (result?.error) {
          toast.error(result.message || 'Failed to unfollow creator');
          return;
        }
        
        setIsFollowed(false);
        toast.success(`Unfollowed ${creator.name}`);
        
        // Call onFollowSuccess callback to refresh trending content and following list
        // Pass false to prevent redirect (stay on view-all page for unfollow)
        if (onFollowSuccess) {
          await onFollowSuccess(false);
        }
      } else {
        // Follow: POST /follow/:creatorId
        const result = await api.followCreator(Number(creator.creatorId));
        
        // Check if result indicates an error (returned instead of thrown)
        if (result?.error) {
          if (result.status === 401) {
            toast.error('Please log in again to follow creators');
          } else {
            toast.error(result.message || 'Failed to follow creator');
          }
          return;
        }
        
        setIsFollowed(true);
        toast.success(`Following ${creator.name}`);
        
        // Call onFollowSuccess callback which handles API refresh and navigation
        // Pass true to redirect to subscriptions page
        if (onFollowSuccess) {
          await onFollowSuccess(true);
        } else {
          // Fallback: navigate to subscriptions if callback not provided
          router.push(`/fan/dashboard/subscriptions`);
        }
      }
    } catch (error) {
      // This catch block handles unexpected errors that weren't converted to return values
      const errorMessage = error.response?.data?.message || error.message || 'Failed to follow creator';
      const status = error.response?.status;
      
      // Handle specific error cases
      if (status === 409) {
        // Already following - update state to reflect reality
        setIsFollowed(true);
        toast.success(`Already following ${creator.name}`);
        // Navigate even if already following
        if (onFollowSuccess) {
          await onFollowSuccess(true);
        } else {
          router.push(`/fan/dashboard/subscriptions`);
        }
      } else if (status === 401 || status === 403) {
        // Auth error - don't trigger automatic logout, just show error
        toast.error('Please log in again to follow creators');
        // Don't navigate on auth errors
      } else if (status === 404) {
        // Not following when trying to unfollow - update state and refresh data
        if (isFollowed) {
          setIsFollowed(false);
          // Refresh data to sync with server state
          if (onFollowSuccess) {
            await onFollowSuccess(false);
          }
        }
        toast.error(errorMessage);
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setIsFollowingLoading(false);
    }
  };

  // Handle subscribe button click - Always show modal
  const handleSubscribeClick = async (e) => {
    e?.stopPropagation(); // Prevent card click event from triggering
    
    if (!creator.creatorId) {
      toast.error('Creator ID is required for subscription');
      return;
    }

    // Always show modal, even if already subscribed (to view/change plans)
    setIsLoadingTiers(true);
    setShowTierModal(true); // Show modal immediately for better UX

    try {
      // Fetch available tiers for this creator
      const availableTiers = await api.getCreatorTiers(creator.creatorId);
      
      if (!availableTiers || availableTiers.length === 0) {
        // Keep modal open but show error state inside
        setTiers([]);
        toast.error('No subscription tiers available for this creator');
      } else {
        // Set tiers for modal display
        setTiers(availableTiers);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load subscription options';
      setTiers([]); // Set empty tiers to show error state
      toast.error(errorMessage);
    } finally {
      setIsLoadingTiers(false);
    }
  };

  // Handle subscription with selected tier - Show payment modal first
  const handleSubscribe = async (tierId) => {
    if (!creator.creatorId || !tierId) {
      toast.error('Creator ID and Tier ID are required');
      return;
    }

    // Check if already subscribed
    if (isSubscribed === true) {
      toast.error('You are already subscribed to this creator');
      return;
    }

    // Find the selected tier
    const tier = tiers.find(t => t.id === tierId || String(t.id) === String(tierId));
    if (!tier) {
      toast.error('Tier not found');
      return;
    }

    // Fetch active tokens when Subscribe Now is clicked
    await fetchActiveTokens();

    // Set selected tier and show payment modal
    setSelectedTier(tier);
    setShowTierModal(false); // Close tier selection modal
    setShowPaymentModal(true); // Open payment modal
    setShowPaymentConfirmation(false);
    setPaymentError(null);
    setPaymentSuccess(false);
    setTokenAmount(null); // Reset token amount
    
    // Always set default payment method to wallet when modal opens
    setUserSelectedPaymentMethod('wallet');
  };

  // Fetch payment info when token changes to get amount in selected token
  useEffect(() => {
    const fetchTokenAmount = async () => {
      if (!showPaymentModal || !selectedTier || !creator?.creatorId || !selectedToken) return;
      
      try {
        const paymentInfo = await api.getPaymentInfo({
          creatorId: String(creator.creatorId),
          subscriptionTierId: String(selectedTier.id),
          coin: selectedToken,
        });
        
        // Calculate total amount from payment info
        const creatorAmount = paymentInfo.creator?.amountSol || paymentInfo.creator?.amount || 0;
        const adminAmount = paymentInfo.admin?.amountSol || paymentInfo.admin?.amount || 0;
        const agentAmount = paymentInfo.agent?.amountSol || paymentInfo.agent?.amount || 0;
        const totalAmount = creatorAmount + adminAmount + agentAmount;
        
        setTokenAmount(totalAmount);
      } catch (error) {
        console.error('Failed to fetch token amount:', error);
        // Fallback to tier price if API fails
        setTokenAmount(selectedTier?.priceUsd ? parseFloat(selectedTier.priceUsd) : null);
      }
    };
    
    fetchTokenAmount();
  }, [showPaymentModal, selectedTier, creator?.creatorId, selectedToken]);

  // Wallet connection handlers
  const handleWalletConnection = async () => {
    setShowWalletOptions(true);
  };
  
  
  // Helper function to add debug log (console only)
  const addDebugLog = (message, data = null) => {
    console.log(`🔍 [DEBUG] ${message}`, data || '');
  };

  // Handle payment confirmation - Full wallet-integrated flow
  const handlePaymentConfirm = async () => {
    addDebugLog('Payment confirmation started');
    
    if (!creator.creatorId || !selectedTier) {
      toast.error('Creator ID and Tier ID are required');
      addDebugLog('ERROR: Missing creatorId or selectedTier', { creatorId: creator?.creatorId, tierId: selectedTier?.id });
      return;
    }

    const paymentMethod = userSelectedPaymentMethod;
    addDebugLog('Payment method', { paymentMethod });
    
    if (!paymentMethod) {
      toast.error('Please connect a wallet first');
      setShowWalletOptions(true);
      addDebugLog('ERROR: No payment method selected');
      return;
    }

    // ✅ Check wallet connection for wallet payment method (matches TrendingCreatorCard)
    if (paymentMethod === 'wallet' && (!isSolanaWalletConnected || !publicKey)) {
      toast.error('Please connect your Solana wallet first');
      setShowWalletOptions(true);
      addDebugLog('ERROR: Solana wallet not connected', { isSolanaWalletConnected, hasPublicKey: !!publicKey });
      return;
    }

    setIsProcessingPayment(true);
    setPaymentError(null);
    setPaymentSuccess(false);
    addDebugLog('Processing payment started');

    let paymentResult = null; // Store result for finally block

    try {
      // ✅ Pass coin parameter to getPaymentInfo (required for mobile Phantom flow)
      const coin = selectedToken ? String(selectedToken).toUpperCase() : 'SOL';
      const paymentInfo = await api.getPaymentInfo({
        creatorId: String(creator.creatorId),
        subscriptionTierId: String(selectedTier.id),
        coin: coin, // Pass coin for proper payment info calculation
      });


      // ✅ Handle wallet payment (matches TrendingCreatorCard - always calls handleSolanaPayment for wallet method)
      if (paymentMethod === 'wallet') {
        addDebugLog('Calling handleSolanaPayment for wallet payment');
        paymentResult = await handleSolanaPayment(paymentInfo);
        
        // ✅ Handle mobile Phantom redirect case - don't show success immediately
        // Mobile Phantom redirects immediately, so we need to handle it differently
        if (paymentResult && paymentResult.message && paymentResult.message.includes('redirecting to Phantom')) {
          // Mobile Phantom redirect - don't close modal or show success yet
          // The callback page will handle verification and success
          addDebugLog('✅ Mobile Phantom redirect initiated - waiting for callback');
          // Don't set processing to false - keep button in loading state until callback
          return; // Exit early - don't set processing to false yet
        }
        
        if (paymentResult && paymentResult.message && !paymentResult.message.includes('redirecting')) {
          setIsSubscribed(true);
          setPaymentSuccess(true);
          
          toast.success(`🎉 Successfully subscribed to ${creator.name}!`, {
            duration: 3000,
            icon: '✅',
          });
          
          setTimeout(() => {
            setShowPaymentModal(false);
          }, 2000);
        }
      }
    } catch (error) {
      console.error('Payment error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Payment failed';
      setPaymentError(errorMessage);
      addDebugLog('ERROR: Payment failed', { 
        error: errorMessage, 
        errorType: error.constructor?.name || 'Unknown',
        stack: error.stack 
      });
      toast.error(errorMessage);
    } finally {
      // Don't set processing to false if mobile Phantom redirect happened
      const isRedirecting = paymentResult && paymentResult.message && paymentResult.message.includes('redirecting to Phantom');
      if (!isRedirecting) {
        setIsProcessingPayment(false);
      }
    }
  };
  
  // Handle Solana payment
  const handleSolanaPayment = async (paymentInfo) => {
    if (!publicKey || !(publicKey instanceof PublicKey)) {
      throw new Error('Invalid public key');
    }
    
    const solanaPaymentInfo = {
      creator: {
        walletAddress: paymentInfo.creator?.walletAddressSol || 
                      paymentInfo.creator?.solanaAddress || 
                      paymentInfo.creator?.walletAddress,
        amountSol: paymentInfo.creator?.amountSol || paymentInfo.creator?.amount || 0,
      },
      admin: {
        walletAddress: paymentInfo.admin?.walletAddressSol || 
                      paymentInfo.admin?.solanaAddress || 
                      paymentInfo.admin?.walletAddress,
        amountSol: paymentInfo.admin?.amountSol || paymentInfo.admin?.amount || 0,
      },
      agent: paymentInfo.agent ? {
        walletAddress: paymentInfo.agent?.walletAddressSol || 
                      paymentInfo.agent?.solanaAddress || 
                      paymentInfo.agent?.walletAddress,
        amountSol: paymentInfo.agent?.amountSol || paymentInfo.agent?.amount || 0,
      } : null,
    }

    let coin = selectedToken || paymentInfo.coin || paymentInfo.currency || 'SOL';
    coin = String(coin).toUpperCase();
    if (coin === 'WSOL') coin = 'SOL';
    if (!['SOL', 'USDT', 'USDC'].includes(coin)) coin = 'SOL';
    
    const isSPLToken = coin === 'USDT' || coin === 'USDC';
    const mintAddress = isSPLToken ? getSplTokenMint(coin) : null;
    const mintPubkey = mintAddress ? new PublicKey(mintAddress) : null;
    
    const createValidPublicKey = (address, addressType) => {
      if (!address) throw new Error(`${addressType} wallet address is missing`);
      const trimmed = String(address).trim();
      if (!trimmed || trimmed.length < 32 || trimmed.length > 44) {
        throw new Error(`${addressType} wallet address has invalid format`);
      }
      try {
        return new PublicKey(trimmed);
      } catch (error) {
        throw new Error(`Failed to parse ${addressType} wallet address: ${error.message}`);
      }
    }
    
    const creatorPubkey = createValidPublicKey(solanaPaymentInfo.creator.walletAddress, 'Creator');
    const adminPubkey = createValidPublicKey(solanaPaymentInfo.admin.walletAddress, 'Admin');
    const agentPubkey = solanaPaymentInfo.agent?.walletAddress 
      ? createValidPublicKey(solanaPaymentInfo.agent.walletAddress, 'Agent')
      : null
    
    const balance = await connection.getBalance(publicKey);
    const balanceInSol = balance / LAMPORTS_PER_SOL;
    
    // ✅ CRITICAL: For SPL tokens (USDT/USDC), we only need SOL for transaction fees (~0.000005 SOL)
    // For SOL payments, we need SOL for both payment and fees
    const estimatedFee = 5000; // ~0.000005 SOL for transaction fee
    
    if (isSPLToken) {
    
      // For SPL tokens, only check SOL balance for fees
      const minRequiredSOL = estimatedFee;
      if (balance < minRequiredSOL) {
        const errorMsg = `Insufficient SOL for transaction fees. You have ${balanceInSol.toFixed(6)} SOL but need at least ${(minRequiredSOL / LAMPORTS_PER_SOL).toFixed(6)} SOL for fees`;
        console.error('Balance check failed:', errorMsg);
        throw new Error(errorMsg);
      }
    } else {
      // For SOL payments, check SOL balance for payment amount + fees
      const creatorAmountLamports = Math.floor((solanaPaymentInfo.creator?.amountSol || 0) * LAMPORTS_PER_SOL);
      const adminAmountLamports = Math.floor((solanaPaymentInfo.admin?.amountSol || 0) * LAMPORTS_PER_SOL);
      const agentAmountLamports = solanaPaymentInfo.agent?.walletAddress 
        ? Math.floor((solanaPaymentInfo.agent?.amountSol || 0) * LAMPORTS_PER_SOL)
        : 0;
      const totalTransferAmount = creatorAmountLamports + adminAmountLamports + agentAmountLamports;
      const totalRequired = totalTransferAmount + estimatedFee;
    
      if (balance < totalRequired) {
        const errorMsg = `Insufficient balance. You have ${balanceInSol.toFixed(6)} SOL but need ${(totalRequired / LAMPORTS_PER_SOL).toFixed(6)} SOL (including transaction fee)`;
        console.error('Balance check failed:', errorMsg);
        throw new Error(errorMsg);
      }
    }
    
    const checkAccount = async (pubkey) => {
      const accountInfo = await connection.getAccountInfo(pubkey);
      return !!accountInfo;
    }
    
    const creatorExists = await checkAccount(creatorPubkey);
    const adminExists = await checkAccount(adminPubkey);
    const agentExists = agentPubkey ? await checkAccount(agentPubkey) : true
    
    if (!creatorExists || !adminExists || (!agentExists && solanaPaymentInfo.agent?.walletAddress)) {
      throw new Error('One or more recipient accounts do not exist. Please initialize them first.');
    }
    
    const transaction = new Transaction()
    
    if (isSPLToken && mintPubkey) {
      // SPL Token Transfer Logic
      
      const decimals = 6;
      const senderATA = await getAssociatedTokenAddress(mintPubkey, publicKey, false);
      
      // ✅ Check sender's token balance BEFORE creating transaction (generalized for all Solana wallets)
      try {
        let senderBalance = 0;
        
        try {
          const senderTokenAccount = await getAccount(connection, senderATA);
          senderBalance = Number(senderTokenAccount.amount);
        } catch (accountError) {
          // Token account doesn't exist = balance is 0 (works for all wallets)
          // This is normal for users who haven't received tokens yet
          if (accountError.message?.includes('InvalidAccount') || accountError.message?.includes('could not find account')) {
            senderBalance = 0;
          } else {
            // Re-throw unexpected errors
            throw accountError;
          }
        }
        
        // Convert amounts to token units (with decimals)
        const creatorAmountTokens = Math.floor(solanaPaymentInfo.creator.amountSol * Math.pow(10, decimals));
        const adminAmountTokens = Math.floor(solanaPaymentInfo.admin.amountSol * Math.pow(10, decimals));
        const agentAmountTokens = solanaPaymentInfo.agent?.walletAddress 
          ? Math.floor(solanaPaymentInfo.agent.amountSol * Math.pow(10, decimals))
          : 0;
        
        const totalRequiredTokens = creatorAmountTokens + adminAmountTokens + agentAmountTokens;
        
        if (senderBalance < totalRequiredTokens) {
          throw new Error(`Insufficient ${coin} balance. You have ${(senderBalance / Math.pow(10, decimals)).toFixed(6)} ${coin} but need ${(totalRequiredTokens / Math.pow(10, decimals)).toFixed(6)} ${coin}`);
        }
      } catch (error) {
        if (error.message?.includes('Insufficient')) {
          throw error;
        }
        throw new Error(`Failed to check ${coin} balance: ${error.message}`);
      }
      
      const getOrCreateATA = async (ownerPubkey, mintPubkey, payerPubkey) => {
        const ata = await getAssociatedTokenAddress(mintPubkey, ownerPubkey, false);
        try {
          await getAccount(connection, ata);
          return { ata, needsCreation: false };
        } catch {
          return { 
            ata, 
            needsCreation: true, 
            createInstruction: createAssociatedTokenAccountInstruction(payerPubkey, ata, ownerPubkey, mintPubkey)
          };
        }
      }
      
      const creatorATAInfo = await getOrCreateATA(creatorPubkey, mintPubkey, publicKey);
      const adminATAInfo = await getOrCreateATA(adminPubkey, mintPubkey, publicKey);
      const agentATAInfo = agentPubkey ? await getOrCreateATA(agentPubkey, mintPubkey, publicKey) : null;
      
      if (creatorATAInfo.needsCreation) transaction.add(creatorATAInfo.createInstruction);
      if (adminATAInfo.needsCreation) transaction.add(adminATAInfo.createInstruction);
      if (agentATAInfo?.needsCreation) transaction.add(agentATAInfo.createInstruction);
      
      const creatorAmountTokens = BigInt(Math.floor(solanaPaymentInfo.creator.amountSol * Math.pow(10, decimals)));
      const adminAmountTokens = BigInt(Math.floor(solanaPaymentInfo.admin.amountSol * Math.pow(10, decimals)));
      const agentAmountTokens = solanaPaymentInfo.agent?.walletAddress 
        ? BigInt(Math.floor(solanaPaymentInfo.agent.amountSol * Math.pow(10, decimals)))
        : BigInt(0);
      
      transaction.add(createTransferInstruction(senderATA, creatorATAInfo.ata, publicKey, creatorAmountTokens, [], TOKEN_PROGRAM_ID));
      transaction.add(createTransferInstruction(senderATA, adminATAInfo.ata, publicKey, adminAmountTokens, [], TOKEN_PROGRAM_ID));
      if (agentPubkey && agentATAInfo) {
        transaction.add(createTransferInstruction(senderATA, agentATAInfo.ata, publicKey, agentAmountTokens, [], TOKEN_PROGRAM_ID));
      }
    } else {
      transaction.add(SystemProgram.transfer({
        fromPubkey: publicKey,
        toPubkey: creatorPubkey,
        lamports: creatorAmountLamports,
      }));
      transaction.add(SystemProgram.transfer({
        fromPubkey: publicKey,
        toPubkey: adminPubkey,
        lamports: adminAmountLamports,
      }));
      if (agentPubkey) {
        transaction.add(SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: agentPubkey,
          lamports: agentAmountLamports,
        }));
      }
    }
    
    // Get recent blockhash from Helius RPC and set fee payer
    // ⚠️ IMPORTANT: Blockhash is retrieved via Helius RPC (configured in getSolanaRpcUrl)
    // All Solana connections use mainnet (not devnet) via getSolanaRpcUrl()
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = publicKey;
    
    // Verify instruction count: Should be 2 (creator + admin) or 3 (if agent exists)
    const expectedInstructions = solanaPaymentInfo.agent?.walletAddress ? 3 : 2;
    if (transaction.instructions.length !== expectedInstructions) {
      console.warn(`⚠️ Unexpected instruction count: ${transaction.instructions.length}, expected ${expectedInstructions}`);
    }
    
   
    
    // Step 4: Sign and send transaction (works with any Solana wallet)
    const walletName = selectedWallet?.name || 'wallet';
    
    // ✅ CRITICAL: Detect if this is a mobile Phantom wallet (EXACT PATTERN FROM TrendingCreatorCard)
    const isMobile = typeof window !== 'undefined' && isMobileOrTablet();
    const isPhantomWallet = selectedWallet?.name?.toLowerCase().includes('phantom') || 
                            walletName?.toLowerCase().includes('phantom');
    
    addDebugLog('Mobile detection', { 
      isMobile, 
      walletName, 
      isPhantomWallet,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'N/A'
    });
    
    // ✅ Check if Phantom MOBILE session exists (must have walletType === 'mobile')
    let hasPhantomMobileSession = false;
    if (typeof window !== 'undefined') {
      try {
        const sessionData = sessionStorage.getItem('phantom_session');
        if (sessionData) {
          const parsed = JSON.parse(sessionData);
          // CRITICAL: Only treat as mobile session if walletType is explicitly 'mobile'
          hasPhantomMobileSession = parsed.walletType === 'mobile' && !!(parsed.publicKey || parsed.session || parsed.sharedSecret);
          addDebugLog('Phantom session found', { hasPhantomMobileSession, walletType: parsed.walletType, hasPublicKey: !!parsed.publicKey, hasSession: !!parsed.session });
        } else {
          addDebugLog('No Phantom session in sessionStorage');
        }
      } catch (e) {
        addDebugLog('ERROR parsing Phantom session', { error: e.message });
      }
    }
    
    if (!selectedWallet || !selectedAccount) {
      addDebugLog('ERROR: Wallet not connected', { hasSelectedWallet: !!selectedWallet, hasSelectedAccount: !!selectedAccount });
      throw new Error('Wallet not connected');
    }
    
    // ✅ Strategy 0: For mobile Phantom wallets, use usePhantomWallet hook (handles signTransaction correctly)
    // IMPORTANT: Only trigger mobile flow if:
    // 1. On mobile device AND
    // 2. User selected Phantom wallet OR has active Phantom mobile session OR isPhantomMobileConnected
    // DO NOT use window.phantom check - it's true even on desktop when extension is installed
    const shouldUseMobilePhantom = isMobile && 
                                   (isPhantomWallet || isPhantomMobileConnected || hasPhantomMobileSession) && 
                                   signAndSendTransactionPhantomMobile;
    
    addDebugLog('Mobile Phantom detection result', {
      isMobile,
      isPhantomWallet,
      isPhantomMobileConnected,
      hasPhantomMobileSession,
      hasSignFunction: !!signAndSendTransactionPhantomMobile,
      shouldUseMobilePhantom
    });
    
    let signature;
    
    if (shouldUseMobilePhantom) {
      addDebugLog('✅ Using mobile Phantom flow - redirecting to Phantom app');
      toast.loading(`Please approve the transaction in Phantom...`, { id: 'transaction' });
      toast.loading(`Please approve the transaction in Phantom...`, { id: 'transaction' });
      
     
      
      // ✅ Store subscription payment params in BOTH sessionStorage AND localStorage before redirecting
      // sessionStorage can be cleared on mobile redirects, so localStorage is backup
      // These will be retrieved in the callback page to verify payment
      if (typeof window !== 'undefined' && creator?.creatorId && selectedTier?.id) {
        const paymentParams = {
          creatorId: String(creator.creatorId),
          subscriptionTierId: String(selectedTier.id),
          coin: selectedToken || coin || 'SOL',
          timestamp: Date.now(), // Add timestamp for debugging
        };
        const paymentParamsJson = JSON.stringify(paymentParams);
        
        // Store in both sessionStorage and localStorage
        try {
          sessionStorage.setItem('phantom_subscription_payment_params', paymentParamsJson);
        } catch (e) {
          console.warn('⚠️ [CreatorsViewAll] Failed to store in sessionStorage:', e);
        }
        
        try {
          localStorage.setItem('phantom_subscription_payment_params', paymentParamsJson);
        } catch (e) {
          console.warn('⚠️ [CreatorsViewAll] Failed to store in localStorage:', e);
        }
      } else {
      }
      
      // This will redirect to Phantom - user approves, callback sends tx via RPC, stores signature in sessionStorage
      // After redirect back, the signature will be in sessionStorage as 'phantom_last_signature'
      // Note: This is an async redirect flow - the function redirects immediately
      addDebugLog('Calling signAndSendTransactionPhantomMobile', { 
        transactionExists: !!transaction,
        transactionInstructions: transaction?.instructions?.length || 0
      });
      
      try {
        await signAndSendTransactionPhantomMobile(transaction);
        addDebugLog('✅ Redirect initiated successfully');
      } catch (redirectError) {
        addDebugLog('ERROR during redirect', { error: redirectError.message, stack: redirectError.stack });
        throw redirectError;
      }
      
      // This line won't execute because redirect happens, but included for type safety
      return { signature: null, message: 'Transaction initiated - redirecting to Phantom' };
    } else {
      addDebugLog('⚠️ Mobile Phantom flow NOT used - using desktop flow', {
        reason: !isMobile ? 'Not mobile device' : 
                !signAndSendTransactionPhantomMobile ? 'Function not available' :
                (!isPhantomWallet && !isPhantomMobileConnected && !hasPhantomMobileSession) ? 'Phantom not detected' :
                'Unknown reason'
      });
    }
    
    // ✅ CRITICAL: Skip on mobile Phantom - it doesn't support signAndSendTransaction
    // Mobile Phantom should have been handled above, but add extra safeguard
    const isMobilePhantom = isMobile && (isPhantomWallet || isPhantomMobileConnected || hasPhantomMobileSession);
    
    // ===============================
    // DESKTOP / NON-MOBILE WALLETS
    // (Trust Wallet, Solflare, Backpack, Phantom Desktop)
    // ===============================
    if (!signature && !isMobilePhantom) {
      try {
        signature = await desktopSignAndSendTransaction(transaction, connection);
      } catch (error) {
        console.error("❌ Desktop wallet signing failed:", error);
        throw error;
      }
    }
    
    // If still no signature, throw error
    if (!signature) {
      // ✅ If on mobile and Phantom session exists but we didn't use mobile flow, provide helpful error
      if (isMobile && (hasPhantomSession || isPhantomMobileConnected) && signAndSendTransactionPhantomMobile) {
        console.error('❌ [CreatorsViewAll] Mobile Phantom detected but flow was not used. This should not happen.');
        throw new Error('Mobile Phantom wallet detected. Please refresh the page and try again.');
      }
      throw new Error('Failed to sign or send transaction with the connected wallet.');
    }
    
    await connection.confirmTransaction(signature, 'confirmed');
    toast.success('Transaction confirmed! Processing subscription...', { id: 'transaction' });
    
    const confirmPaymentData = {
      creatorId: Number(creator.creatorId),
      tierId: Number(selectedTier.id),
      autoRenew: true,
      paymentMethod: 'solana',
      transactionHash: signature,
      payments: {
        creator: {
          id: Number(creator.creatorId),
          walletAddress: solanaPaymentInfo.creator.walletAddress,
          amount: solanaPaymentInfo.creator.amountSol,
          coin: coin.toUpperCase(),
        },
        admin: {
          id: null,
          walletAddress: solanaPaymentInfo.admin.walletAddress,
          amount: solanaPaymentInfo.admin.amountSol,
          coin: coin.toUpperCase(),
        },
        ...(solanaPaymentInfo.agent?.walletAddress ? {
          agent: {
            id: null,
            walletAddress: solanaPaymentInfo.agent.walletAddress,
            amount: solanaPaymentInfo.agent.amountSol,
            coin: coin.toUpperCase(),
          }
        } : {})
      }
    }
    
    const result = await api.confirmPayment(confirmPaymentData);
    return result;
  }
  
  // Generate QR Code Payment Data - Displays inline in modal
  const handleGenerateQRPayment = async () => {
    if (!creator.creatorId || !selectedTier) {
      toast.error('Creator ID and Tier ID are required');
      return;
    }

    if (!selectedToken) {
      toast.error('Please select a payment token first');
      return;
    }

    setIsLoadingQR(true);
    setQrCodeData(null);
    setQrPaymentData(null);

    try {
      // Step 1: Get payment info from backend
      // Ensure coin is uppercase and matches backend enum (SOL, USDT, USDC)
      const coin = selectedToken ? String(selectedToken).toUpperCase() : 'SOL';
      
      // Validate required fields before making API call
      if (!creator.creatorId) {
        throw new Error('Creator ID is required');
      }
      if (!selectedTier?.id) {
        throw new Error('Subscription tier ID is required');
      }
      
      const paymentInfoRequest = {
        creatorId: String(creator.creatorId),
        subscriptionTierId: String(selectedTier.id),
        coin: coin,
      };
      
      
      const paymentInfo = await api.getPaymentInfo(paymentInfoRequest);

      // Step 2: Add small delay to avoid rate limiting (backend will call Birdeye API again)
      // This gives Birdeye API a moment to recover between calls
      await new Promise(resolve => setTimeout(resolve, 500));

      // Step 3: Get QR transaction URL from backend
      // Note: Backend will call getPaymentInfo internally again, causing a second Birdeye API call
      // This is a backend architecture issue - ideally backend should cache or reuse payment info
      // IMPORTANT: Do NOT pass account parameter for QR code generation
      // According to Solana Pay spec, the wallet will add the account parameter when scanning
      // Passing account parameter causes backend to check token accounts, which may not exist yet
      const { getSolanaQrTransaction } = await import('@/lib/services/TransactionQrService');
      const qrTransactionResponse = await getSolanaQrTransaction({
        creatorId: String(creator.creatorId),
        subscriptionTierId: String(selectedTier.id),
        coin: coin,
        // Do NOT include account parameter - wallet will add it when scanning QR code
      });

      if (!qrTransactionResponse?.qrUrl) {
        throw new Error('Failed to generate QR code. QR URL is missing from backend response.');
      }

      // Log the QR code URL before generating QR code
      const decodedUrl = decodeURIComponent(qrTransactionResponse.qrUrl.replace('solana:', ''));

      // Step 3: Set expiry time (2 minutes)
      const expiry = new Date();
      expiry.setMinutes(expiry.getMinutes() + 2);
      setQrExpiryTime(expiry);
      setQrRemainingTime(120);

      // Step 4: Store QR data for inline display
      setQrPaymentData({
        ...paymentInfo,
        qrUrl: qrTransactionResponse.qrUrl,
        transaction: qrTransactionResponse.transaction,
        message: qrTransactionResponse.message,
        label: qrTransactionResponse.label,
        icon: qrTransactionResponse.icon,
      });

      setQrCodeData(qrTransactionResponse);
      setQrPaymentInfo(paymentInfo);

      // Store reference for polling
      if (qrTransactionResponse.reference) {
        setTransactionReference(qrTransactionResponse.reference);
      } else {
        console.warn('⚠️ [CreatorsViewAll] No reference in QR response:', qrTransactionResponse);
      }

      // Start expiry countdown
      if (qrExpiryIntervalRef.current) {
        clearInterval(qrExpiryIntervalRef.current);
      }
      qrExpiryIntervalRef.current = setInterval(() => {
        const now = new Date();
        const remaining = Math.max(0, Math.floor((expiry - now) / 1000));
        setQrRemainingTime(remaining);
        
        if (remaining === 0) {
          if (qrExpiryIntervalRef.current) {
            clearInterval(qrExpiryIntervalRef.current);
            qrExpiryIntervalRef.current = null;
          }
          toast.error('QR code expired. Please generate a new one.');
          setQrCodeData(null);
          setQrPaymentData(null);
        }
      }, 1000);

      // Note: Polling will start automatically via useEffect when reference and qrCodeData are available

      toast.success('QR code generated successfully!');
      setIsLoadingQR(false);
    } catch (error) {
      console.error('Failed to generate QR payment:', error);
      
      // Provide user-friendly error messages
      let errorMessage = error.response?.data?.message || error.message || 'Failed to generate QR code';
      
      // Handle rate limit errors with helpful message
      if (errorMessage.includes('429') || errorMessage.includes('Rate limit') || errorMessage.includes('rate-limited')) {
        errorMessage = 'Price service is temporarily rate-limited. Please wait 30 seconds and try again.';
        toast.error(errorMessage, {
          duration: 5000,
          icon: '⏱️',
        });
      } else if (errorMessage.includes('503') || errorMessage.includes('Service unavailable')) {
        errorMessage = 'Service temporarily unavailable. Please wait a moment and try again.';
        toast.error(errorMessage, {
          duration: 5000,
          icon: '⚠️',
        });
      } else {
        toast.error(errorMessage);
      }
      
      setIsLoadingQR(false);
    }
  };

  // Poll for QR transaction confirmation
  const startQrTransactionPolling = useCallback((paymentInfo, coin) => {
    if (paymentPollIntervalRef.current) {
      clearInterval(paymentPollIntervalRef.current);
      paymentPollIntervalRef.current = null;
    }

    let pollCount = 0;
    const maxPolls = 60; // 2 minutes (60 * 2 seconds)
    const pollIntervalMs = 2000; // Poll every 2 seconds

    const intervalId = setInterval(async () => {
      pollCount++;

      try {
        // Check URL params for transaction signature
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search);
          const signature = urlParams.get('signature') || urlParams.get('transactionHash');
          
          if (signature && signature !== transactionHash) {
            clearInterval(intervalId);
            paymentPollIntervalRef.current = null;
            
            // Verify and confirm payment
            await verifyAndConfirmQrPayment(signature, paymentInfo, coin);
            return;
          }
        }

        if (pollCount === 1) {
          setPaymentStatus('pending');
          setPaymentStatusMessage('Waiting for transaction... Scan QR code with Phantom wallet.');
        } else if (pollCount > 10) {
          setPaymentStatusMessage(`Waiting for payment... (${Math.floor(pollCount * pollIntervalMs / 1000)}s)`);
        }

        if (pollCount >= maxPolls) {
          clearInterval(intervalId);
          paymentPollIntervalRef.current = null;
          setPaymentStatus('pending');
          setPaymentStatusMessage('Payment status check timed out. Please verify manually.');
          toast('Payment status check timed out. Please check your transaction manually.', {
            icon: '⏱️',
            duration: 5000,
          });
        }
      } catch (error) {
        if (pollCount % 6 === 0) {
          console.log('QR payment status check error:', error.message);
        }
      }
    }, pollIntervalMs);

    paymentPollIntervalRef.current = intervalId;

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [transactionHash, creator, selectedTier]);

  /**
   * Start polling for transaction by reference when QR is generated
   * Polling starts immediately when QR code is ready
   * Uses backend endpoint: /transactions/solana/status?reference=...
   */
  useEffect(() => {
    if (!transactionReference || !qrCodeData) {
      return;
    }

    // Start polling immediately when QR code is generated
 
    
    const startPolling = async () => {
      try {
        setPollingStatus({ attempt: 0, maxAttempts: 300, status: 'polling' });
        setPaymentStatus('pending');
        setPaymentStatusMessage('Waiting for transaction... Scan QR code with Phantom wallet.');

        const signatureInfo = await pollTransactionStatusByReference(transactionReference, {
          interval: 2000, // Poll every 2 seconds (backend can handle more frequent polling)
          maxAttempts: 300, // 10 minutes total (300 * 2 seconds)
          onProgress: (progress) => {
            setPollingStatus(progress);
          },
        });

        if (signatureInfo && signatureInfo.signature) {
          const txHash = signatureInfo.signature;
          
          
          // Get payment info and coin from state
          const coin = selectedToken ? String(selectedToken).toUpperCase() : 'SOL';
          const paymentInfo = qrPaymentInfo;
          
          if (paymentInfo && creator && selectedTier) {
            // Verify and confirm payment
            await verifyAndConfirmQrPayment(txHash, paymentInfo, coin);
          }
        }
      } catch (error) {
        // Don't show error if polling was cancelled (user closed modal or switched payment method)
        if (error.message?.includes('Polling cancelled') || error.message?.includes('cancelled')) {
          console.log('🛑 [CreatorsViewAll] Polling cancelled by user');
          return;
        }
        
        console.error('❌ [CreatorsViewAll] Backend Polling failed:', error);
        if (error.message?.includes('timeout')) {
          toast.error('Transaction polling timeout. Please check your wallet.');
        } else {
          toast.error('Transaction polling error. Please try again.');
        }
        setPaymentStatus('pending');
        setPaymentStatusMessage('Payment status check failed. Please verify manually.');
      }
    };

    // Start polling immediately
    startPolling();

    // Cleanup function
    return () => {
      // Polling will complete or timeout on its own
    };
  }, [transactionReference, qrCodeData, qrPaymentInfo, creator, selectedTier, selectedToken]);

  // Verify QR transaction and confirm payment
  const verifyAndConfirmQrPayment = async (signature, paymentInfo, coin) => {
    try {
      setPaymentStatus('processing');
      setPaymentStatusMessage('Verifying transaction on blockchain...');
      setTransactionHash(signature);

      // Verify transaction status
      const { verifySolanaTransaction, pollTransactionStatus } = await import('@/lib/services/TransactionQrService');
      
      // Poll until confirmed
      const status = await pollTransactionStatus(signature, {
        maxAttempts: 60,
        interval: 2000,
        onProgress: (currentStatus) => {
          setPaymentStatus('processing');
          setPaymentStatusMessage(`Transaction status: ${currentStatus.status || 'pending'}...`);
        },
      });

      if (!status.confirmed || status.err) {
        throw new Error('Transaction failed or not confirmed');
      }

      setPaymentStatusMessage('Transaction confirmed! Sending to backend...');

      // Confirm payment with backend
      const confirmPaymentData = {
        creatorId: Number(creator.creatorId),
        tierId: Number(selectedTier.id),
        autoRenew: true,
        paymentMethod: 'solana',
        transactionHash: signature,
        payments: {
          creator: {
            id: Number(creator.creatorId),
            walletAddress: paymentInfo.creator.walletAddress,
            amount: paymentInfo.creator.amount,
            coin: coin.toUpperCase(),
          },
          admin: {
            id: null,
            walletAddress: paymentInfo.admin.walletAddress,
            amount: paymentInfo.admin.amount,
            coin: coin.toUpperCase(),
          },
          ...(paymentInfo.agent && paymentInfo.agent.walletAddress ? {
            agent: {
              id: null,
              walletAddress: paymentInfo.agent.walletAddress,
              amount: paymentInfo.agent.amount,
              coin: coin.toUpperCase(),
            }
          } : {}),
        },
      };

      const result = await api.confirmPayment(confirmPaymentData);

      // Set transaction hash FIRST before setting success status
      setTransactionHash(signature);
      
      // Save transaction hash to history
      
      setPaymentStatus('success');
      setPaymentStatusMessage('Payment confirmed successfully!');
      setIsSubscribed(true);
      setPaymentSuccess(true);

      toast.success(`🎉 Successfully subscribed to ${creator.name}!`);

      // Refresh APIs after successful subscription
      refreshAfterSubscription(creator.creatorId);

      setTimeout(() => {
        setShowPaymentModal(false);
        setPaymentSuccess(false);
        setSelectedTier(null);
        setQrPaymentData(null);
        setQrCodeData(null);
      }, 2000);

      return result;
    } catch (error) {
      console.error('Failed to verify QR payment:', error);
      setPaymentStatus('failed');
      setPaymentStatusMessage(error.message || 'Transaction verification failed');
      toast.error(error.message || 'Payment verification failed');
      throw error;
    }
  };
  
  // Poll payment status to track transaction from mobile
  const startPaymentStatusPolling = (paymentId, creatorId, tierId, coin, paymentDetails, connection = null, feePayerAddress = null, trackingInfo = null) => {
    if (paymentPollIntervalRef.current) {
      clearInterval(paymentPollIntervalRef.current);
      paymentPollIntervalRef.current = null;
    }

    let pollCount = 0;
    const maxPolls = 120;
    const pollIntervalMs = 5000;

    const intervalId = setInterval(async () => {
      pollCount++;
      
      try {
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search);
          const txHash = urlParams.get('signature') || urlParams.get('transactionHash');
          if (txHash && txHash !== transactionHash) {
            clearInterval(intervalId);
            paymentPollIntervalRef.current = null;
            verifyTransactionAndConfirmPayment(txHash, creatorId, tierId, coin, paymentDetails);
            return;
          }
        }

        if (trackingInfo && feePayerAddress && pollCount > 2) {
          try {
            const rpcUrl = getSolanaRpcUrl();
            const checkConnection = connection || new Connection(rpcUrl, {
              commitment: 'confirmed',
              confirmTransactionInitialTimeout: 60000,
            });
            
            const onChainTx = await checkOnChainTransaction({
              connection: checkConnection,
              recipientAddress: trackingInfo.recipientAddress,
              expectedAmount: trackingInfo.expectedAmount,
              coin: trackingInfo.coin,
              isSPLToken: trackingInfo.isSPLToken,
              mintAddress: trackingInfo.mintAddress,
              feePayerAddress: feePayerAddress,
              maxAgeSeconds: 600,
            });

            if (onChainTx && onChainTx.signature) {
              clearInterval(intervalId);
              paymentPollIntervalRef.current = null;
              
              verifyTransactionAndConfirmPayment(
                onChainTx.signature, 
                creatorId, 
                tierId, 
                coin, 
                paymentDetails
              );
              return;
            }
          } catch (onChainError) {
            if (pollCount % 6 === 0) {
              console.log('On-chain check error:', onChainError.message);
            }
          }
        }

        if (pollCount === 1) {
          setPaymentStatus('processing');
          setPaymentStatusMessage('Waiting for transaction confirmation...');
        } else if (pollCount > 10) {
          setPaymentStatusMessage(`Checking payment status... (${Math.floor(pollCount * pollIntervalMs / 1000)}s)`);
        }

      } catch (error) {
        if (pollCount % 6 === 0) {
          console.log('Payment status check:', error.message);
        }
      }

      if (pollCount >= maxPolls) {
        clearInterval(intervalId);
        paymentPollIntervalRef.current = null;
        setPaymentStatus('pending');
        setPaymentStatusMessage('Payment status check timed out. Please verify manually.');
        toast('Payment status check timed out. Please check your transaction manually.', {
          icon: '⏱️',
          duration: 5000,
        });
      }
    }, pollIntervalMs);

    paymentPollIntervalRef.current = intervalId;

    return () => {
      clearInterval(intervalId);
      paymentPollIntervalRef.current = null;
    };
  };
  
  // Verify transaction on-chain and send to backend for processing
  const verifyTransactionAndConfirmPayment = async (txHash, creatorId, tierId, coin, paymentDetails) => {
    try {
      setPaymentStatus('processing');
      setPaymentStatusMessage('Verifying transaction on blockchain...');
      setTransactionHash(txHash);

      const connection = new Connection(getSolanaRpcUrl(), 'confirmed');
      const txInfo = await connection.getTransaction(txHash, {
        commitment: 'confirmed',
        maxSupportedTransactionVersion: 0,
      });

      if (!txInfo) {
        throw new Error('Transaction not found on blockchain');
      }

      if (txInfo.meta?.err) {
        throw new Error('Transaction failed on blockchain');
      }

      setPaymentStatusMessage('Transaction confirmed! Sending to backend...');

      const confirmPaymentData = {
        creatorId: Number(creatorId),
        tierId: Number(tierId),
        autoRenew: true,
        paymentMethod: "solana",
        transactionHash: txHash,
        payments: {
          creator: {
            id: paymentDetails.creator?.id || Number(creatorId),
            walletAddress: paymentDetails.creator.walletAddress,
            amount: paymentDetails.creatorAmount,
            coin: coin.toUpperCase(),
          },
          admin: {
            id: paymentDetails.admin?.id || null,
            walletAddress: paymentDetails.admin.walletAddress,
            amount: paymentDetails.adminAmount,
            coin: coin.toUpperCase(),
          },
          ...(paymentDetails.agent && paymentDetails.agent.walletAddress && paymentDetails.agentAmount > 0 ? {
            agent: {
              id: paymentDetails.agent?.id || null,
              walletAddress: paymentDetails.agent.walletAddress,
              amount: paymentDetails.agentAmount,
              coin: coin.toUpperCase(),
            }
          } : {}),
        },
      };

      const result = await api.confirmPayment(confirmPaymentData);

      // Set transaction hash FIRST before setting success status
      setTransactionHash(txHash);
      
      // Save transaction hash to history
      
      setPaymentStatus('success');
      setPaymentStatusMessage(
        result.message || 'Payment confirmed successfully!\n' +
        `Transaction: ${txHash.substring(0, 8)}...${txHash.substring(txHash.length - 8)}\n` +
        `Transaction ID: ${result.transactionId || 'N/A'}`
      );
      
      toast.success(result.message || 'Payment confirmed! Subscription activated.', {
        duration: 5000,
      });

      setIsSubscribed(true);
      setPaymentSuccess(true);
      
      // Refresh APIs after successful subscription
      refreshAfterSubscription(creator.creatorId);
      
      setTimeout(() => {
        setShowPaymentModal(false);
      }, 2000);
    } catch (error) {
      console.error('Failed to verify transaction:', error);
      setPaymentStatus('failed');
      setPaymentStatusMessage(error.message || 'Failed to verify transaction');
      toast.error(error.message || 'Failed to verify transaction');
    }
  };

  // Handle payment modal close
  const handlePaymentModalClose = (open) => {
    if (!open) {
      setShowPaymentModal(false);
      setShowPaymentConfirmation(false);
      setPaymentSuccess(false);
      setPaymentError(null);
      setIsProcessingPayment(false);
      setSelectedTier(null);
      setQrPaymentData(null);
      setQrCodeData(null);
      setQrPaymentInfo(null);
      setQrTransactionParams(null);
      // Reset payment method to wallet for next time modal opens
      setUserSelectedPaymentMethod('wallet');
      
      // Clear intervals
      if (qrExpiryIntervalRef.current) {
        clearInterval(qrExpiryIntervalRef.current);
        qrExpiryIntervalRef.current = null;
      }
      if (paymentPollIntervalRef.current) {
        clearInterval(paymentPollIntervalRef.current);
        paymentPollIntervalRef.current = null;
      }
    }
  };

  // Format billing cycle for display
  const formatBillingCycle = (cycle) => {
    if (!cycle) return '';
    return cycle.charAt(0).toUpperCase() + cycle.slice(1);
  };

  // Format USD price for display in "Total Amount" section
  const formatUsdPrice = (tier) => {
    if (tier?.priceUsd) {
      return `$${parseFloat(tier.priceUsd).toFixed(2)}`;
    }
    return '$0.00';
  };

  // Format price for display - Display amount in selected token (USDT/USDC/SOL) for Pay button
  const formatPrice = (tier) => {
    if (tokenAmount !== null && tokenAmount !== undefined) {
      // Display amount in selected token with appropriate decimals
      const decimals = selectedToken === 'SOL' ? 6 : 2; // SOL uses 6 decimals, USDT/USDC use 2
      return `${parseFloat(tokenAmount).toFixed(decimals)} ${selectedToken}`;
    }
    // Fallback to tier price if token amount not available yet
    if (tier?.priceUsd) {
      return `${parseFloat(tier.priceUsd).toFixed(2)} USD`;
    }
    if (tier?.priceCrypto) {
      return `${parseFloat(tier.priceCrypto).toFixed(4)} ${tier.currency || 'SOL'}`;
    }
    return '0.00';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
      className={cn(
        "relative flex-shrink-0 rounded-2xl overflow-hidden",
        cardWidth,
        "bg-gradient-to-b from-slate-800/90 to-slate-900",
        "border border-white/10 hover:border-purple-500/40",
        "transition-all duration-300 hover:-translate-y-2",
        "hover:shadow-2xl hover:shadow-purple-500/20"
      )}
    >
      {/* Image Section - Larger aspect ratio */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-black/20">
        {(isVideo && thumbnailUrlFromMedia) || (!isVideo && bannerSrc) ? (
          <Image
            src={isVideo && thumbnailUrlFromMedia ? thumbnailUrlFromMedia : bannerSrc}
            alt={creator.name}
            fill
            className="object-cover object-center transition-transform duration-500 hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            unoptimized
          />
        ) : (
          /* Lock Placeholder - Similar to TrendingCreatorCard */
          <div className="absolute inset-0 bg-linear-to-br from-slate-700/95 via-slate-600/85 to-slate-800/95">
            {/* Subtle pattern overlay */}
            <div 
              className="absolute inset-0 opacity-[0.08]" 
              style={{
                backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.2) 1px, transparent 0)',
                backgroundSize: '28px 28px'
              }} 
            />
            
            {/* Lock Icon Container */}
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div className="relative">
                {/* Outer glow ring */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-28 h-28 rounded-full bg-linear-to-br from-purple-400/15 via-pink-400/15 to-purple-400/15 blur-2xl" />
                </div>
                
                {/* Lock icon */}
                <div className="relative flex items-center justify-center">
                  <Lock 
                    className="absolute h-16 w-16 text-black/30 blur-sm" 
                    style={{ transform: 'translate(2px, 2px)' }} 
                  />
                  <Lock 
                    className="relative h-16 w-16 text-white/85 drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]" 
                    strokeWidth={1.5} 
                  />
                </div>
              </div>
            </div>
            
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-linear-to-t from-black/15 via-transparent to-transparent" />
          </div>
        )}
        
        {/* Gradient overlay - darker at bottom */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

        {/* Badge - Top Right (matching screenshot) */}
        {creator.badge && (
          <span className={cn(
            "absolute top-3 right-3 px-3 py-1.5 rounded-full text-xs font-bold",
            "bg-gradient-to-r shadow-lg text-white",
            creator.badgeColor,
            creator.badge === "Live" && "animate-pulse"
          )}>
            {creator.badge === "Live" && <span className="mr-1.5 inline-block w-2 h-2 rounded-full bg-white animate-ping"></span>}
            {creator.badge}
          </span>
        )}

        {/* Creator Info - Bottom of Image */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-bold text-white truncate">{creator.name}</h3>
            {creator.verified && (
              <BadgeCheck className="w-5 h-5 text-[#1D9BF0] flex-shrink-0" fill="#1D9BF0" stroke="white" strokeWidth={2.5} />
            )}
          </div>
          <p className="text-sm text-white/60 truncate mb-2">{creator.username}</p>
          <div className="flex items-center gap-1.5 text-sm text-white/60">
            <Users className="w-4 h-4" />
            <span>{creator.subscribers}</span>
          </div>
        </div>
      </div>

      {/* Bottom Section - Price & Actions */}
      <div className="p-4 space-y-3 bg-slate-900/80">
        {/* Price Row with Subscribe */}
        <div className="flex items-center gap-3">
          {/* Price - Use displayPrice from tiers fetch */}
          <span className="text-2xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
            {false ? (
              <span className="text-white/40 text-base">Loading...</span>
            ) : (
              displayPrice
            )}
          </span>
          
          {/* Follow Button - Replaces the orange icon */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={(event) => {
              event.stopPropagation();
              handleFollowClick();
            }}
            disabled={isFollowingLoading || !creator.creatorId}
            className={cn(
              "w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition-all duration-300",
              isFollowed 
                ? "bg-gradient-to-r from-green-500 to-emerald-500 shadow-green-500/30" 
                : `bg-gradient-to-r ${followGradient.from} ${followGradient.to} ${followGradient.shadow}`,
              (isFollowingLoading || !creator.creatorId) && "opacity-50 cursor-not-allowed"
            )}
          >
            {isFollowingLoading ? (
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            ) : isFollowed ? (
              <Check className="w-4 h-4 text-white" strokeWidth={3} />
            ) : (
              <UserPlus className="w-4 h-4 text-white" />
            )}
          </motion.button>

          {/* Subscribe Button - Different colors */}
          <button 
            onClick={handleSubscribeClick}
            disabled={isLoadingTiers || isProcessingPayment || !creator.creatorId}
            className={cn(
            "flex-1 py-2.5 rounded-full text-sm font-bold",
            `bg-gradient-to-r ${subscribeGradient.from} ${subscribeGradient.to}`,
            `${subscribeGradient.hoverFrom} ${subscribeGradient.hoverTo}`,
            `text-white shadow-lg ${subscribeGradient.shadow}`,
              "transition-all duration-300 hover:scale-[1.02] active:scale-95",
              (isLoadingTiers || isProcessingPayment || !creator.creatorId) && "opacity-50 cursor-not-allowed"
            )}
          >
            {isLoadingTiers || isProcessingPayment ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              isSubscribed ? "Subscribed" : "Subscribe"
            )}
          </button>
        </div>

        {/* Action Icons Row with Labels */}
        {!hideActions && (
        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <button 
              onClick={(e) => {
                e.stopPropagation();
                setIsLiked(!isLiked);
              }}
            className="flex flex-col items-center gap-1 p-2 hover:bg-white/5 rounded-lg transition-all duration-200"
          >
            <Heart 
              className={cn(
                "w-5 h-5 transition-colors", 
                isLiked ? "text-pink-500 fill-pink-500" : "text-white/50 hover:text-white/70"
              )} 
            />
            <span className="text-xs text-white/50">242</span>
          </button>
            <button 
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col items-center gap-1 p-2 hover:bg-white/5 rounded-lg transition-all duration-200"
            >
            <MessageCircle className="w-5 h-5 text-white/50 hover:text-white/70" />
            <span className="text-xs text-white/50">89</span>
          </button>
          <button 
              onClick={(e) => {
                e.stopPropagation();
                setIsSaved(!isSaved);
              }}
            className="flex flex-col items-center gap-1 p-2 hover:bg-white/5 rounded-lg transition-all duration-200"
          >
            <Bookmark 
              className={cn(
                "w-5 h-5 transition-colors", 
                isSaved ? "text-purple-500 fill-purple-500" : "text-white/50 hover:text-white/70"
              )} 
            />
            <span className="text-xs text-white/50">Save</span>
          </button>
            <button 
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col items-center gap-1 p-2 hover:bg-white/5 rounded-lg transition-all duration-200"
            >
            <Share2 className="w-5 h-5 text-white/50 hover:text-white/70" />
            <span className="text-xs text-white/50">Share</span>
          </button>
        </div>
        )}
      </div>

      {/* Slim, Elegant Subscription Tier Modal */}
      <Dialog open={showTierModal} onOpenChange={setShowTierModal}>
        <DialogContent 
          showCloseButton={false}
          className={`bg-white border-gray-200 shadow-[0_20px_60px_rgba(0,0,0,0.15)] rounded-2xl max-h-[90vh] overflow-hidden p-0 text-slate-900 flex flex-col ${
            tiers.length === 1 
              ? 'w-full max-w-md sm:max-w-lg' 
              : 'w-[99vw] max-w-[99vw] sm:min-w-[1200px]'
          }`}
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          {/* Close Button - Top Right */}
          <button
            onClick={() => setShowTierModal(false)}
            className="absolute top-4 right-4 z-50 p-1.5 rounded-full hover:bg-gray-100 transition-all duration-200 group"
            aria-label="Close"
          >
            <X className="h-5 w-5 text-gray-500 group-hover:text-gray-700 transition-colors" />
          </button>

          {/* Compact Header */}
          <div className="px-6 sm:px-8 pt-6 sm:pt-8 pb-4 border-b border-gray-100 flex-shrink-0">
            <DialogTitle className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">
              Unlock Exclusive Content
            </DialogTitle>
            <DialogDescription className="text-gray-600 text-sm sm:text-base leading-relaxed">
              Get instant access to premium features and exclusive content from {creator.name}
            </DialogDescription>
          </div>

          {/* Tiers - Horizontal on Desktop, Stacked on Mobile */}
          <div className="p-6 sm:p-8 flex-1 overflow-y-auto overflow-x-hidden">
            {isLoadingTiers ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 text-purple-500 animate-spin mb-3" />
                <p className="text-gray-500 text-sm">Loading subscription options...</p>
              </div>
            ) : tiers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
                  <X className="h-8 w-8 text-red-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Tiers Available</h3>
                <p className="text-gray-600 text-sm mb-4">This creator hasn&apos;t set up subscription tiers yet.</p>
                <button
                  onClick={() => setShowTierModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            ) : (
              <div className={`flex flex-col sm:flex-row gap-4 sm:gap-6 items-stretch justify-center sm:justify-center flex-nowrap w-full ${
                tiers.length === 1 ? 'max-w-sm mx-auto' : ''
              }`}>
                {tiers.map((tier, index) => {
                  const isPopular = index === Math.floor(tiers.length / 2);
                  
                  return (
                    <motion.div
                      key={tier.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                      className={`flex-1 sm:flex-1 relative flex flex-col min-w-[200px] sm:min-w-[240px] flex-shrink-0 ${isPopular ? 'order-first sm:order-0' : ''}`}
                    >
                      {/* Popular Badge */}
                      {isPopular && (
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10">
                          <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-md">
                            Popular
                          </span>
                        </div>
                      )}

                      {/* Compact Tier Card - Fixed Height */}
                      <div
                        className={cn(
                          "h-[280px] sm:h-[300px] flex flex-col p-5 sm:p-6 rounded-xl border transition-all duration-200",
                          isPopular
                            ? 'border-purple-300 bg-gradient-to-br from-purple-50 to-pink-50 shadow-md hover:shadow-lg scale-105 sm:scale-105'
                            : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                        )}
                      >
                        {/* Tier Name & Price */}
                        <div className="mb-4 flex-shrink-0">
                          <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-1">
                            {tier.name || 'Unnamed Tier'}
                          </h3>
                          <div className="flex items-baseline gap-1 mb-2 flex-wrap">
                            <span className="text-2xl sm:text-3xl font-bold text-slate-900 whitespace-nowrap">
                              {formatUsdPrice(tier)}
                            </span>
                            {tier.billingCycle && (
                              <span className="text-sm text-gray-500 whitespace-nowrap">
                                /{formatBillingCycle(tier.billingCycle).toLowerCase()}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* CTA Button - Pushed to bottom */}
                        <div className="mt-auto pt-4">
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleSubscribe(tier.id);
                            }}
                            disabled={isProcessingPayment}
                            className={cn(
                              "w-full py-2.5 px-4 rounded-lg font-semibold text-sm sm:text-base transition-all duration-200 flex items-center justify-center gap-2",
                              isPopular
                                ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-md hover:shadow-lg hover:scale-[1.02]'
                                : 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm hover:shadow-md',
                              isProcessingPayment && "opacity-50 cursor-not-allowed"
                            )}
                          >
                            Subscribe Now
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Compact Footer */}
          <div className="px-6 sm:px-8 py-4 border-t border-gray-100 bg-gray-50 flex-shrink-0">
            <p className="text-center text-xs sm:text-sm text-gray-500">
              🔒 Secure subscription
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Subscription Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={handlePaymentModalClose}>
        <DialogContent 
          showCloseButton={false}
          className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-md w-full p-0 text-white sm:max-w-md relative overflow-hidden"
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          {/* Animated background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 animate-pulse pointer-events-none z-0" />
            
          <div className="relative z-10">
            {/* Success State */}
            {paymentSuccess ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="relative p-8"
              >
                <div className="text-center space-y-6">
                  {/* Success Icon with Animation */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 flex items-center justify-center mx-auto"
                  >
                    <CheckCircle2 className="h-14 w-14 text-green-400" />
                  </motion.div>
                  
                  {/* Success Message */}
                  <div className="space-y-2">
                    <h3 className="text-2xl font-semibold text-[#E0D4FF]">Subscription Successful!</h3>
                    <p className="text-[#F0E6FF] text-sm">
                      You are now subscribed to {creator.name}
                    </p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <>
                {/* Header - Enhanced Design */}
                <DialogHeader className="relative p-6 border-b border-white/10 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5">
                  {/* Subtle background glow */}
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-pink-500/10 to-purple-500/0 opacity-50" />
                  
                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      {/* Crown Icon with Glow */}
                      <div className="relative shrink-0">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/20">
                          <Crown className="h-6 w-6 text-purple-300" />
                        </div>
                        <div className="absolute inset-0 rounded-full bg-purple-500/30 blur-xl opacity-50" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <DialogTitle className="text-xl font-bold bg-gradient-to-r from-[#E0D4FF] via-white to-[#E0D4FF] bg-clip-text text-transparent">
                          Subscribe to {creator.name}
                        </DialogTitle>
                        <DialogDescription className="text-[#D8B4FE] text-xs mt-1 font-medium">
                          {selectedTier?.name || 'Subscription Plan'}
                        </DialogDescription>
                      </div>
                    </div>
                    <button
                      onClick={() => handlePaymentModalClose(false)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors shrink-0 group"
                    >
                      <X className="h-5 w-5 text-white/70 group-hover:text-white transition-colors" />
                    </button>
                  </div>
                </DialogHeader>

                {/* Main Content */}
                <div className="relative p-6 space-y-6">
                  {/* Creator Preview */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative h-32 w-full rounded-xl overflow-hidden border border-white/10 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 backdrop-blur-sm"
                  >
                    {creator.id ? (
                      <>
                        <Image
                          src={api.getProfileImageUrl(creator.id)}
                          alt={creator.name}
                          fill
                          sizes="100vw"
                          className="object-cover object-center"
                          style={{ objectPosition: 'center', width: '100%', height: '100%' }}
                          unoptimized
                        />
                        <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
                      </>
                    ) : (
                      /* Modern Lock Placeholder - Soft gradient background with elegant lock icon */
                      <div className="absolute inset-0 bg-linear-to-br from-slate-700/95 via-slate-600/85 to-slate-800/95">
                        {/* Subtle pattern overlay for texture */}
                        <div 
                          className="absolute inset-0 opacity-[0.08]" 
                          style={{
                            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.2) 1px, transparent 0)',
                            backgroundSize: '28px 28px'
                          }} 
                        />
                        
                        {/* Lock Icon Container with depth and shadows */}
                        <div className="absolute inset-0 flex items-center justify-center z-10">
                          <div className="relative">
                            {/* Outer glow ring - subtle purple/pink hint */}
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-20 h-20 rounded-full bg-linear-to-br from-purple-400/15 via-pink-400/15 to-purple-400/15 blur-2xl" />
                            </div>
                            
                            {/* Lock icon with shadow and highlight for depth */}
                            <div className="relative flex items-center justify-center">
                              {/* Shadow layer for depth */}
                              <Lock 
                                className="absolute h-12 w-12 text-black/30 blur-sm" 
                                style={{ transform: 'translate(2px, 2px)' }} 
                              />
                              {/* Main lock icon - clear and prominent */}
                              <Lock 
                                className="relative h-12 w-12 text-white/85 drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]" 
                                strokeWidth={1.5} 
                              />
                              {/* Subtle highlight for dimension */}
                              <Lock 
                                className="absolute h-12 w-12 text-white/25" 
                                style={{ 
                                  transform: 'translate(-1px, -1px)', 
                                  filter: 'blur(0.5px)' 
                                }} 
                              />
                            </div>
                          </div>
                        </div>
                        
                        {/* Subtle gradient overlay for additional depth */}
                        <div className="absolute inset-0 bg-linear-to-t from-black/15 via-transparent to-transparent" />
                      </div>
                    )}
                    <div className="absolute bottom-3 left-3 flex items-center gap-2 z-20">
                      {creator.id && (
                        <div className="relative w-8 h-8 rounded-full border-2 border-white overflow-hidden">
                          <Image
                            src={api.getProfileImageUrl(creator.id)}
                            alt={creator.name}
                            fill
                            className="rounded-full object-cover object-center"
                            style={{ objectPosition: 'center' }}
                            unoptimized
                          />
                        </div>
                      )}
                      <p className="text-white font-semibold text-sm drop-shadow-lg">{creator.name}</p>
                    </div>
                  </motion.div>


                  {/* Tier Info */}
                  {selectedTier && (
                    <div className="space-y-3">
                      <h4 className="text-[#E0D4FF] font-semibold text-lg">{selectedTier.name || 'Subscription Tier'}</h4>
                      {selectedTier.benefits && (
                        <p className="text-[#F0E6FF] text-sm leading-relaxed">{selectedTier.benefits}</p>
                      )}
                    </div>
                  )}

                  {/* Price Display Card - Enhanced Design */}
                  {selectedTier && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.1 }}
                      className="relative overflow-hidden rounded-xl bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 border border-purple-500/20 backdrop-blur-xl p-6 shadow-lg shadow-purple-500/10"
                    >
                      {/* Subtle glow effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-pink-500/10 to-purple-500/0 opacity-50" />
                      
                      <div className="relative flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-[#D8B4FE] text-xs font-medium mb-2 uppercase tracking-wider">Total Amount</p>
                          <div className="flex items-baseline gap-2">
                            <p className="text-4xl font-bold bg-gradient-to-r from-white via-purple-100 to-pink-100 bg-clip-text text-transparent">
                            {formatUsdPrice(selectedTier)}
                          </p>
                          </div>
                          {selectedTier.billingCycle && (
                            <p className="text-[#D8B4FE] text-xs mt-2 font-medium">
                              per {formatBillingCycle(selectedTier.billingCycle).toLowerCase()}
                            </p>
                          )}
                        </div>
                        <div className="text-right ml-4">
                          <p className="text-[#D8B4FE] text-xs font-medium mb-2 uppercase tracking-wider">Payment Type</p>
                          <div className="flex items-center justify-end gap-2 bg-white/5 rounded-lg px-3 py-2 border border-white/10">
                            <CreditCard className="h-4 w-4 text-purple-400" />
                            <span className="text-[#E0D4FF] text-xs font-medium">Subscription</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Confirmation Step */}
                  {showPaymentConfirmation && !isProcessingPayment && !paymentError && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="space-y-4"
                    >
                      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="h-5 w-5 text-blue-400 mt-0.5 shrink-0" />
                          <div className="space-y-1">
                            <p className="text-[#E0D4FF] font-medium text-sm">Confirm Subscription</p>
                            <p className="text-[#F0E6FF] text-xs">
                              You are about to subscribe to {creator.name} for {selectedTier && formatPrice(selectedTier)}. 
                              This is a subscription that will auto-renew.
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Progress Indicator */}
                  {isProcessingPayment && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-center gap-2 text-white/60 text-sm">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Processing your payment securely...</span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                        <motion.div
                          className="h-full bg-linear-to-r from-purple-500 to-pink-500"
                          initial={{ width: "0%" }}
                          animate={{ width: "100%" }}
                          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        />
                      </div>
                    </motion.div>
                  )}

                  {/* Error Display */}
                  {paymentError && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/5 backdrop-blur-sm border border-red-500/30 rounded-lg p-4"
                    >
                      <div className="flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 shrink-0" />
                        <div className="space-y-2 flex-1">
                          <p className="text-[#E0D4FF] font-medium text-sm">Payment Failed</p>
                          <div className="text-[#F0E6FF] text-xs whitespace-pre-line">
                            {String(paymentError || '').split('\n').map((line, index) => {
                              // Check if line contains a URL
                              const urlMatch = line.match(/(https?:\/\/[^\s]+)/);
                              if (urlMatch) {
                                const url = urlMatch[1];
                                const parts = line.split(url);
                                return (
                                  <p key={index}>
                                    {parts[0]}
                                    <a 
                                      href={url} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="text-blue-400 hover:text-blue-300 underline ml-1"
                                    >
                                      {url}
                                    </a>
                                    {parts[1]}
                                  </p>
                                );
                              }
                              return <p key={index}>{line}</p>;
                            })}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Security Badge */}
                  <div className="flex items-center justify-center gap-2 text-[#D8B4FE] text-xs">
                    <Shield className="h-4 w-4" />
                    <span>Safe & Secure Payment</span>
                  </div>

                  {/* Payment Method Selection - FIRST */}
                  {selectedTier && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-3"
                    >
                      <label className="text-[#E0D4FF] text-sm font-medium">Payment Method</label>
                      <div className="flex gap-3">
                        <motion.button
                          onClick={() => {
                            setUserSelectedPaymentMethod('wallet');
                            setQrPaymentData(null);
                            setQrCodeData(null);
                          }}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className={`flex-1 flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl border-2 transition-all duration-200 ${
                            userSelectedPaymentMethod === 'wallet'
                              ? 'bg-gradient-to-br from-purple-500/25 to-pink-500/25 border-purple-400/60 text-white shadow-lg shadow-purple-500/20'
                              : 'bg-white/5 border-white/20 text-[#D8B4FE] hover:bg-white/10 hover:border-white/30 hover:shadow-md'
                          }`}
                        >
                          <Wallet className={`h-4 w-4 ${userSelectedPaymentMethod === 'wallet' ? 'text-purple-300' : 'text-[#D8B4FE]'}`} />
                          <span className="font-semibold text-sm">Wallet</span>
                        </motion.button>
                        <motion.button
                          onClick={() => {
                            setUserSelectedPaymentMethod('qr');
                            setQrPaymentData(null);
                            setQrCodeData(null);
                          }}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className={`flex-1 flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl border-2 transition-all duration-200 ${
                            userSelectedPaymentMethod === 'qr'
                              ? 'bg-gradient-to-br from-purple-500/25 to-pink-500/25 border-purple-400/60 text-white shadow-lg shadow-purple-500/20'
                              : 'bg-white/5 border-white/20 text-[#D8B4FE] hover:bg-white/10 hover:border-white/30 hover:shadow-md'
                          }`}
                        >
                          <QrCode className={`h-4 w-4 ${userSelectedPaymentMethod === 'qr' ? 'text-purple-300' : 'text-[#D8B4FE]'}`} />
                          <span className="font-semibold text-sm">QR Code</span>
                        </motion.button>
                      </div>
                    </motion.div>
                  )}

                  {/* Token Selection - Available for both QR Code and Wallet payment methods */}
                  {selectedTier && userSelectedPaymentMethod && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-2"
                    >
                        <div className="flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-[#D8B4FE]" />
                        <label className="text-[#E0D4FF] text-sm font-medium">Select Payment Token</label>
                        </div>
                        <Select value={selectedToken} onValueChange={setSelectedToken} disabled={isLoadingTokens}>
                        <SelectTrigger className="w-full bg-white/5 backdrop-blur-md border-2 border-white/20 text-white hover:bg-white/10 hover:border-white/30 focus:ring-2 focus:ring-purple-500/50 focus:border-purple-400 h-12 transition-all duration-200 [&>svg]:text-[#D8B4FE] shadow-sm hover:shadow-md">
                          <SelectValue>
                            <span className="font-semibold text-white">{selectedToken}</span>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900/95 backdrop-blur-xl border-2 border-white/20 text-white shadow-2xl">
                          {isLoadingTokens ? (
                            <SelectItem value="loading" disabled className="text-white/50">
                              <div className="flex items-center gap-2">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>Loading tokens...</span>
                              </div>
                            </SelectItem>
                          ) : backendTokens.length > 0 ? (
                            backendTokens.map((token) => (
                              <SelectItem 
                                key={token.symbol}
                                value={token.symbol} 
                                className="focus:bg-purple-500/20 focus:text-white cursor-pointer hover:bg-white/10 text-white py-2.5 transition-colors duration-150"
                              >
                                <div className="flex items-center gap-2">
                                  {token.iconUrl ? (
                                    <img src={token.iconUrl} alt={token.symbol} className="w-4 h-4 rounded-full" />
                                  ) : (
                                    <span>{token.icon}</span>
                                  )}
                                  <span className="font-semibold">{token.symbol}</span>
                                </div>
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="no-tokens" disabled className="text-white/50">
                              <div className="flex items-center gap-2">
                                <AlertCircle className="h-4 w-4" />
                                <span>No tokens available</span>
                              </div>
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      <p className="text-[#D8B4FE] text-xs">
                        Choose the token you want to pay with. Make sure you have enough balance.
                      </p>
                    </motion.div>
                  )}

                  {/* QR Code Payment Section */}
                  {userSelectedPaymentMethod === 'qr' && selectedTier && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4"
                    >
                      {/* Generate QR Code Button */}
                      {!qrPaymentData && (
                        <motion.button
                          onClick={handleGenerateQRPayment}
                          disabled={isLoadingQR || !selectedToken}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="w-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 hover:from-purple-600 hover:via-pink-600 hover:to-purple-600 text-white font-bold py-3.5 rounded-xl transition-all duration-200 shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-lg flex items-center justify-center gap-2.5"
                        >
                          {isLoadingQR ? (
                            <>
                              <Loader2 className="h-5 w-5 animate-spin" />
                              Generating QR Code...
                            </>
                          ) : (
                            <>
                              <QrCode className="h-5 w-5" />
                              Generate QR Code for {selectedToken}
                            </>
                          )}
                        </motion.button>
                      )}

                      {isLoadingQR ? (
                        <div className="flex flex-col items-center justify-center py-8 space-y-3">
                          <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
                          <p className="text-[#D8B4FE] text-sm">Generating QR code...</p>
                        </div>
                      ) : qrPaymentData && qrPaymentData.qrUrl ? (
                        <div className="space-y-4">
                          {/* Payment Summary */}
                          <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 backdrop-blur-sm">
                            {/* <p className="text-white font-semibold text-sm mb-3">Payment Summary</p> */}
                            <div className="flex items-center justify-center gap-3 text-sm">
                              <div className="flex items-center gap-2">
                                <span className="text-[#D8B4FE]">Total Amount:</span>
                                <span className="font-bold text-white">
                                  {(() => {
                                    const token = qrPaymentData.coin?.toUpperCase() || selectedToken.toUpperCase();
                                    const decimals = (token === 'USDT' || token === 'USDC') ? 2 : 6;
                                    return ((qrPaymentData.amount || 0)).toFixed(decimals);
                                  })()} {qrPaymentData.coin?.toUpperCase() || selectedToken.toUpperCase()}
                                </span>
                              </div>
                              {qrPaymentData.totalPriceUsd && (
                                <>
                                  <span className="text-[#D8B4FE]">|</span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[#D8B4FE]">USD Value:</span>
                                    <span className="font-bold text-white">
                                      ${qrPaymentData.totalPriceUsd.toFixed(2)}
                                    </span>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          {/* QR Code Display */}
                          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 flex flex-col items-center space-y-4">
                            <p className="text-[#E0D4FF] font-semibold text-sm">Scan with Phantom Wallet</p>
                            <div className="bg-white p-4 rounded-xl shadow-lg">
                              <QRCode
                                value={qrPaymentData.qrUrl}
                                size={200}
                                level="H"
                                bgColor="#FFFFFF"
                                fgColor="#000000"
                                includeMargin={true}
                              />
                            </div>
                            
                            {/* Expiry Timer */}
                            {qrExpiryTime && (
                              <div className="flex items-center gap-2 text-sm">
                                <Clock className="h-4 w-4 text-yellow-400" />
                                <span className="text-[#D8B4FE]">
                                  Expires in: <span className="font-semibold text-yellow-400">
                                    {Math.floor(qrRemainingTime / 60)}:{(qrRemainingTime % 60).toString().padStart(2, '0')}
                                  </span>
                                </span>
                              </div>
                            )}
                            
                            <p className="text-[#D8B4FE] text-xs text-center max-w-xs">
                              Scan this QR code with your Phantom mobile app to complete the payment
                            </p>
                          </div>

                          {/* Payment Status Display */}
                          {paymentStatus && (
                            <div className={`rounded-xl p-4 border ${
                              paymentStatus === 'success' 
                                ? 'bg-green-500/10 border-green-500/30' 
                                : paymentStatus === 'failed'
                                ? 'bg-red-500/10 border-red-500/30'
                                : paymentStatus === 'processing'
                                ? 'bg-blue-500/10 border-blue-500/30'
                                : 'bg-yellow-500/10 border-yellow-500/30'
                            }`}>
                              <div className="flex items-center gap-3">
                                {paymentStatus === 'success' && <CheckCircle2 className="h-5 w-5 text-green-400" />}
                                {paymentStatus === 'failed' && <AlertCircle className="h-5 w-5 text-red-400" />}
                                {paymentStatus === 'processing' && <Loader2 className="h-5 w-5 text-blue-400 animate-spin" />}
                                {paymentStatus === 'pending' && <Loader2 className="h-5 w-5 text-yellow-400 animate-spin" />}
                                <div className="flex-1">
                                  <p className={`text-sm font-semibold ${
                                    paymentStatus === 'success' ? 'text-green-400' :
                                    paymentStatus === 'failed' ? 'text-red-400' :
                                    paymentStatus === 'processing' ? 'text-blue-400' :
                                    'text-yellow-400'
                                  }`}>
                                    {paymentStatus === 'success' ? 'Payment Successful!' :
                                     paymentStatus === 'failed' ? 'Payment Failed' :
                                     paymentStatus === 'processing' ? 'Processing Payment...' :
                                     'Waiting for Payment'}
                                  </p>
                                  <div className="text-xs text-[#D8B4FE] mt-1 whitespace-pre-line">
                                    {paymentStatusMessage}
                                  </div>
                                  {transactionHash && paymentStatus === 'success' && (
                                    <a 
                                      href={`https://solscan.io/tx/${transactionHash}?cluster=${SOLANA_NETWORK === 'mainnet' ? 'mainnet-beta' : SOLANA_NETWORK}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs text-purple-400 hover:text-purple-300 mt-1 flex items-center gap-1"
                                    >
                                      View Transaction <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 backdrop-blur-sm">
                          <p className="text-white text-sm text-center">
                            Click "Generate QR Code" above to create a payment QR code that you can scan with your Phantom wallet.
                          </p>
                        </div>
                      )}
                      
                      {/* Legacy QR Display - Removed */}
                      {false && qrPaymentData ? (
                        <div className="space-y-4">
                          {/* Payment Amount Summary */}
                          <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 backdrop-blur-sm">
                            <p className="text-white font-semibold text-sm mb-3">Payment Summary</p>
                            <div className="space-y-2 text-xs">
                              <div className="flex justify-between items-center">
                                <span className="text-[#D8B4FE]">Total Amount:</span>
                                <span className="font-bold text-white text-sm">
                                  {((qrPaymentData.totalPriceSol || qrPaymentData.amount || 0)).toFixed(6)} {qrPaymentData.coin || 'SOL'}
                                </span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-[#D8B4FE]">Creator ({qrPaymentData.creator?.percentage || 0}%):</span>
                                <span className="text-[#E0D4FF]">
                                  {((qrPaymentData.creator?.amountSol || qrPaymentData.creator?.amount || 0)).toFixed(6)} {qrPaymentData.coin || 'SOL'}
                                </span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-[#D8B4FE]">Admin ({qrPaymentData.admin?.percentage || 0}%):</span>
                                <span className="text-[#E0D4FF]">
                                  {((qrPaymentData.admin?.amountSol || qrPaymentData.admin?.amount || 0)).toFixed(6)} {qrPaymentData.coin || 'SOL'}
                                </span>
                              </div>
                              {qrPaymentData.agent && (
                                <div className="flex justify-between items-center">
                                  <span className="text-[#D8B4FE]">Agent ({qrPaymentData.agent?.percentage || 0}%):</span>
                                  <span className="text-[#E0D4FF]">
                                    {((qrPaymentData.agent?.amountSol || qrPaymentData.agent?.amount || 0)).toFixed(6)} {qrPaymentData.coin || 'SOL'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Payment Status Display */}
                          {paymentStatus && (
                            <div className={`rounded-xl p-4 border ${
                              paymentStatus === 'success' 
                                ? 'bg-green-500/10 border-green-500/30' 
                                : paymentStatus === 'failed'
                                ? 'bg-red-500/10 border-red-500/30'
                                : paymentStatus === 'processing'
                                ? 'bg-blue-500/10 border-blue-500/30'
                                : 'bg-yellow-500/10 border-yellow-500/30'
                            }`}>
                              <div className="flex items-center gap-3">
                                {paymentStatus === 'success' && <CheckCircle2 className="h-5 w-5 text-green-400" />}
                                {paymentStatus === 'failed' && <AlertCircle className="h-5 w-5 text-red-400" />}
                                {paymentStatus === 'processing' && <Loader2 className="h-5 w-5 text-blue-400 animate-spin" />}
                                {paymentStatus === 'pending' && <Loader2 className="h-5 w-5 text-yellow-400 animate-spin" />}
                                <div className="flex-1">
                                  <p className={`text-sm font-semibold ${
                                    paymentStatus === 'success' ? 'text-green-400' :
                                    paymentStatus === 'failed' ? 'text-red-400' :
                                    paymentStatus === 'processing' ? 'text-blue-400' :
                                    'text-yellow-400'
                                  }`}>
                                    {paymentStatus === 'success' ? 'Payment Successful!' :
                                     paymentStatus === 'failed' ? 'Payment Failed' :
                                     paymentStatus === 'processing' ? 'Processing Payment...' :
                                     'Waiting for Payment'}
                                  </p>
                                  <div className="text-xs text-[#D8B4FE] mt-1 whitespace-pre-line">
                                    {paymentStatusMessage}
                                  </div>
                                  {transactionHash && paymentStatus === 'success' && (
                                    <a 
                                      href={`https://solscan.io/tx/${transactionHash}?cluster=${SOLANA_NETWORK === 'mainnet' ? 'mainnet-beta' : SOLANA_NETWORK}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs text-purple-400 hover:text-purple-300 mt-1 flex items-center gap-1"
                                    >
                                      View Transaction <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* QR Code Display */}
                          {qrPaymentData.paymentUrl && (
                            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 flex flex-col items-center space-y-4">
                              <p className="text-[#E0D4FF] font-semibold text-sm">Scan with Phantom Wallet</p>
                              <div className="bg-white p-4 rounded-xl shadow-lg">
                                <QRCode
                                  value={qrPaymentData.paymentUrl}
                                  size={200}
                                  level="H"
                                  bgColor="#FFFFFF"
                                  fgColor="#000000"
                                />
                              </div>
                              <p className="text-[#D8B4FE] text-xs text-center max-w-xs">
                                Scan this QR code with your Phantom mobile app to complete the payment
                              </p>
                            </div>
                          )}
                        </div>
                      ) : null}
                    </motion.div>
                  )}

                  {/* Wallet Connection Status - Show only when wallet method is selected */}
                  {userSelectedPaymentMethod === 'wallet' && selectedTier && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="relative"
                    >
                      {isSolanaWalletConnected && walletAddress ? (
                        // Wallet Connected State - Match TrendingCreatorCard design
                        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-green-500/10 via-emerald-500/10 to-green-500/10 border border-green-500/30 backdrop-blur-sm p-4">
                          {/* Animated glow effect */}
                          <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/20 to-green-500/0 animate-pulse opacity-50" />
                          
                          <div className="relative flex items-center justify-between">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              {/* Success Icon */}
                              <div className="relative shrink-0">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-green-500/30">
                                  <CheckCircle2 className="h-5 w-5 text-white" />
                                </div>
                                <div className="absolute inset-0 rounded-full bg-green-500/50 blur-xl animate-pulse" />
                              </div>
                              
                              {/* Wallet Info */}
                              <div className="flex-1 min-w-0">
                                <p className="text-[#E0D4FF] font-semibold text-sm mb-0.5">Wallet Connected</p>
                                <div className="flex items-center gap-2">
                                  <p className="text-[#D8B4FE] text-xs font-mono truncate">
                                    {walletAddress ? `${walletAddress?.slice(0, 4)}...${walletAddress?.slice(-4)}` : 'Not connected'}
                                  </p>
                                  <button
                                    onClick={() => {
                                      if (walletAddress) {
                                        navigator.clipboard.writeText(walletAddress);
                                        toast.success('Address copied!');
                                      }
                                    }}
                                    className="p-1 hover:bg-white/10 rounded transition-colors shrink-0"
                                    title="Copy address"
                                  >
                                    <Copy className="h-3 w-3 text-[#D8B4FE]" />
                                  </button>
                                </div>
                              </div>
                            </div>
                            
                            {/* Change/Disconnect Button */}
                            <button
                              onClick={handleWalletConnection}
                              className="ml-3 text-[#D8B4FE] hover:text-[#E0D4FF] text-xs font-medium transition-colors shrink-0 flex items-center gap-1"
                            >
                              <LogOut className="h-3 w-3" />
                              <span>Change</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        // Wallet Not Connected State - Match TrendingCreatorCard design
                        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-purple-500/15 via-pink-500/15 to-purple-500/15 border-2 border-purple-500/40 backdrop-blur-xl p-6 shadow-2xl shadow-purple-500/20">
                          {/* Animated gradient background */}
                          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-pink-500/30 to-purple-500/0 animate-pulse opacity-40" />
                          
                          {/* Shimmer effect */}
                          <motion.div
                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                            animate={{
                              x: ["-100%", "100%"],
                            }}
                            transition={{
                              duration: 3,
                              repeat: Infinity,
                              ease: "linear",
                              repeatDelay: 1,
                            }}
                          />
                          
                          <div className="relative text-center space-y-5">
                            {/* Icon with enhanced glow */}
                            <div className="flex justify-center">
                              <motion.div
                                className="relative"
                                animate={{
                                  scale: [1, 1.05, 1],
                                }}
                                transition={{
                                  duration: 2,
                                  repeat: Infinity,
                                  ease: "easeInOut",
                                }}
                              >
                                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400/50 flex items-center justify-center shadow-2xl shadow-purple-500/50">
                                  <Wallet className="h-8 w-8 text-purple-300" />
                                </div>
                                <div className="absolute inset-0 rounded-full bg-purple-500/40 blur-2xl animate-pulse" />
                                <div className="absolute inset-0 rounded-full bg-pink-500/30 blur-xl animate-pulse" style={{ animationDelay: '1s' }} />
                              </motion.div>
                            </div>
                            
                            {/* Message with better typography */}
                            <div className="space-y-2">
                              <p className="text-[#E0D4FF] font-bold text-lg bg-gradient-to-r from-[#E0D4FF] via-white to-[#E0D4FF] bg-clip-text text-transparent">
                                Connect Wallet to Subscribe
                              </p>
                              <p className="text-[#D8B4FE] text-sm font-medium">
                                You must connect a Web3 wallet to continue
                              </p>
                            </div>
                            
                            {/* Connect Button - Enhanced */}
                            <motion.div
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                            >
                              <Button
                                onClick={handleWalletConnection}
                                className="w-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 hover:from-purple-600 hover:via-pink-600 hover:to-purple-600 text-white font-bold py-4 rounded-xl transition-all shadow-2xl shadow-purple-500/40 hover:shadow-purple-500/60 text-base relative overflow-hidden group"
                              >
                                {/* Shine effect */}
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                                
                                <Wallet className="h-5 w-5 mr-2 relative z-10" />
                                <span className="relative z-10">Connect Wallet</span>
                              </Button>
                            </motion.div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Wallet Payment Button - Show when wallet is connected */}
                  {userSelectedPaymentMethod === 'wallet' && selectedTier && isSolanaWalletConnected && walletAddress && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-3"
                    >
                      {!showPaymentConfirmation ? (
                        <Button
                          onClick={() => {
                            if (!isSolanaWalletConnected || !walletAddress) {
                              toast.error('Please connect your Solana wallet first');
                              return;
                            }
                            setShowPaymentConfirmation(true);
                          }}
                          disabled={!isWalletConnected || !isSolanaWalletConnected || !walletAddress}
                          className={`w-full font-semibold py-6 text-base rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 ${
                            isWalletConnected && isSolanaWalletConnected
                              ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/50'
                              : 'bg-white/5 border-2 border-white/10 backdrop-blur-sm text-white/50'
                          }`}
                        >
                          <span>Continue to Payment</span>
                          <ArrowRight className="h-5 w-5 ml-2" />
                        </Button>
                      ) : (
                        <div className="space-y-3">
                          <Button
                            onClick={handlePaymentConfirm}
                            disabled={isProcessingPayment || !isSolanaWalletConnected}
                            className="w-full font-semibold py-6 text-base rounded-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/50"
                          >
                            {isProcessingPayment ? (
                              <>
                                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                                <span>Processing Payment...</span>
                              </>
                            ) : (
                              <>
                                <span>Pay {selectedTier && formatPrice(selectedTier)}</span>
                              </>
                            )}
                          </Button>
                          <Button
                            onClick={() => setShowPaymentConfirmation(false)}
                            variant="outline"
                            disabled={isProcessingPayment}
                            className="w-full border-2 border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 text-[#F0E6FF] font-medium py-3 text-sm rounded-xl transition-all duration-200 disabled:opacity-50 backdrop-blur-sm shadow-sm hover:shadow-md"
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  )}

                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Wallet Options Modal - Redesigned */}
      <Dialog open={showWalletOptions} onOpenChange={setShowWalletOptions}>
        <DialogContent 
          showCloseButton={false}
          className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-sm w-[calc(100%-2rem)] p-0 text-white sm:max-w-sm m-4"
        >
          {/* Animated background */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 animate-pulse pointer-events-none z-0" />
          
          <div className="relative z-10">
            {/* Header */}
            <DialogHeader className="relative p-6 border-b border-purple-500/20 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-2 border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/20">
                    <Wallet className="h-6 w-6 text-purple-300" />
                  </div>
                  <div>
                    <DialogTitle className="text-xl font-bold text-[#E0D4FF]">
                      Connect Wallet
                    </DialogTitle>
                    <DialogDescription className="text-[#D8B4FE] text-sm mt-1">
                      Choose a wallet to connect and continue
                    </DialogDescription>
                  </div>
                </div>
                <button
                  onClick={() => setShowWalletOptions(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors shrink-0 group"
                >
                  <X className="h-5 w-5 text-white/70 group-hover:text-white transition-colors" />
                </button>
              </div>
            </DialogHeader>

            {/* Wallet Options */}
            <div className="p-6 space-y-4">
              {/* Solana Wallets */}
              {wallets && wallets.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-1 h-5 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full" />
                    <p className="text-[#D8B4FE] text-xs font-semibold uppercase tracking-wider">Solana Wallets</p>
                  </div>
                  {wallets.map((wallet, index) => (
                    <motion.div
                      key={wallet.name}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <SolanaWalletButton
                        wallet={wallet}
                        setWalletAndAccount={setWalletAndAccount}
                        onConnect={() => {
                          toast.success(`Connected to ${wallet.name}`);
                          setShowWalletOptions(false);
                          setUserSelectedPaymentMethod('wallet'); // Set to wallet to show connected address immediately
                        }}
                      />
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Info Message */}
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-center gap-2 text-[#D8B4FE] text-xs">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Your wallet will only be used to sign transactions</span>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* QR Transaction Modal */}
      {qrPaymentInfo && qrTransactionParams && selectedTier && (
        <QrTransactionModal
          open={showQrModal}
          onOpenChange={(open) => {
            setShowQrModal(open);
            if (!open) {
              // Reset QR state when modal closes
              setQrTransactionParams(null);
              setQrPaymentInfo(null);
              setQrPaymentData(null);
            }
          }}
          transactionParams={qrTransactionParams}
          paymentInfo={qrPaymentInfo}
          confirmParams={{
            creatorId: Number(creator.creatorId),
            tierId: Number(selectedTier.id),
            autoRenew: true,
            payments: {
              creator: {
                id: Number(creator.creatorId),
                walletAddress: qrPaymentInfo.creator?.walletAddress,
                amount: qrPaymentInfo.creator?.amount || 0,
                coin: qrPaymentInfo.coin?.toUpperCase() || selectedToken.toUpperCase(),
              },
              admin: {
                id: null,
                walletAddress: qrPaymentInfo.admin?.walletAddress,
                amount: qrPaymentInfo.admin?.amount || 0,
                coin: qrPaymentInfo.coin?.toUpperCase() || selectedToken.toUpperCase(),
              },
              ...(qrPaymentInfo.agent && qrPaymentInfo.agent.walletAddress ? {
                agent: {
                  id: null,
                  walletAddress: qrPaymentInfo.agent.walletAddress,
                  amount: qrPaymentInfo.agent.amount || 0,
                  coin: qrPaymentInfo.coin?.toUpperCase() || selectedToken.toUpperCase(),
                }
              } : {}),
            },
          }}
          onSuccess={(result) => {
            toast.success(`🎉 Successfully subscribed to ${creator.name}!`);
            setIsSubscribed(true);
            setPaymentSuccess(true);
            setShowQrModal(false);
            setShowPaymentModal(false);
            
            // Reset states
            setTimeout(() => {
              setPaymentSuccess(false);
              setSelectedTier(null);
            }, 2000);
          }}
          onError={(error) => {
            console.error('❌ QR Transaction Error:', error);
            const errorMessage = error.message || 'Transaction failed';
            setPaymentError(errorMessage);
            toast.error(errorMessage);
          }}
          title={`Subscribe to ${creator.name}`}
        />
      )}
    </motion.div>
  );
}

/**
 * CreatorSection - Horizontal scrollable section matching screenshot design
 */
function CreatorSection({ title, icon: Icon, creators, iconColor, titleColor, hideActions = false, onFollowSuccess }) {
  const router = useRouter();
  const scrollContainerRef = React.useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  
  const handleCardClick = (creator) => {
    if (!creator.creatorId) {
      return;
    }
    router.push(`/profile/${creator.creatorId}`);
  };

  // Check scroll position to update button states
  const checkScrollPosition = useCallback(() => {
    const container = scrollContainerRef.current;
    if (container) {
      const { scrollLeft, scrollWidth, clientWidth } = container;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  }, []);

  // Update scroll position state on scroll
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', checkScrollPosition);
      checkScrollPosition(); // Check initial position
      return () => container.removeEventListener('scroll', checkScrollPosition);
    }
  }, [checkScrollPosition, creators]);

  // Scroll left by card width
  const scrollLeft = () => {
    const container = scrollContainerRef.current;
    if (container) {
      const cardWidth = 320; // Approximate card width + gap
      container.scrollBy({ left: -cardWidth, behavior: 'smooth' });
    }
  };

  // Scroll right by card width
  const scrollRight = () => {
    const container = scrollContainerRef.current;
    if (container) {
      const cardWidth = 320; // Approximate card width + gap
      container.scrollBy({ left: cardWidth, behavior: 'smooth' });
    }
  };

  return (
    <section className="mb-10">
      {/* Section Header - matching screenshot */}
      <div className="flex items-center justify-between mb-5">
        <h2 className={cn(
          "text-2xl font-bold",
          titleColor || "text-white"
        )}>
          {title}
        </h2>
        <div className="flex items-center gap-2">
          <button 
            onClick={scrollLeft}
            disabled={!canScrollLeft}
            className={cn(
              "p-2.5 rounded-full bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 transition-all duration-200 hover:scale-105",
              !canScrollLeft && "opacity-40 cursor-not-allowed hover:scale-100"
            )}
          >
            <ChevronLeft className="w-5 h-5 text-white/60" />
          </button>
          <button 
            onClick={scrollRight}
            disabled={!canScrollRight}
            className={cn(
              "p-2.5 rounded-full bg-slate-800/80 hover:bg-slate-700/80 border border-white/10 transition-all duration-200 hover:scale-105",
              !canScrollRight && "opacity-40 cursor-not-allowed hover:scale-100"
            )}
          >
            <ChevronRight className="w-5 h-5 text-white/60" />
          </button>
        </div>
      </div>

      {/* Horizontal Scroll Container with larger gaps */}
      <div 
        ref={scrollContainerRef}
        className="flex gap-5 overflow-x-auto pb-4 scrollbar-hide"
      >
        {creators.map((creator, index) => (
          <div
            key={creator.id}
            onClick={(e) => {
              // Don't redirect if clicking on buttons or modals
              const target = e.target;
              const isButton = target.closest('button');
              const isModal = target.closest('[role="dialog"]');
              if (!isButton && !isModal) {
                handleCardClick(creator);
              }
            }}
            className="cursor-pointer"
          >
            <CreatorCard creator={creator} index={index} size="large" hideActions={hideActions} onFollowSuccess={onFollowSuccess} />
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * SearchBar - Search and filter component
 */
function SearchBar({ searchQuery, setSearchQuery, onFilter }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      {/* Search Input */}
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
        <input
          type="text"
          placeholder="Search creators by name or username..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={cn(
            "w-full pl-10 pr-4 py-2.5 rounded-xl",
            "bg-white/5 border border-white/10",
            "text-white placeholder:text-white/40",
            "focus:outline-none focus:border-purple-500/50 focus:bg-white/10",
            "transition-all duration-300"
          )}
        />
      </div>

      {/* Filter Button */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-xl",
            "bg-purple-500/20 border border-purple-500/30",
            "text-purple-300 hover:bg-purple-500/30",
            "transition-all duration-300"
          )}>
            <Filter className="w-4 h-4" />
            <span className="text-sm font-medium">Filters</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="bg-slate-900 border-white/10 text-white">
          <DropdownMenuItem className="focus:bg-white/10">Price: Low to High</DropdownMenuItem>
          <DropdownMenuItem className="focus:bg-white/10">Price: High to Low</DropdownMenuItem>
          <DropdownMenuItem className="focus:bg-white/10">Most Subscribers</DropdownMenuItem>
          <DropdownMenuItem className="focus:bg-white/10">Newest First</DropdownMenuItem>
          <DropdownMenuItem className="focus:bg-white/10">Verified Only</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

/**
 * CreatorsViewAll - Main page component with DYNAMIC API data
 */
export function CreatorsViewAll({ onFollowSuccess }) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  
  // Dynamic data states
  const [allCreators, setAllCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Use React Query hook to fetch trending content (uses cached data if available)
  // This hook shares the same API endpoint as useDiscoverData, so React Query will
  // cache the response and avoid duplicate API calls
  const { data: trendingData, isLoading: trendingLoading, error: trendingError } = useTrendingContentRaw();

  // Map creators when data is available
  useEffect(() => {
    if (trendingData && Array.isArray(trendingData)) {
      try {
        // Map all creators from API
        const mappedCreators = trendingData.map((item, index) => mapCreatorToCard(item, index, "all"));
        setAllCreators(mappedCreators);
        
      } catch (err) {
        console.error('Failed to map creators:', err);
        setError(err.message || 'Failed to process creators');
      }
    }
  }, [trendingData]);

  // Set loading and error states from React Query
  useEffect(() => {
    setLoading(trendingLoading);
  }, [trendingLoading]);

  useEffect(() => {
    if (trendingError) {
      console.error('Error loading creators:', trendingError);
      setError(trendingError.message || 'Failed to load creators');
      // Don't redirect on error - let AuthGuard handle authentication
      // If it's a 401, the apiCall function will handle the redirect
    }
  }, [trendingError]);

  // Split creators into categories
  const newCreators = useMemo(() => {
    // Take creators from position 5-10 as "new"
    return allCreators
      .slice(5, 10)
      .map((c, i) => ({ ...c, badge: "New", badgeColor: "from-green-500 to-emerald-500" }));
  }, [allCreators]);

  const remainingCreators = useMemo(() => {
    // All creators after position 10
    return allCreators.slice(10);
  }, [allCreators]);

  // Filter creators based on search
  const filteredNewCreators = useMemo(() => {
    if (!searchQuery) return newCreators;
    const query = searchQuery.toLowerCase();
    return newCreators.filter(
      (c) => c.name.toLowerCase().includes(query) || c.username.toLowerCase().includes(query)
    );
  }, [searchQuery, newCreators]);

  const filteredAllCreators = useMemo(() => {
    if (!searchQuery) return remainingCreators.length > 0 ? remainingCreators : allCreators;
    const query = searchQuery.toLowerCase();
    const creatorsToFilter = remainingCreators.length > 0 ? remainingCreators : allCreators;
    return creatorsToFilter.filter(
      (c) => c.name.toLowerCase().includes(query) || c.username.toLowerCase().includes(query)
    );
  }, [searchQuery, remainingCreators, allCreators]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="w-12 h-12 text-purple-500" />
        </motion.div>
        <p className="text-white/60 mt-4 text-lg">Loading creators...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <div className="w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
          <AlertCircle className="w-10 h-10 text-red-400" />
        </div>
        <p className="text-white/80 text-lg mb-2">Failed to load creators</p>
        <p className="text-white/50 text-sm mb-4">{error}</p>
        <button
          onClick={fetchCreators}
          className="px-6 py-2 rounded-full bg-purple-500 hover:bg-purple-600 text-white font-medium transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Back Button - Positioned with top margin */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={() => router.back()}
        className={cn(
          "flex items-center gap-2 mt-6 mb-4 px-3 py-1.5 rounded-full",
          "bg-white/5 hover:bg-white/10 border border-white/10",
          "text-white/60 hover:text-white transition-all duration-300"
        )}
      >
        <ChevronLeft className="w-4 h-4" />
        <span className="text-sm">Back</span>
      </motion.button>

      {/* Search Bar */}
      <SearchBar 
        searchQuery={searchQuery} 
        setSearchQuery={setSearchQuery} 
      />

      {/* New Creators Section - DYNAMIC */}
      {filteredNewCreators.length > 0 && (
        <CreatorSection
          title="New Creators"
          icon={Sparkles}
          iconColor="text-green-500"
          titleColor="text-white"
          creators={filteredNewCreators}
          onFollowSuccess={onFollowSuccess}
          hideActions={true}
        />
      )}

      {/* All Creators Section - DYNAMIC */}
      {filteredAllCreators.length > 0 && (
        <CreatorSection
          title="All Creators"
          icon={Users}
          iconColor="text-purple-400"
          titleColor="text-white"
          creators={filteredAllCreators}
          onFollowSuccess={onFollowSuccess}
          hideActions={true}
        />
      )}

      {/* Empty State */}
      {allCreators.length === 0 && !loading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-16"
        >
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-4">
            <Users className="w-10 h-10 text-white/30" />
          </div>
          <p className="text-white/60 text-lg">No creators available</p>
          <p className="text-white/40 text-sm mt-1">Check back later for new creators</p>
        </motion.div>
      )}

      {/* Search Empty State */}
      {searchQuery && filteredNewCreators.length === 0 && filteredAllCreators.length === 0 && allCreators.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-16"
        >
          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-4">
            <Search className="w-10 h-10 text-white/30" />
          </div>
          <p className="text-white/60 text-lg">No creators found</p>
          <p className="text-white/40 text-sm mt-1">Try a different search term</p>
        </motion.div>
      )}
    </div>
  );
}

export default CreatorsViewAll;


