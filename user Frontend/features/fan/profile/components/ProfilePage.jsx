"use client"

import { useState, useEffect, Suspense, useMemo, useRef, useCallback } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Grid, Play, ImageIcon, Lock, Crown, Wallet, Bell, LogOut, Heart, Loader2, UserPlus, Check, Eye, X, ArrowRight, CheckCircle2, AlertCircle, Copy, ExternalLink, Shield, CreditCard, QrCode, Clock, DollarSign, Star } from "lucide-react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { FloatingBubbles } from "@/components/effects/FloatingBubbles"
import { api } from "@/lib/api/services"
import { BASE_API_URL } from "@/lib/api/routes"
import { toast } from "react-hot-toast"
import { ProgressiveImage } from "@/components/media/ProgressiveImage"
import { CloudflareVideoPlayer } from "@/components/media/CloudflareVideoPlayer"
import { ImageSkeleton, ProfileSkeleton } from "@/components/ui/skeletons"
import { motion } from "framer-motion"
import { useSolana } from "@/features/wallet/solana/providers/SolanaProvider"
import { refreshAfterSubscription } from "@/lib/utils/subscriptionRefresh"
import { SOLANA_NETWORK, getSolanaRpcUrl, getSplTokenMint, SPL_TOKEN_MINTS } from "@/lib/config/solana"
import { useConnect } from "@wallet-standard/react"
import { getWalletFeature } from "@wallet-standard/ui-features"
import bs58 from "bs58"
import { PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL, Connection } from "@solana/web3.js"
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, TOKEN_PROGRAM_ID, createAssociatedTokenAccountInstruction } from "@solana/spl-token"
import { generatePhantomPaymentUrls, checkOnChainTransaction } from "@/lib/utils/phantom-deeplinks"
import QRCode from "react-qr-code"
import { pollTransactionStatusByReference } from "@/lib/services/TransactionReferenceService"
import { usePhantomWallet } from "@/hooks/usePhantomWallet"
import { isMobileOrTablet } from "@/lib/utils/deviceDetection"
import { PPVPaymentModal } from "@/components/payment/PPVPaymentModal"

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

export default function ProfilePage({ creatorId }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [creator, setCreator] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [contentLoading, setContentLoading] = useState(false)
  const [fan, setFan] = useState({
    name: "User",
    avatar: "",
  })
  const [loggingOut, setLoggingOut] = useState(false)
  const [notifications, setNotifications] = useState(0)
  
  // Subscription state management
  const [isSubscribing, setIsSubscribing] = useState(false)
  const [showTierModal, setShowTierModal] = useState(false)
  const [tiers, setTiers] = useState([])
  const [isLoadingTiers, setIsLoadingTiers] = useState(false)
  const [selectedTier, setSelectedTier] = useState(null)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [showPaymentConfirmation, setShowPaymentConfirmation] = useState(false)
  const [paymentError, setPaymentError] = useState(null)
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  
  // Follow state management
  const [isFollowing, setIsFollowing] = useState(false)
  const [isFollowingLoading, setIsFollowingLoading] = useState(false)
  
  // Video modal state
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false)
  
  // PPV payment state
  const [showPPVPaymentModal, setShowPPVPaymentModal] = useState(false)
  const [selectedPPVContent, setSelectedPPVContent] = useState(null)
  const [showPPVPaymentConfirmation, setShowPPVPaymentConfirmation] = useState(false)
  const [isProcessingPPVPayment, setIsProcessingPPVPayment] = useState(false)
  const [ppvMediaRefreshKey, setPpvMediaRefreshKey] = useState(0)
  
  // Wallet integration
  const { 
    selectedAccount, 
    isConnected: isSolanaConnected, 
    selectedWallet,
    wallets,
    setWalletAndAccount,
    desktopSignAndSendTransaction,
  } = useSolana();
  
  // ✅ CRITICAL: Use usePhantomWallet for mobile Phantom transactions
  const {
    isConnected: isPhantomMobileConnected,
    publicKey: phantomMobilePublicKey,
    signAndSendTransaction: signAndSendTransactionPhantomMobile,
  } = usePhantomWallet();
  
  // Get wallet address from selected account (Solana)
  const walletAddress = selectedAccount?.address || null;
  
  // Safely create PublicKey from wallet address with validation
  let publicKey = null;
  if (walletAddress) {
    try {
      const trimmedAddress = String(walletAddress).trim();
      if (trimmedAddress && trimmedAddress.length >= 32 && trimmedAddress.length <= 44) {
        publicKey = new PublicKey(trimmedAddress);
      } else {
        console.warn('Invalid wallet address format:', trimmedAddress);
      }
    } catch (error) {
      console.error('Failed to create PublicKey from wallet address:', error.message, walletAddress);
    }
  }
  
  const isSolanaWalletConnected = isSolanaConnected && !!walletAddress && !!publicKey;
  const isWalletConnected = isSolanaWalletConnected;
  
  // ✅ Convert Phantom mobile publicKey (string) to PublicKey instance if needed
  let phantomPublicKeyInstance = null;
  if (phantomMobilePublicKey) {
    try {
      // phantomMobilePublicKey might be a string (base58) or already a PublicKey
      if (phantomMobilePublicKey instanceof PublicKey) {
        phantomPublicKeyInstance = phantomMobilePublicKey;
      } else {
        const trimmedPhantomKey = String(phantomMobilePublicKey).trim();
        if (trimmedPhantomKey && trimmedPhantomKey.length >= 32 && trimmedPhantomKey.length <= 44) {
          phantomPublicKeyInstance = new PublicKey(trimmedPhantomKey);
        }
      }
    } catch (error) {
      console.error('Failed to create PublicKey from Phantom mobile publicKey:', error.message, phantomMobilePublicKey);
    }
  }
  
  // Use Phantom publicKey if available, otherwise use SolanaProvider's
  const effectivePublicKey = phantomPublicKeyInstance || publicKey;
  const effectiveWalletAddress = phantomMobilePublicKey || walletAddress;
  
  // Payment method selection
  const [selectedToken, setSelectedToken] = useState('USDT');
  const [showWalletOptions, setShowWalletOptions] = useState(false);
  const [backendTokens, setBackendTokens] = useState([]);
  const [isLoadingTokens, setIsLoadingTokens] = useState(false);
  const [tokenAmount, setTokenAmount] = useState(null); // Amount in selected token (USDT/USDC/SOL)
  const [paymentStatus, setPaymentStatus] = useState('pending'); // 'pending', 'processing', 'success', 'error'
  const [paymentStatusMessage, setPaymentStatusMessage] = useState('');
  const [transactionHash, setTransactionHash] = useState(null);
  const paymentPollIntervalRef = useRef(null);
  const qrExpiryIntervalRef = useRef(null);
  
  
  // QR Code payment state
  const [isLoadingQR, setIsLoadingQR] = useState(false);
  const [qrPaymentData, setQrPaymentData] = useState(null);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [qrExpiryTime, setQrExpiryTime] = useState(null);
  const [qrRemainingTime, setQrRemainingTime] = useState(120);
  const [transactionReference, setTransactionReference] = useState(null); // Reference from QR generation for polling
  const [pollingStatus, setPollingStatus] = useState(null); // Polling status for UI
  const [userSelectedPaymentMethod, setUserSelectedPaymentMethod] = useState('wallet'); // 'wallet' | 'qr' - Default to wallet
  const [paymentMethodType, setPaymentMethodType] = useState('wallet'); // 'wallet' | 'qr'
  const pollingCancellationRef = useRef({ cancelled: false }); // Ref to cancel polling
  // Use refs to access current state values in polling callbacks (avoid stale closures)
  const showPaymentModalRef = useRef(showPaymentModal);
  const userSelectedPaymentMethodRef = useRef(userSelectedPaymentMethod);
  
  // Payment method is always Solana
  const defaultPaymentMethod = useMemo(() => {
    if (isSolanaWalletConnected && publicKey) {
      return 'solana';
    }
    return null;
  }, [isSolanaWalletConnected, publicKey]);
  
  // Create connection for transactions
  const connection = new Connection(getSolanaRpcUrl(), {
    commitment: 'confirmed',
    confirmTransactionInitialTimeout: 60000,
  });

  // Set auth token in cookie for secure profile image access
  useEffect(() => {
    const authToken = typeof window !== 'undefined' 
      ? sessionStorage.getItem('token') 
      : null;
    
    if (authToken && typeof document !== 'undefined') {
      const isSecure = window.location.protocol === 'https:';
      document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
    }
  }, []);

  useEffect(() => {
    const fetchCreatorData = async () => {
      try {
        setLoading(true)
        
        // Fetch creator profile data from API using creatorId
        const creatorData = await api.getCreatorProfile(creatorId)
        
        // Handle profile image URL - use secure proxy route for creator profile images
        const avatarUrl = creatorId 
          ? `/api/profile-image?userId=${creatorId}` // Use secure proxy route
          : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200'
        
        // Handle cover image - use secure proxy route if contentId and contentPreviewType are available
        let coverUrl = 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200' // Default fallback
        let coverContentId = null;
        let coverContentPreviewType = null;
        
        // Priority 1: Use contentId and contentPreviewType from creator profile response
        if (creatorData.contentId) {
          // If contentPreviewType is "thumbnail", it means it's a video
          // For videos: use type=media (not type=thumbnail) and extract thumbnail from response
          // For images: use type=media (same as before)
          // Always use type=media - for videos, thumbnail will be extracted from media API response
          coverUrl = `/api/content-media?contentId=${creatorData.contentId}&type=media`
          coverContentId = creatorData.contentId;
          coverContentPreviewType = creatorData.contentPreviewType;
        } else if (creatorData.contentPreviewImage) {
          // Priority 2: Fallback to contentPreviewImage if contentId is not available
          coverUrl = creatorData.contentPreviewImage
          if (coverUrl.startsWith('/') && !coverUrl.startsWith('data:')) {
            coverUrl = `${BASE_API_URL}${coverUrl}`
          }
        } else {
          // Priority 3: Try to get from trending content as last resort
          try {
            const trendingContent = await api.getTrendingContent()
            // Find this creator's content in trending
            const creatorTrendingContent = trendingContent?.find(item => 
              String(item.creatorId) === String(creatorId) || String(item.id) === String(creatorId)
            )
            // Use the most trending content's preview image as cover
            if (creatorTrendingContent?.contentId) {
              // Always use type=media - for videos, thumbnail will be extracted from media API response
              coverUrl = `/api/content-media?contentId=${creatorTrendingContent.contentId}&type=media`
              coverContentId = creatorTrendingContent.contentId;
              coverContentPreviewType = creatorTrendingContent.contentPreviewType;
            } else if (creatorTrendingContent?.contentPreviewImage) {
              // Fallback to direct URL if no contentId
              coverUrl = creatorTrendingContent.contentPreviewImage
              if (coverUrl.startsWith('/') && !coverUrl.startsWith('data:')) {
                coverUrl = `${BASE_API_URL}${coverUrl}`
              }
            } else if (trendingContent && trendingContent.length > 0) {
              // Use first trending item's image if creator's not found
              const firstTrending = trendingContent[0]
              if (firstTrending.contentId) {
                // Always use type=media - for videos, thumbnail will be extracted from media API response
                coverUrl = `/api/content-media?contentId=${firstTrending.contentId}&type=media`
                coverContentId = firstTrending.contentId;
                coverContentPreviewType = firstTrending.contentPreviewType;
              } else if (firstTrending.contentPreviewImage) {
                coverUrl = firstTrending.contentPreviewImage
                if (coverUrl.startsWith('/') && !coverUrl.startsWith('data:')) {
                  coverUrl = `${BASE_API_URL}${coverUrl}`
                }
              }
            }
          } catch (trendingError) {
            console.warn('Failed to fetch trending content for cover image:', trendingError)
            // Keep default fallback
          }
        }
        
        const mappedCreator = {
          id: creatorData.creatorId || creatorId,
          name: creatorData.creatorName || 'Unknown Creator',
          username: creatorData.creatorUsername ? `@${creatorData.creatorUsername}` : '@unknown',
          avatar: avatarUrl,
          coverImage: coverUrl,
          coverImageMediaUrl: coverContentId ? coverUrl : null, // Store the media URL only if we have contentId
          contentId: coverContentId || creatorData.contentId, // Store contentId for fetching thumbnail
          contentPreviewType: coverContentPreviewType || creatorData.contentPreviewType, // Store contentPreviewType to check if it's a video
          bio: "Content creator sharing exclusive moments and behind-the-scenes content. Subscribe for premium access! 🎬✨",
          subscribers: parseInt(creatorData.subscribers) || 0,
          isSubscribed: creatorData.isSubscribed || false,
          isFollowed: creatorData.isFollowed || false,
          monthlyPrice: creatorData.monthlyPrice,
          totalEarnings: creatorData.totalEarnings || 0,
        }
        
        setCreator(mappedCreator)
        setIsFollowing(creatorData.isFollowed || false)
        setLoading(false)
      } catch (error) {
        console.error("Error fetching creator data:", error)
        // Set fallback data on error
        setCreator({
          id: creatorId,
          name: 'Creator',
          username: '@creator',
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
          coverImage: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200',
          bio: "Content creator sharing exclusive moments and behind-the-scenes content.",
          subscribers: 0,
          isSubscribed: false,
          isFollowed: false,
        })
        setIsFollowing(false)
        setPosts([])
        setLoading(false)
      }
    }

    if (creatorId) {
      fetchCreatorData()
    }
  }, [creatorId])
  
  // Fetch thumbnail from media API response for videos (same pattern as SubscriptionFeed)
  useEffect(() => {
    const fetchThumbnailFromMedia = async () => {
      // Only fetch for videos (contentPreviewType === "thumbnail") with contentId and coverImageMediaUrl
      if (!creator || creator.contentPreviewType !== 'thumbnail' || !creator.contentId || !creator.coverImageMediaUrl) {
        return;
      }
      
      try {
        // Fetch the media API response to get thumbnailUrl
        // This uses the same token security system (proxy, get token first, then get content)
        // We're NOT making a separate thumbnail API call - we're extracting thumbnailUrl from the media response
        const response = await fetch(creator.coverImageMediaUrl, {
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
              setCreator((prev) => ({
                ...prev,
                coverImage: data.thumbnailUrl, // Update cover image with extracted thumbnail
              }));
            }
          }
          // Check if response is HLS manifest (new format)
          else if (contentType.includes('application/vnd.apple.mpegurl') || contentType.includes('application/x-mpegURL')) {
            // Extract thumbnailUrl from response header
            const thumbnailUrl = response.headers.get('x-thumbnail-url');
            if (thumbnailUrl) {
              setCreator((prev) => ({
                ...prev,
                coverImage: thumbnailUrl, // Update cover image with extracted thumbnail
              }));
            }
          }
        }
      } catch (error) {
        console.error('ProfilePage: Error fetching thumbnail from media API:', error);
      }
    };
    
    if (creator && creator.contentPreviewType === 'thumbnail' && creator.contentId && creator.coverImageMediaUrl) {
      fetchThumbnailFromMedia();
    }
  }, [creator?.contentPreviewType, creator?.contentId, creator?.coverImageMediaUrl]);

  // Fetch creator content
  useEffect(() => {
    const fetchCreatorContent = async () => {
      if (!creatorId) return

      try {
        setContentLoading(true)
        // Fetch creator's feed using the creator feed endpoint (same as subscription feed)
        // URL: /fan/feed/creator/{creatorId}?page=1&pageSize=20
        const response = await api.getCreatorFeed(creatorId, 1, 20)
        
        // Map feed items to posts format based on API response structure
        const mappedPosts = (response?.items || []).map((item) => {
          // Get content ID for secure media access
          const contentId = item.id || item.contentId || null
          
          // Determine content type from fileType field
          const fileType = item.fileType?.toLowerCase() || ''
          const isVideo = fileType === 'video' || fileType.includes('video')
          const isImage = fileType === 'image' || fileType.includes('image')
          
          // Determine type parameter based on fileType:
          // - For images: use type=media for the image file
          // - For videos: use type=media for the video file (Cloudflare provides thumbnailUrl in response)
          const mediaType = 'media' // Always use 'media' for the actual media file (image or video)
          
          // Use secure proxy route for content media if contentId is available
          // Otherwise fallback to direct URL conversion (for backward compatibility)
          let mediaUrl = null
          if (contentId) {
            // Use secure proxy route for content media with type based on fileType
            // For images: type=media, for videos: type=media (actual video file)
            const cacheBuster = ppvMediaRefreshKey > 0 ? `&_t=${ppvMediaRefreshKey}` : ''
            mediaUrl = `/api/content-media?contentId=${contentId}&type=${mediaType}${cacheBuster}`
          } else if (item.mediaUrl) {
            // Fallback: convert relative URLs to absolute
            if (item.mediaUrl.startsWith('/') && !item.mediaUrl.startsWith('data:')) {
              mediaUrl = `${BASE_API_URL}${item.mediaUrl}`
            } else {
              mediaUrl = item.mediaUrl
            }
          }
          
          // For thumbnails: 
          // - For images: use mediaUrl as thumbnail (same as media)
          // - For videos: thumbnailUrl will be extracted from media API response (Cloudflare provides it)
          //   We'll fetch it separately and update the post
          let thumbnailUrl = null
          if (contentId) {
            if (isVideo) {
              // For videos: thumbnailUrl will be extracted from media API response
              // Set to null initially, will be populated by fetching media response
              thumbnailUrl = null
            } else {
              // For images: use mediaUrl as thumbnail (same as media)
              const cacheBuster = ppvMediaRefreshKey > 0 ? `&_t=${ppvMediaRefreshKey}` : ''
              thumbnailUrl = `/api/content-media?contentId=${contentId}&type=media${cacheBuster}`
            }
          } else if (item.thumbnailUrl) {
            // Fallback: convert relative URLs to absolute
            if (item.thumbnailUrl.startsWith('/') && !item.thumbnailUrl.startsWith('data:')) {
              thumbnailUrl = `${BASE_API_URL}${item.thumbnailUrl}`
            } else {
              thumbnailUrl = item.thumbnailUrl
            }
          } else if (!thumbnailUrl && mediaUrl && !contentId) {
            // If no thumbnailUrl and no contentId, use mediaUrl as fallback (especially for images)
            thumbnailUrl = mediaUrl
          }
          
          // Use canAccess from API - if canAccess is true, content is viewable
          // For videos: if canAccess is true, they're viewable (no lock needed)
          // For images: use canAccess to determine if lock should be shown
          const canAccess = item.canAccess !== undefined ? item.canAccess : true
          const isBlurred = item.isBlurred || false
          
          return {
            id: item.id || item.contentId,
            type: isVideo ? 'video' : (isImage ? 'image' : 'image'), // Default to image if unknown
            thumbnailUrl: thumbnailUrl,
            mediaUrl: mediaUrl,
            canAccess: canAccess,
            isBlurred: isBlurred,
            blurReason: item.blurReason || null,
            isLocked: !canAccess || isBlurred, // Lock if cannot access or is blurred
            visibilityFor: item.visibilityFor || 'public',
            likes: item.likesCount || 0,
            views: item.viewsCount || 0,
            comments: item.commentCount || 0,
            shares: item.sharesCount || 0,
            title: item.title || '',
            description: item.description || '',
            createdAt: item.createdAt || item.createdAtAgo || '',
            priceCrypto: item.priceCrypto || null,
            priceInUsd: item.priceInUsd || null,
            currency: item.currency || null,
            isLiked: item.isLiked || false,
            creator: item.creator || null,
          }
        })
        
        setPosts(mappedPosts)
        
        // Fetch thumbnailUrl from media API response for video posts
        // This extracts thumbnailUrl from Cloudflare Stream response instead of making separate thumbnail API call
        const videoPosts = mappedPosts.filter(post => post.type === 'video' && post.mediaUrl && post.id)
        if (videoPosts.length > 0) {
          const fetchThumbnails = async () => {
            const updatedPosts = await Promise.all(
              mappedPosts.map(async (post) => {
                // Only fetch thumbnail for videos that don't have one yet
                if (post.type === 'video' && post.mediaUrl && !post.thumbnailUrl) {
                  try {
                    // Fetch the media API response to get thumbnailUrl
                    // This uses the same token security system (proxy, get token first, then get content)
                    const response = await fetch(post.mediaUrl, {
                      method: 'GET',
                    })
                    
                    if (response.ok) {
                      const contentType = response.headers.get('content-type') || ''
                      
                      // Check if response is JSON (legacy Cloudflare Stream)
                      if (contentType.includes('application/json')) {
                        const data = await response.json()
                        // Extract thumbnailUrl from Cloudflare Stream response
                        if (data.thumbnailUrl) {
                          return { ...post, thumbnailUrl: data.thumbnailUrl }
                        }
                      }
                      // Check if response is HLS manifest (new format)
                      else if (contentType.includes('application/vnd.apple.mpegurl') || contentType.includes('application/x-mpegURL')) {
                        // Extract thumbnailUrl from response header
                        const thumbnailUrl = response.headers.get('x-thumbnail-url')
                        if (thumbnailUrl) {
                          return { ...post, thumbnailUrl: thumbnailUrl }
                        }
                      }
                    }
                  } catch (error) {
                    console.error('Error fetching thumbnail from media API for post:', post.id, error)
                  }
                }
                return post
              })
            )
            setPosts(updatedPosts)
          }
          fetchThumbnails()
        }
      } catch (error) {
        console.error('Error fetching creator content:', error)
        
        // Handle different error cases gracefully
        const status = error.response?.status;
        const errorMessage = error.response?.data?.message || error.message || '';
        
        // Always set empty posts on error
        setPosts([])
        
        // Handle specific status codes - silently handle errors without showing toast warnings
        if (status === 404) {
          // 404 - Creator might not have content or user not subscribed
          // Silently handle as empty content (no error toast)
        } else if (status === 401 || status === 403) {
          // Unauthorized/Forbidden - User not subscribed
          // Silently handle without showing error
        } else if (status === 500 || status === 503) {
          // Server errors - log only, don't show toast
          console.warn('Unable to load content at the moment:', errorMessage)
        } else if (status && status >= 400) {
          // Other client errors - log but don't spam user
          console.warn('Failed to fetch creator content:', errorMessage)
        } else {
          // Network or other errors - log only
          console.warn('Error fetching creator content:', errorMessage)
        }
      } finally {
        setContentLoading(false)
      }
    }

    if (creatorId) {
      fetchCreatorContent()
    }
  }, [creatorId])

  // Fetch fan user data
  useEffect(() => {
    const fetchFanData = async () => {
      try {
        const data = await api.getUserMe()
        const fullName = [data.firstName, data.lastName].filter(Boolean).join(" ") || data.username || "User"
        setFan({
          name: fullName,
          avatar: data.profileImage || "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=200",
        })
      } catch (error) {
        console.error("Failed to fetch fan data:", error)
      }
    }
    
    fetchFanData()
  }, [])
  
  // Fetch active tokens from backend on component mount
  useEffect(() => {
    const fetchActiveTokens = async () => {
      setIsLoadingTokens(true)
      try {
        const tokens = await api.getActiveTokens()
        
        // Map backend token structure to frontend format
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
        }))
        
        setBackendTokens(mappedTokens)
        
        // Set default selected token to USDT, fallback to SOL, then first available
        if (mappedTokens.length > 0 && selectedToken === 'USDT') {
          const usdtToken = mappedTokens.find(t => t.symbol === 'USDT')
          if (!usdtToken) {
            const solToken = mappedTokens.find(t => t.symbol === 'SOL')
            if (solToken) {
              setSelectedToken('SOL')
            } else if (mappedTokens.length > 0) {
              setSelectedToken(mappedTokens[0].symbol)
            }
          }
        } else if (mappedTokens.length > 0 && !selectedToken) {
          const defaultToken = mappedTokens.find(t => t.symbol === 'USDT') || mappedTokens.find(t => t.symbol === 'SOL') || mappedTokens[0]
          setSelectedToken(defaultToken.symbol)
        }
      } catch (error) {
        console.error('❌ Failed to fetch tokens from backend:', error)
        toast.error('Failed to load payment tokens. Please refresh the page.')
        setBackendTokens([])
      } finally {
        setIsLoadingTokens(false)
      }
    }

    fetchActiveTokens()
  }, []) // Run once on mount
  
  // Cleanup payment polling on unmount
  useEffect(() => {
    return () => {
      if (paymentPollIntervalRef.current) {
        clearInterval(paymentPollIntervalRef.current)
        paymentPollIntervalRef.current = null
      }
    }
  }, [])

  // Handle subscribe button click
  const handleSubscribeClick = async () => {
    if (!creatorId) {
      toast.error('Creator ID is required for subscription')
      return
    }

    setIsSubscribing(true)
    setIsLoadingTiers(true)

    try {
      // Fetch available tiers for this creator
      const availableTiers = await api.getCreatorTiers(creatorId)
      
      if (!availableTiers || availableTiers.length === 0) {
        toast.error('No subscription tiers available for this creator')
        setIsSubscribing(false)
        setIsLoadingTiers(false)
        return
      }

      // Always show tier selection modal (even if subscribed or only one tier)
      // This allows users to view tiers and change subscription if needed
      setTiers(availableTiers)
      setShowTierModal(true)
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load subscription options'
      toast.error(errorMessage)
    } finally {
      setIsSubscribing(false)
      setIsLoadingTiers(false)
    }
  }

  // Handle subscription with selected tier - Show payment modal first
  const handleSubscribe = (tierId) => {
    if (!creatorId || !tierId) {
      toast.error('Creator ID and Tier ID are required')
      return
    }

    // Check if already subscribed
    if (creator?.isSubscribed === true) {
      toast.error('You are already subscribed to this creator')
      return
    }

    const tier = tiers.find(t => t.id === tierId || String(t.id) === String(tierId))
    if (!tier) {
      toast.error('Tier not found')
      return
    }

    setSelectedTier(tier)
    setShowTierModal(false)
    setShowPaymentModal(true)
    setPaymentError(null)
    setPaymentSuccess(false)
    setTokenAmount(null) // Reset token amount
    
    // Always set default payment method to wallet when modal opens
    setUserSelectedPaymentMethod('wallet')
  }

  // Fetch payment info when token changes to get amount in selected token
  useEffect(() => {
    const fetchTokenAmount = async () => {
      if (!showPaymentModal || !selectedTier || !creatorId || !selectedToken) return;
      
      try {
        const paymentInfo = await api.getPaymentInfo({
          creatorId: String(creatorId),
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
  }, [showPaymentModal, selectedTier, creatorId, selectedToken]);
  
  // Wallet connection handlers
  const handleWalletConnection = async () => {
    setShowWalletOptions(true)
  }
  
  // Handle payment modal close
  const handlePaymentModalClose = (open) => {
    setShowPaymentModal(open)
    if (!open) {
      // Reset payment state when closing
      setPaymentError(null)
      setPaymentSuccess(false)
      setShowPaymentConfirmation(false)
      setQrPaymentData(null)
      setQrCodeData(null)
      setIsProcessingPayment(false)
      // Reset payment method to wallet for next time modal opens
      setUserSelectedPaymentMethod('wallet')
      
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
  }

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
  
  // Helper function to add debug log (console only)
  const addDebugLog = (message, data = null) => {
    console.log(`🔍 [ProfilePage] ${message}`, data || '');
  };

  // Handle payment confirmation - Full wallet-integrated flow
  const handlePaymentConfirm = async () => {
    addDebugLog('Payment confirmation started');
    
    if (!creatorId || !selectedTier?.id) {
      toast.error('Creator ID and Tier ID are required')
      addDebugLog('ERROR: Missing creatorId or selectedTier', { creatorId, tierId: selectedTier?.id });
      return
    }

    const paymentMethod = userSelectedPaymentMethod
    addDebugLog('Payment method', { paymentMethod });
    
    if (!paymentMethod) {
      toast.error('Please connect a wallet first')
      setShowWalletOptions(true)
      addDebugLog('ERROR: No payment method selected');
      return
    }

    // ✅ Check wallet connection - use effectivePublicKey for mobile Phantom
    if (paymentMethod === 'wallet' && (!effectivePublicKey || !(effectivePublicKey instanceof PublicKey))) {
      addDebugLog('ERROR: Invalid public key', { 
        hasEffectivePublicKey: !!effectivePublicKey,
        isPublicKeyInstance: effectivePublicKey instanceof PublicKey,
        phantomMobilePublicKey: phantomMobilePublicKey ? String(phantomMobilePublicKey).substring(0, 20) + '...' : null,
        publicKey: publicKey ? publicKey.toBase58().substring(0, 20) + '...' : null,
        isSolanaWalletConnected,
        walletAddress: walletAddress ? walletAddress.substring(0, 20) + '...' : null
      });
      toast.error('Please connect your Solana wallet first')
      setShowWalletOptions(true)
      return
    }

    setIsProcessingPayment(true)
    setPaymentError(null)
    setPaymentSuccess(false)
    addDebugLog('Processing payment started');

    let paymentResult = null; // Store result for finally block

    try {
      // ✅ Pass coin parameter to getPaymentInfo (required for mobile Phantom flow)
      const coin = selectedToken ? String(selectedToken).toUpperCase() : 'SOL';
      addDebugLog('Fetching payment info', { creatorId, tierId: selectedTier.id, coin });
      const paymentInfo = await api.getPaymentInfo({
        creatorId: String(creatorId),
        subscriptionTierId: String(selectedTier.id),
        coin: coin, // Pass coin for proper payment info calculation
      })

      addDebugLog('Payment info received', { 
        hasCreator: !!paymentInfo.creator,
        hasAdmin: !!paymentInfo.admin,
        coin: paymentInfo.coin || coin
      });

      // Step 2: Process payment (Solana only)
      if (paymentMethod === 'wallet') {
        addDebugLog('Calling handleSolanaPayment for wallet payment');
        paymentResult = await handleSolanaPayment(paymentInfo)
        
        // ✅ Handle mobile Phantom redirect case - don't show success immediately
        // Mobile Phantom redirects immediately, so we need to handle it differently
        if (paymentResult && paymentResult.message && paymentResult.message.includes('redirecting to Phantom')) {
          // Mobile Phantom redirect - don't close modal or show success yet
          // The callback page will handle verification and success
          addDebugLog('✅ Mobile Phantom redirect initiated - waiting for callback');
          return; // Exit early - don't set processing to false yet
        }
        
        if (paymentResult && paymentResult.message && !paymentResult.message.includes('redirecting')) {
          setCreator(prev => ({ ...prev, isSubscribed: true }))
          setPaymentSuccess(true)
          
          toast.success(`🎉 Successfully subscribed to ${creator?.name || 'creator'}!`, {
            duration: 3000,
            icon: '✅',
          })
          
          // Refresh APIs after successful subscription
          refreshAfterSubscription(creatorId)
          
          setTimeout(() => {
            setShowPaymentModal(false)
            router.push('/fan/dashboard/subscriptions')
          }, 2000)
        }
      }
    } catch (error) {
      toast.dismiss('transaction');
      
      console.error('Payment error:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Payment failed'
      setPaymentError(errorMessage)
      addDebugLog('ERROR: Payment failed', { 
        error: errorMessage, 
        errorType: error.constructor?.name || 'Unknown',
        stack: error.stack 
      });
      
      // Handle different error types - Same as other payment instances
      if (error.name === 'WalletConnectionError' || error.message?.includes('User rejected') || error.message?.includes('rejected')) {
        toast.error('Transaction cancelled by user');
        setPaymentError('Transaction was cancelled');
      } else if (error.message?.includes('recipient accounts do not exist') || error.message?.includes('account does NOT exist')) {
        const errorMsg = error.message || 'Recipient accounts need to be initialized.';
        setPaymentError(errorMsg);
        toast.error('Recipient accounts need initialization. Check console for details.');
        console.error('Account existence check failed:', error);
      } else if (error.message?.includes('insufficient funds') || error.message?.includes('Insufficient balance') || error.message?.includes('Insufficient')) {
        // Extract the error message
        const errorMsg = error.message || 'You do not have enough funds to complete this transaction';
        setPaymentError(errorMsg);
        toast.error('Insufficient balance');
      } else {
        toast.error(errorMessage);
      }
    } finally {
      // Don't set processing to false if mobile Phantom redirect happened
      const isRedirecting = paymentResult && paymentResult.message && paymentResult.message.includes('redirecting to Phantom');
      if (!isRedirecting) {
        setIsProcessingPayment(false)
      }
    }
  }
  
  // Handle Solana payment
  const handleSolanaPayment = async (paymentInfo) => {
    addDebugLog('handleSolanaPayment started', { 
      hasEffectivePublicKey: !!effectivePublicKey,
      isPublicKeyInstance: effectivePublicKey instanceof PublicKey,
      effectivePublicKeyType: effectivePublicKey ? typeof effectivePublicKey : 'null',
      phantomMobilePublicKey: phantomMobilePublicKey ? String(phantomMobilePublicKey).substring(0, 20) + '...' : null,
      publicKey: publicKey ? publicKey.toBase58().substring(0, 20) + '...' : null
    });
    
    if (!effectivePublicKey || !(effectivePublicKey instanceof PublicKey)) {
      addDebugLog('ERROR: Invalid public key', {
        effectivePublicKey: effectivePublicKey ? String(effectivePublicKey) : null,
        isPublicKeyInstance: effectivePublicKey instanceof PublicKey,
        phantomMobilePublicKey,
        publicKey: publicKey ? publicKey.toBase58() : null
      });
      throw new Error('Invalid public key')
    }
    
    // Extract Solana-specific addresses and amounts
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

    // Determine coin type
    let coin = selectedToken || paymentInfo.coin || paymentInfo.currency || 'SOL'
    coin = String(coin).toUpperCase()
    if (coin === 'WSOL') coin = 'SOL'
    if (!['SOL', 'USDT', 'USDC'].includes(coin)) coin = 'SOL'
    
    const isSPLToken = coin === 'USDT' || coin === 'USDC'
    const mintAddress = isSPLToken ? getSplTokenMint(coin) : null
    const mintPubkey = mintAddress ? new PublicKey(mintAddress) : null
    
    // Validate addresses
    const createValidPublicKey = (address, addressType) => {
      if (!address) throw new Error(`${addressType} wallet address is missing`)
      const trimmed = String(address).trim()
      if (!trimmed || trimmed.length < 32 || trimmed.length > 44) {
        throw new Error(`${addressType} wallet address has invalid format`)
      }
      try {
        return new PublicKey(trimmed)
      } catch (error) {
        throw new Error(`Failed to parse ${addressType} wallet address: ${error.message}`)
      }
    }
    
    const creatorPubkey = createValidPublicKey(solanaPaymentInfo.creator.walletAddress, 'Creator')
    const adminPubkey = createValidPublicKey(solanaPaymentInfo.admin.walletAddress, 'Admin')
    const agentPubkey = solanaPaymentInfo.agent?.walletAddress 
      ? createValidPublicKey(solanaPaymentInfo.agent.walletAddress, 'Agent')
      : null
    
    const balance = await connection.getBalance(effectivePublicKey)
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
    
    // Check recipient accounts exist
    const checkAccount = async (pubkey) => {
      const accountInfo = await connection.getAccountInfo(pubkey)
      return !!accountInfo
    }
    
    const creatorExists = await checkAccount(creatorPubkey)
    const adminExists = await checkAccount(adminPubkey)
    const agentExists = agentPubkey ? await checkAccount(agentPubkey) : true
    
    if (!creatorExists || !adminExists || (!agentExists && solanaPaymentInfo.agent?.walletAddress)) {
      throw new Error('One or more recipient accounts do not exist. Please initialize them first.')
    }
    
    // ✅ Check SPL token balance BEFORE creating transaction (generalized for all Solana wallets)
    if (isSPLToken && mintPubkey) {
      const decimals = 6;
      const senderATA = await getAssociatedTokenAddress(mintPubkey, effectivePublicKey, false);
      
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
    }
    
    // Create transaction
    const transaction = new Transaction()
    
    if (isSPLToken && mintPubkey) {
      // SPL Token Transfer Logic
      const decimals = 6
      const senderATA = await getAssociatedTokenAddress(mintPubkey, effectivePublicKey, false)
      
      const getOrCreateATA = async (ownerPubkey, mintPubkey, payerPubkey) => {
        const ata = await getAssociatedTokenAddress(mintPubkey, ownerPubkey, false)
        try {
          await getAccount(connection, ata)
          return { ata, needsCreation: false }
        } catch {
          return { 
            ata, 
            needsCreation: true, 
            createInstruction: createAssociatedTokenAccountInstruction(payerPubkey, ata, ownerPubkey, mintPubkey)
          }
        }
      }
      
      const creatorATAInfo = await getOrCreateATA(creatorPubkey, mintPubkey, effectivePublicKey)
      const adminATAInfo = await getOrCreateATA(adminPubkey, mintPubkey, effectivePublicKey)
      const agentATAInfo = agentPubkey ? await getOrCreateATA(agentPubkey, mintPubkey, effectivePublicKey) : null
      
      if (creatorATAInfo.needsCreation) transaction.add(creatorATAInfo.createInstruction)
      if (adminATAInfo.needsCreation) transaction.add(adminATAInfo.createInstruction)
      if (agentATAInfo?.needsCreation) transaction.add(agentATAInfo.createInstruction)
      
      const creatorAmountTokens = BigInt(Math.floor(solanaPaymentInfo.creator.amountSol * Math.pow(10, decimals)))
      const adminAmountTokens = BigInt(Math.floor(solanaPaymentInfo.admin.amountSol * Math.pow(10, decimals)))
      const agentAmountTokens = solanaPaymentInfo.agent?.walletAddress 
        ? BigInt(Math.floor(solanaPaymentInfo.agent.amountSol * Math.pow(10, decimals)))
        : BigInt(0)
      
      transaction.add(createTransferInstruction(senderATA, creatorATAInfo.ata, effectivePublicKey, creatorAmountTokens, [], TOKEN_PROGRAM_ID))
      transaction.add(createTransferInstruction(senderATA, adminATAInfo.ata, effectivePublicKey, adminAmountTokens, [], TOKEN_PROGRAM_ID))
      if (agentPubkey && agentATAInfo) {
        transaction.add(createTransferInstruction(senderATA, agentATAInfo.ata, effectivePublicKey, agentAmountTokens, [], TOKEN_PROGRAM_ID))
      }
      } else {
      // Native SOL transfers
      const creatorAmountLamports = Math.floor((solanaPaymentInfo.creator?.amountSol || 0) * LAMPORTS_PER_SOL);
      const adminAmountLamports = Math.floor((solanaPaymentInfo.admin?.amountSol || 0) * LAMPORTS_PER_SOL);
      const agentAmountLamports = solanaPaymentInfo.agent?.walletAddress 
        ? Math.floor((solanaPaymentInfo.agent?.amountSol || 0) * LAMPORTS_PER_SOL)
        : 0;
      
      transaction.add(SystemProgram.transfer({
        fromPubkey: effectivePublicKey,
        toPubkey: creatorPubkey,
        lamports: creatorAmountLamports,
      }))
      transaction.add(SystemProgram.transfer({
        fromPubkey: effectivePublicKey,
        toPubkey: adminPubkey,
        lamports: adminAmountLamports,
      }))
      if (agentPubkey) {
        transaction.add(SystemProgram.transfer({
          fromPubkey: effectivePublicKey,
          toPubkey: agentPubkey,
          lamports: agentAmountLamports,
        }))
      }
    }
    
    // Get recent blockhash from Helius RPC and set fee payer
    // ⚠️ IMPORTANT: Blockhash is retrieved via Helius RPC (configured in getSolanaRpcUrl)
    // All Solana connections use mainnet (not devnet) via getSolanaRpcUrl()
    const { blockhash } = await connection.getLatestBlockhash('confirmed')
    transaction.recentBlockhash = blockhash
    transaction.feePayer = effectivePublicKey
    
    // Verify instruction count: Should be 2 (creator + admin) or 3 (if agent exists)
    const expectedInstructions = solanaPaymentInfo.agent?.walletAddress ? 3 : 2
    if (transaction.instructions.length !== expectedInstructions) {
      console.warn(`⚠️ Unexpected instruction count: ${transaction.instructions.length}, expected ${expectedInstructions}`)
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
    
    if (!selectedWallet || !selectedAccount) {
      addDebugLog('ERROR: Wallet not connected', { hasSelectedWallet: !!selectedWallet, hasSelectedAccount: !!selectedAccount });
      throw new Error('Wallet not connected')
    }
    
    if (shouldUseMobilePhantom) {
      addDebugLog('✅ Using mobile Phantom flow - redirecting to Phantom app');
      toast.loading(`Please approve the transaction in Phantom...`, { id: 'transaction' });
      
      // ✅ Store subscription payment params in BOTH sessionStorage AND localStorage before redirecting
      // sessionStorage can be cleared on mobile redirects, so localStorage is backup
      // These will be retrieved in the callback page to verify payment
      if (typeof window !== 'undefined' && creatorId && selectedTier?.id) {
        const paymentParams = {
          creatorId: String(creatorId),
          subscriptionTierId: String(selectedTier.id),
          coin: selectedToken || coin || 'SOL',
          timestamp: Date.now(), // Add timestamp for debugging
        };
        const paymentParamsJson = JSON.stringify(paymentParams);
        
        // Store in both sessionStorage and localStorage
        try {
          sessionStorage.setItem('phantom_subscription_payment_params', paymentParamsJson);
        } catch (e) {
          console.warn('⚠️ [ProfilePage] Failed to store in sessionStorage:', e);
        }
        
        try {
          localStorage.setItem('phantom_subscription_payment_params', paymentParamsJson);
        } catch (e) {
          console.warn('⚠️ [ProfilePage] Failed to store in localStorage:', e);
        }
      } else {
        console.error('❌ [ProfilePage] Cannot store payment params - missing creatorId or tierId', {
          hasCreatorId: !!creatorId,
          tierId: selectedTier?.id,
        });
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
    
    // Sign and send
    toast.loading(`Please approve the transaction in your ${walletName}...`, { id: 'transaction' })
    
    if (!selectedWallet || !selectedAccount) {
      throw new Error('Wallet not connected')
    }
    
    let signature
    
    // ===============================
    // DESKTOP / NON-MOBILE WALLETS
    // (Trust Wallet, Solflare, Backpack, Phantom Desktop)
    // ===============================
    if (!signature) {
      try {
        signature = await desktopSignAndSendTransaction(transaction, connection);
      } catch (error) {
        console.error("❌ Desktop wallet signing failed:", error);
        throw error;
      }
    }
    
    if (!signature) {
      throw new Error('Failed to sign or send transaction with the connected wallet.')
    }
    
    await connection.confirmTransaction(signature, 'confirmed')
    toast.success('Transaction confirmed! Processing subscription...', { id: 'transaction' })
    
    // Confirm payment with backend
    const confirmPaymentData = {
      creatorId: Number(creatorId),
      tierId: Number(selectedTier.id),
      autoRenew: true,
      paymentMethod: 'solana',
      transactionHash: signature,
      payments: {
        creator: {
          id: Number(creatorId),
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
    
    const result = await api.confirmPayment(confirmPaymentData)
    return result
  }
  
  // Generate QR Code Payment Data - Displays inline in modal (matching discover pages)
  const handleGenerateQRPayment = async () => {
    if (!creatorId || !selectedTier) {
      toast.error('Creator ID and Tier ID are required');
      return;
    }

    if (!selectedToken) {
      toast.error('Please select a payment token first');
      return;
    }

    setIsLoadingQR(true);
    setQrPaymentData(null);
    setQrCodeData(null);

    try {
      // Step 1: Get payment info from backend
      // Ensure coin is uppercase and matches backend enum (SOL, USDT, USDC)
      const coin = selectedToken ? String(selectedToken).toUpperCase() : 'SOL';
      
      // Validate required fields before making API call
      if (!creatorId) {
        throw new Error('Creator ID is required');
      }
      if (!selectedTier?.id) {
        throw new Error('Subscription tier ID is required');
      }
      
      const paymentInfoRequest = {
        creatorId: String(creatorId),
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
        creatorId: String(creatorId),
        subscriptionTierId: String(selectedTier.id),
        coin: coin,
        // Do NOT include account parameter - wallet will add it when scanning QR code
      });


      if (!qrTransactionResponse?.qrUrl) {
        throw new Error('Failed to generate QR code. QR URL is missing from backend response.');
      }

      // Log the QR code URL before generating QR code
      const decodedUrl = decodeURIComponent(qrTransactionResponse.qrUrl.replace('solana:', ''));

      // Step 4: Set expiry time (2 minutes)
      const expiry = new Date();
      expiry.setMinutes(expiry.getMinutes() + 2);
      setQrExpiryTime(expiry);
      setQrRemainingTime(120);

      // Step 5: Store QR data for inline display
      setQrPaymentData({
        ...paymentInfo,
        qrUrl: qrTransactionResponse.qrUrl,
        transaction: qrTransactionResponse.transaction,
        message: qrTransactionResponse.message,
        label: qrTransactionResponse.label,
        icon: qrTransactionResponse.icon,
      });

      setQrCodeData(qrTransactionResponse);

      // Store reference for polling
      if (qrTransactionResponse.reference) {
        setTransactionReference(qrTransactionResponse.reference);
      } else {
        console.warn('⚠️ [ProfilePage] No reference in QR response:', qrTransactionResponse);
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
  }, [transactionHash, creatorId, selectedTier]);

  // Update refs when state changes (for polling callbacks to avoid stale closures)
  useEffect(() => {
    showPaymentModalRef.current = showPaymentModal;
  }, [showPaymentModal]);

  useEffect(() => {
    userSelectedPaymentMethodRef.current = userSelectedPaymentMethod;
  }, [userSelectedPaymentMethod]);

  /**
   * Start polling for transaction by reference when QR is generated
   * Polling starts immediately when QR code is ready
   * Uses backend endpoint: /transactions/solana/status?reference=...
   */
  useEffect(() => {
    // Always cancel polling first (when modal closes, payment method changes, etc.)
    pollingCancellationRef.current.cancelled = true;

    // Check if modal is closed
    if (!showPaymentModal) {
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    // Check if user switched to Wallet payment method
    if (userSelectedPaymentMethod !== 'qr') {
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    if (!transactionReference || !qrCodeData) {
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    // All conditions met - reset cancellation flag and start polling
    pollingCancellationRef.current.cancelled = false;

    // Start polling immediately when QR code is generated
    
    const startPolling = async () => {
      try {
        setPollingStatus({ attempt: 0, maxAttempts: 7, status: 'polling' });
        setPaymentStatus('pending');
        setPaymentStatusMessage('Waiting for transaction... Scan QR code with Phantom wallet.');

        const signatureInfo = await pollTransactionStatusByReference(transactionReference, {
          onProgress: (progress) => {
            setPollingStatus(progress);
          },
          cancellationRef: pollingCancellationRef.current,
          // Add check function to verify payment method before each API call
          // Use refs to get current values (avoid stale closures)
          shouldContinuePolling: () => {
            // Check if modal is still open (use ref to get current value)
            if (!showPaymentModalRef.current) {
              pollingCancellationRef.current.cancelled = true;
              return false;
            }
            // Check if user is still on QR Code payment method (use ref to get current value)
            if (userSelectedPaymentMethodRef.current !== 'qr') {
              pollingCancellationRef.current.cancelled = true;
              return false;
            }
            return true;
          },
        });

        if (signatureInfo && signatureInfo.signature) {
          const txHash = signatureInfo.signature;
          

          // Get payment info and coin from state
          const coin = selectedToken ? String(selectedToken).toUpperCase() : 'SOL';
          const paymentInfo = qrPaymentData;
          
          if (paymentInfo && creatorId && selectedTier) {
            // Verify and confirm payment
            await verifyAndConfirmQrPayment(txHash, paymentInfo, coin);
          }
        }
      } catch (error) {
        // Don't show error if polling was cancelled (user closed modal or switched payment method)
        if (error.message?.includes('Polling cancelled') || error.message?.includes('cancelled')) {
          return;
        }
        
        console.error('❌ [ProfilePage] Backend Polling failed:', error);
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
      // Cancel polling when component unmounts or dependencies change
      pollingCancellationRef.current.cancelled = true;
    };
  }, [transactionReference, qrCodeData, qrPaymentData, showPaymentModal, userSelectedPaymentMethod, creatorId, selectedTier, selectedToken]);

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
        creatorId: Number(creatorId),
        tierId: Number(selectedTier.id),
        autoRenew: true,
        paymentMethod: 'solana',
        transactionHash: signature,
        payments: {
          creator: {
            id: Number(creatorId),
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
        
        setPaymentStatus('success');
      setPaymentStatusMessage('Payment confirmed successfully!');
      setPaymentSuccess(true);

      toast.success(`🎉 Successfully subscribed to ${creator?.name || 'creator'}!`);

      // Refresh APIs after successful subscription
      refreshAfterSubscription(creatorId);

      setTimeout(() => {
        setShowPaymentModal(false);
        setPaymentSuccess(false);
        setSelectedTier(null);
        setQrPaymentData(null);
        setQrCodeData(null);
        router.push('/fan/dashboard/subscriptions');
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
      clearInterval(paymentPollIntervalRef.current)
      paymentPollIntervalRef.current = null
    }

    let pollCount = 0
    const maxPolls = 120
    const pollIntervalMs = 5000

    const intervalId = setInterval(async () => {
      pollCount++
      
      try {
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search)
          const txHash = urlParams.get('signature') || urlParams.get('transactionHash')
          if (txHash && txHash !== transactionHash) {
            clearInterval(intervalId)
            paymentPollIntervalRef.current = null
            verifyTransactionAndConfirmPayment(txHash, creatorId, tierId, coin, paymentDetails)
            return
          }
        }

        if (trackingInfo && feePayerAddress && pollCount > 2) {
          try {
            const rpcUrl = getSolanaRpcUrl()
            const checkConnection = connection || new Connection(rpcUrl, {
              commitment: 'confirmed',
              confirmTransactionInitialTimeout: 60000,
            })
            
            const onChainTx = await checkOnChainTransaction({
              connection: checkConnection,
              recipientAddress: trackingInfo.recipientAddress,
              expectedAmount: trackingInfo.expectedAmount,
              coin: trackingInfo.coin,
              isSPLToken: trackingInfo.isSPLToken,
              mintAddress: trackingInfo.mintAddress,
              feePayerAddress: feePayerAddress,
              maxAgeSeconds: 600,
            })

            if (onChainTx && onChainTx.signature) {
              clearInterval(intervalId)
              paymentPollIntervalRef.current = null
              
              verifyTransactionAndConfirmPayment(
                onChainTx.signature, 
                creatorId, 
                tierId, 
                coin, 
                paymentDetails
              )
              return
            }
          } catch (onChainError) {
            if (pollCount % 6 === 0) {
              console.log('On-chain check error:', onChainError.message)
            }
          }
        }

        if (pollCount === 1) {
          setPaymentStatus('processing')
          setPaymentStatusMessage('Waiting for transaction confirmation...')
        } else if (pollCount > 10) {
          setPaymentStatusMessage(`Checking payment status... (${Math.floor(pollCount * pollIntervalMs / 1000)}s)`)
        }

      } catch (error) {
        if (pollCount % 6 === 0) {
          console.log('Payment status check:', error.message)
        }
      }

      if (pollCount >= maxPolls) {
        clearInterval(intervalId)
        paymentPollIntervalRef.current = null
        setPaymentStatus('pending')
        setPaymentStatusMessage('Payment status check timed out. Please verify manually.')
        toast('Payment status check timed out. Please check your transaction manually.', {
          icon: '⏱️',
          duration: 5000,
        })
      }
    }, pollIntervalMs)

    paymentPollIntervalRef.current = intervalId

    return () => {
      clearInterval(intervalId)
      paymentPollIntervalRef.current = null
    }
  }
  
  // Verify transaction on-chain and send to backend for processing
  const verifyTransactionAndConfirmPayment = async (txHash, creatorId, tierId, coin, paymentDetails) => {
    try {
      setPaymentStatus('processing')
      setPaymentStatusMessage('Verifying transaction on blockchain...')
      setTransactionHash(txHash)

      const connection = new Connection(getSolanaRpcUrl(), 'confirmed')
      const txInfo = await connection.getTransaction(txHash, {
        commitment: 'confirmed',
        maxSupportedTransactionVersion: 0,
      })

      if (!txInfo) {
        throw new Error('Transaction not found on blockchain')
      }

      if (txInfo.meta?.err) {
        throw new Error('Transaction failed on blockchain')
      }

      setPaymentStatusMessage('Transaction confirmed! Sending to backend...')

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
      }

      const result = await api.confirmPayment(confirmPaymentData)

        // Set transaction hash FIRST before setting success status
        setTransactionHash(txHash)
        
        setPaymentStatus('success')
      setPaymentStatusMessage(
        result.message || 'Payment confirmed successfully!\n' +
        `Transaction: ${txHash.substring(0, 8)}...${txHash.substring(txHash.length - 8)}\n` +
        `Transaction ID: ${result.transactionId || 'N/A'}`
      )
      
      toast.success(result.message || 'Payment confirmed! Subscription activated.', {
        duration: 5000,
      })

      setCreator(prev => ({ ...prev, isSubscribed: true }))
      setPaymentSuccess(true)
      
      // Refresh APIs after successful subscription
      refreshAfterSubscription(creatorId)
      
      setTimeout(() => {
        setShowPaymentModal(false)
        router.push('/fan/dashboard/subscriptions')
      }, 2000)
    } catch (error) {
      console.error('Failed to verify transaction:', error)
      setPaymentStatus('failed')
      setPaymentStatusMessage(error.message || 'Failed to verify transaction')
      toast.error(error.message || 'Failed to verify transaction')
    }
  }

  // Format billing cycle for display
  const formatBillingCycle = (cycle) => {
    if (!cycle) return ''
    return cycle.charAt(0).toUpperCase() + cycle.slice(1)
  }

  // Format USD price for display in "Total Amount" section
  const formatUsdPrice = (tier) => {
    if (tier?.priceUsd) {
      return `$${parseFloat(tier.priceUsd).toFixed(2)}`;
    }
    return '$0.00';
  };

  // Format price for display - returns object for better formatting
  // Display amount in selected token (USDT/USDC/SOL) without $ symbol for Pay button
  const formatPrice = (tier) => {
    if (tokenAmount !== null && tokenAmount !== undefined) {
      // Display amount in selected token with appropriate decimals
      const decimals = selectedToken === 'SOL' ? 6 : 2; // SOL uses 6 decimals, USDT/USDC use 2
      return {
        amount: parseFloat(tokenAmount).toFixed(decimals),
        currency: selectedToken,
        isCrypto: true
      }
    }
    // Fallback to tier price if token amount not available yet
    if (tier.priceUsd) {
      return {
        amount: parseFloat(tier.priceUsd).toFixed(2),
        currency: 'USD',
        isCrypto: false
      }
    }
    if (tier.priceCrypto) {
      return {
        amount: parseFloat(tier.priceCrypto).toFixed(4),
        currency: tier.currency || 'SOL',
        isCrypto: true
      }
    }
    return {
      amount: '0.00',
      currency: null,
      isCrypto: false
    }
  }

  // Handle follow button click
  // Handle PPV content click
  const handlePPVClick = (post) => {
    if (post.visibilityFor === "ppv" && !post.canAccess && post.priceInUsd) {
      setSelectedPPVContent(post)
      setShowPPVPaymentModal(true)
      setShowPPVPaymentConfirmation(false)
      setIsProcessingPPVPayment(false)
    }
  }

  // Handle PPV payment confirmation
  const handlePPVPaymentConfirm = () => {
    if (!showPPVPaymentConfirmation) {
      setShowPPVPaymentConfirmation(true)
      return
    }
    setIsProcessingPPVPayment(true)
  }

  // Handle PPV payment success
  const handlePPVPurchaseSuccess = async (result) => {
    try {
      // Set cache buster key first to ensure URLs are refreshed
      const newRefreshKey = Date.now()
      setPpvMediaRefreshKey(newRefreshKey)
      
      // Refresh content to get updated access using the same endpoint as main fetch
      const fetchCreatorContent = async () => {
        try {
          setContentLoading(true)
          // Use the same API endpoint as main fetchCreatorContent: /fan/feed/creator/{creatorId}?page=1&pageSize=20
          const response = await api.getCreatorFeed(creatorId, 1, 20)
          console.log('Creator content response after PPV purchase:', response)
          
          // Map feed items to posts format using the same logic as main fetchCreatorContent
          const mappedPosts = (response?.items || []).map((item) => {
            // Get content ID for secure media access
            const contentId = item.id || item.contentId || null
            
            // Determine content type from fileType field
            const fileType = item.fileType?.toLowerCase() || ''
            const isVideo = fileType === 'video' || fileType.includes('video')
            const isImage = fileType === 'image' || fileType.includes('image')
            
            // Determine type parameter based on fileType:
            // - For images: use type=media for the image file
            // - For videos: use type=media for the video file (Cloudflare provides thumbnailUrl in response)
            const mediaType = 'media' // Always use 'media' for the actual media file (image or video)
            
            // Use secure proxy route for content media if contentId is available
            // Otherwise fallback to direct URL conversion (for backward compatibility)
            let mediaUrl = null
            if (contentId) {
              // Use secure proxy route for content media with type based on fileType
              // For images: type=media, for videos: type=media (actual video file)
              const cacheBuster = newRefreshKey > 0 ? `&_t=${newRefreshKey}` : ''
              mediaUrl = `/api/content-media?contentId=${contentId}&type=${mediaType}${cacheBuster}`
            } else if (item.mediaUrl) {
              // Fallback: convert relative URLs to absolute
              if (item.mediaUrl.startsWith('/') && !item.mediaUrl.startsWith('data:')) {
                mediaUrl = `${BASE_API_URL}${item.mediaUrl}`
              } else {
                mediaUrl = item.mediaUrl
              }
            }
            
            // For thumbnails: 
            // - For images: use mediaUrl as thumbnail (same as media)
            // - For videos: thumbnailUrl will be extracted from media API response (Cloudflare provides it)
            //   We'll fetch it separately and update the post
            let thumbnailUrl = null
            if (contentId) {
              if (isVideo) {
                // For videos: thumbnailUrl will be extracted from media API response
                // Set to null initially, will be populated by fetching media response
                thumbnailUrl = null
              } else {
                // For images: use mediaUrl as thumbnail (same as media)
                const cacheBuster = newRefreshKey > 0 ? `&_t=${newRefreshKey}` : ''
                thumbnailUrl = `/api/content-media?contentId=${contentId}&type=media${cacheBuster}`
              }
            } else if (item.thumbnailUrl) {
              // Fallback: convert relative URLs to absolute
              if (item.thumbnailUrl.startsWith('/') && !item.thumbnailUrl.startsWith('data:')) {
                thumbnailUrl = `${BASE_API_URL}${item.thumbnailUrl}`
              } else {
                thumbnailUrl = item.thumbnailUrl
              }
            } else if (!thumbnailUrl && mediaUrl && !contentId) {
              // If no thumbnailUrl and no contentId, use mediaUrl as fallback (especially for images)
              thumbnailUrl = mediaUrl
            }
            
            // Use canAccess from API - if canAccess is true, content is viewable
            // For videos: if canAccess is true, they're viewable (no lock needed)
            // For images: use canAccess to determine if lock should be shown
            const canAccess = item.canAccess !== undefined ? item.canAccess : true
            const isBlurred = item.isBlurred || false
            
            return {
              id: item.id || item.contentId,
              type: isVideo ? 'video' : (isImage ? 'image' : 'image'), // Default to image if unknown
              thumbnailUrl: thumbnailUrl,
              mediaUrl: mediaUrl,
              canAccess: canAccess,
              isBlurred: isBlurred,
              blurReason: item.blurReason || null,
              isLocked: !canAccess || isBlurred, // Lock if cannot access or is blurred
              visibilityFor: item.visibilityFor || 'public',
              likes: item.likesCount || 0,
              views: item.viewsCount || 0,
              comments: item.commentCount || 0,
              shares: item.sharesCount || 0,
              title: item.title || '',
              description: item.description || '',
              createdAt: item.createdAt || item.createdAtAgo || '',
              priceCrypto: item.priceCrypto || null,
              priceInUsd: item.priceInUsd || null,
              currency: item.currency || null,
              isLiked: item.isLiked || false,
              creator: item.creator || null,
            }
          })
          
          setPosts(mappedPosts)
          
          // Fetch thumbnailUrl from media API response for video posts
          // This extracts thumbnailUrl from Cloudflare Stream response instead of making separate thumbnail API call
          const videoPosts = mappedPosts.filter(post => post.type === 'video' && post.mediaUrl && post.id)
          if (videoPosts.length > 0) {
            const fetchThumbnails = async () => {
              const updatedPosts = await Promise.all(
                mappedPosts.map(async (post) => {
                  // Only fetch thumbnail for videos that don't have one yet
                  if (post.type === 'video' && post.mediaUrl && !post.thumbnailUrl) {
                    try {
                      // Fetch the media API response as JSON to get thumbnailUrl
                      // This uses the same token security system (proxy, get token first, then get content)
                      const response = await fetch(post.mediaUrl, {
                        method: 'GET',
                        headers: {
                          'Accept': 'application/json',
                        },
                      })
                      
                      if (response.ok) {
                        const contentType = response.headers.get('content-type') || ''
                        // Check if response is JSON (Cloudflare Stream)
                        if (contentType.includes('application/json')) {
                          const data = await response.json()
                          // Extract thumbnailUrl from Cloudflare Stream response
                          if (data.thumbnailUrl) {
                            return { ...post, thumbnailUrl: data.thumbnailUrl }
                          }
                        }
                      }
                    } catch (error) {
                      console.error('Error fetching thumbnail from media API for post:', post.id, error)
                    }
                  }
                  return post
                })
              )
              setPosts(updatedPosts)
            }
            fetchThumbnails()
          }
        } catch (error) {
          console.error('Error refreshing content after PPV purchase:', error)
          toast.error('Failed to refresh content after purchase')
        } finally {
          setContentLoading(false)
        }
      }
      
      await fetchCreatorContent()
      
      // Invalidate subscriptions feed cache to ensure newly purchased content appears
      await queryClient.invalidateQueries({ queryKey: ["subscriptions", "feed"] })
      
      toast.success('Content purchased successfully!')
      
      setTimeout(() => {
        setShowPPVPaymentModal(false)
        setShowPPVPaymentConfirmation(false)
        setIsProcessingPPVPayment(false)
        setSelectedPPVContent(null)
        // Redirect to subscriptions page (same as mobile)
        router.push('/fan/dashboard/subscriptions')
      }, 2500)
    } catch (error) {
      console.error('Error handling PPV purchase success:', error)
      toast.error('Failed to refresh content')
    }
  }

  // Handle PPV payment modal close
  const handlePPVModalClose = (open) => {
    if (!open) {
      setShowPPVPaymentModal(false)
      setShowPPVPaymentConfirmation(false)
      setIsProcessingPPVPayment(false)
      setSelectedPPVContent(null)
    }
  }

  const handleFollowClick = async () => {
    if (!creatorId) {
      toast.error('Creator ID is required to follow')
      return
    }

    setIsFollowingLoading(true)

    try {
      if (isFollowing) {
        // Unfollow: DELETE /follow/:creatorId
        await api.unfollowCreator(Number(creatorId))
        setIsFollowing(false)
        // Update creator state
        setCreator(prev => ({
          ...prev,
          isFollowed: false
        }))
        toast.success(`Unfollowed ${creator?.name || 'creator'}`)
      } else {
        // Follow: POST /follow/:creatorId
        await api.followCreator(Number(creatorId))
        setIsFollowing(true)
        // Update creator state
        setCreator(prev => ({
          ...prev,
          isFollowed: true
        }))
        toast.success(`Following ${creator?.name || 'creator'}`)
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to follow creator'
      
      // Handle specific error cases
      if (error.response?.status === 409) {
        // Already following - update state to reflect reality
        setIsFollowing(true)
        setCreator(prev => ({
          ...prev,
          isFollowed: true
        }))
        toast.error('You are already following this creator')
      } else if (error.response?.status === 404) {
        // Not following when trying to unfollow - update state
        if (isFollowing) {
          setIsFollowing(false)
          setCreator(prev => ({
            ...prev,
            isFollowed: false
          }))
        }
        toast.error(errorMessage)
      } else {
        toast.error(errorMessage)
      }
    } finally {
      setIsFollowingLoading(false)
    }
  }

  // Logout handler
  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await api.logout()
    } catch (error) {
      // Continue with client-side cleanup
    } finally {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("userRole")
      }
      router.replace("/")
      setLoggingOut(false)
    }
  }

  if (loading) {
    return (
      <div className="page-wrapper">
        <FloatingBubbles variant="background" className="fixed inset-0 z-0" />
        <Suspense fallback={<ProfileSkeleton />}>
          <ProfileSkeleton />
        </Suspense>
      </div>
    )
  }

  if (!creator) {
    return (
      <div className="page-wrapper flex items-center justify-center">
        <p className="text-white/60">Creator not found</p>
      </div>
    )
  }

  return (
    <div className="page-wrapper">
      {/* Background floating bubbles */}
      <FloatingBubbles
        variant="background"
        className="fixed inset-0 z-0"
      />

      {/* Cover Image */}
      <div className="relative h-40 sm:h-48 md:h-64 bg-white/5 overflow-hidden">
        {/* Back Button - Positioned over cover image */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="absolute top-3 left-4 sm:top-4 sm:left-6 z-50"
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="h-9 w-9 sm:h-10 sm:w-10 text-white hover:bg-white/10 rounded-full bg-black/20 backdrop-blur-xl border border-white/10 shadow-lg hover:border-purple-400/40 transition-all"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
        </motion.div>
        <Suspense fallback={<ImageSkeleton className="w-full h-full" aspectRatio="" />}>
          <ProgressiveImage
            src={creator.coverImage}
            alt={`${creator.name} cover`}
            fill
            sizes="100vw"
            className="w-full h-full object-cover"
            unoptimized
          />
        </Suspense>
        <div className="absolute inset-0 bg-linear-to-t from-slate-900 via-slate-900/50 to-transparent" />
      </div>

      {/* Profile Info */}
      <div className="container mx-auto px-4 sm:px-6 relative pb-20 sm:pb-8 md:pb-8">
        <div className="relative">
          <Suspense fallback={<div className="h-20 w-20 sm:h-24 sm:w-24 md:h-32 md:w-32 -mt-10 sm:-mt-12 md:-mt-16 rounded-full bg-white/10 animate-pulse" />}>
            <Avatar className="h-20 w-20 sm:h-24 sm:w-24 md:h-32 md:w-32 -mt-10 sm:-mt-12 md:-mt-16 border-2 sm:border-4 border-slate-900 ring-2 sm:ring-4 ring-purple-500/30 bg-purple-500/20">
              <AvatarImage 
                src={creatorId ? `/api/profile-image?userId=${creatorId}` : creator.avatar} 
                alt={creator.name}
                onError={(e) => {
                  e.target.style.display = 'none'
                }}
              />
              <AvatarFallback className="text-xl sm:text-2xl md:text-4xl bg-purple-500/40 text-white font-bold">
                {creator.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </Suspense>
        </div>

        <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="space-y-1.5 sm:space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">{creator.name}</h2>
              <p className="text-sm sm:text-base text-white/60">{creator.username}</p>
              {creator.bio && (
                <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-2xl mt-2">{creator.bio}</p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
              {/* Subscribe Button */}
              <Button 
                size="lg" 
                onClick={handleSubscribeClick}
                disabled={isSubscribing}
                className={`w-full sm:w-auto font-semibold text-sm sm:text-base ${
                  creator.isSubscribed 
                    ? "bg-white/10 hover:bg-white/20 text-white border border-white/20" 
                    : "bg-linear-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                }`}
              >
                {isSubscribing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Heart className={`w-4 h-4 mr-2 ${creator.isSubscribed ? "fill-pink-500 text-pink-500" : ""}`} />
                    {creator.isSubscribed ? "Subscribed" : "Subscribe"}
                  </>
                )}
              </Button>
              
              {/* Follow Button */}
              <Button 
                onClick={handleFollowClick}
                disabled={isFollowingLoading}
                className="w-full sm:w-auto sm:min-w-[44px] bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  height: '44px',
                  padding: '0 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {isFollowingLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    <span className="hidden sm:inline">Processing...</span>
                  </>
                ) : isFollowing ? (
                  <>
                    <Check className="w-4 h-4 sm:mr-2" />
                    <span className="hidden sm:inline">Following</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 sm:mr-2" />
                    <span className="hidden sm:inline">Follow</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm pt-1">
            <div>
              <span className="font-bold text-white">{creator.subscribers.toLocaleString()}</span>
              <span className="text-white/60 ml-1">Subscribers</span>
            </div>
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="all" className="mt-6 sm:mt-8">
          <TabsList className="w-full justify-start border-b border-white/10 rounded-none bg-transparent h-auto p-0 gap-0 sm:gap-1 overflow-x-auto scrollbar-hide">
            <TabsTrigger
              value="all"
              className="rounded-t-lg px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-white/60 data-[state=active]:text-white data-[state=active]:bg-white/5 data-[state=active]:border-b-2 data-[state=active]:border-purple-500 transition-all hover:text-white/80 whitespace-nowrap flex-shrink-0"
            >
              <Grid className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
              All Posts
            </TabsTrigger>
            <TabsTrigger
              value="images"
              className="rounded-t-lg px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-white/60 data-[state=active]:text-white data-[state=active]:bg-white/5 data-[state=active]:border-b-2 data-[state=active]:border-purple-500 transition-all hover:text-white/80 whitespace-nowrap flex-shrink-0"
            >
              <ImageIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
              Images
            </TabsTrigger>
            <TabsTrigger
              value="videos"
              className="rounded-t-lg px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-white/60 data-[state=active]:text-white data-[state=active]:bg-white/5 data-[state=active]:border-b-2 data-[state=active]:border-purple-500 transition-all hover:text-white/80 whitespace-nowrap flex-shrink-0"
            >
              <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
              Videos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-4 sm:mt-6">
            <Suspense fallback={
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <ImageSkeleton key={i} className="aspect-square" />
                ))}
              </div>
            }>
              {contentLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <ImageSkeleton key={i} className="aspect-square" />
                  ))}
                </div>
              ) : posts.length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <p className="text-white/60">No content available</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
                  {posts.map((post) => (
                <Card
                  key={post.id}
                  className="relative aspect-square overflow-hidden group cursor-pointer bg-white/5 border-white/10 hover:bg-white/10 hover:shadow-[0_20px_40px_rgba(168,85,247,0.3)] transition-all p-0"
                  onClick={() => {
                    // Handle PPV content click
                    if (post.visibilityFor === "ppv" && !post.canAccess) {
                      handlePPVClick(post)
                      return
                    }
                    // Open media modal for both images and videos if user has access
                    if (post.canAccess && !post.isLocked) {
                      setSelectedVideo(post)
                      setIsVideoModalOpen(true)
                    }
                  }}
                >
                  {(post.thumbnailUrl || (post.type === "image" && post.mediaUrl)) ? (
                    <Suspense fallback={<ImageSkeleton className="w-full h-full" aspectRatio="" />}>
                      <div className="absolute inset-0 w-full h-full bg-black/20 flex items-center justify-center">
                        <ProgressiveImage
                          src={post.thumbnailUrl || post.mediaUrl}
                          alt={post.title || "Post"}
                          fill
                          sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          className={`w-full h-full object-contain object-center ${post.visibilityFor === "ppv" && !post.canAccess ? 'blur-3xl' : ''}`}
                          blurDataURL={post.thumbnailUrl}
                          unoptimized
                        />
                      </div>
                    </Suspense>
                  ) : (
                    <div className="absolute inset-0 w-full h-full bg-linear-to-br from-purple-600 via-pink-500 to-purple-600 flex items-center justify-center">
                      {post.type === "video" ? (
                        <Play className="h-12 w-12 text-white/50" />
                      ) : (
                        <ImageIcon className="h-12 w-12 text-white/50" />
                      )}
                    </div>
                  )}
                  {/* Video Play Icon - Highlighted with gradient (show for all videos, including locked PPV) */}
                  {post.type === "video" && (
                    <div className="absolute top-2 right-2 z-30 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full p-1 sm:p-1.5 shadow-lg shadow-purple-500/50 backdrop-blur-sm border border-purple-400/50">
                      <Play className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-white fill-white" />
                    </div>
                  )}
                  {/* PPV Click Overlay */}
                  {post.visibilityFor === "ppv" && !post.canAccess && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="absolute inset-0 flex items-center justify-center pt-8 sm:pt-0 z-20 cursor-pointer bg-black/60 backdrop-blur-sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handlePPVClick(post)
                      }}
                    >
                      <motion.div
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="text-center space-y-1.5 sm:space-y-3 px-2"
                      >
                        <div className="relative mx-auto">
                          <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full blur-lg sm:blur-xl opacity-45" />
                          <div className="relative w-8 h-8 sm:w-16 sm:h-16 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-purple-500/50 mx-auto">
                            <DollarSign className="h-3.5 w-3.5 sm:h-8 sm:w-8 text-white" />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-white font-bold text-xs sm:text-lg tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">Pay Per View</p>
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-base sm:text-2xl font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">${post.priceInUsd ? (typeof post.priceInUsd === 'number' ? post.priceInUsd.toFixed(2) : parseFloat(post.priceInUsd || 0).toFixed(2)) : '0.00'}</span>
                          </div>
                          <div className="flex items-center justify-center gap-2 text-white/90 text-[9px] sm:text-xs drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                            <Lock className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                            <span>Click to unlock</span>
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                  {/* Show lock only for images that cannot be accessed (non-PPV)
                      Videos are viewable for subscribers (canAccess: true), so no lock overlay */}
                  {post.isLocked && post.type === "image" && !post.canAccess && post.visibilityFor !== "ppv" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                      <div className="text-center space-y-2">
                        <Lock className="h-8 w-8 text-white mx-auto" />
                        <p className="text-white text-sm font-medium">{post.blurReason || "Subscribe to unlock"}</p>
                      </div>
                    </div>
                  )}
                  {/* Top Badge - Visibility (Public/Subscription/PPV - always show for PPV) */}
                  {(post.visibilityFor !== "ppv" || post.visibilityFor === "ppv") && (
                    <div className="absolute top-2 left-2 z-30">
                      {/* Visibility Badge */}
                      <Badge className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 font-semibold backdrop-blur-xl border shadow-lg ${
                        post.visibilityFor === "ppv"
                          ? "bg-blue-500/30 text-white border-blue-400/50"
                          : (post.visibilityFor === "subscription" || post.visibilityFor === "subscribers")
                          ? "bg-yellow-500/30 text-white border-yellow-400/50"
                          : "bg-green-500/30 text-white border-green-400/50"
                      }`}>
                        {post.visibilityFor === "ppv" ? (
                          <div className="flex items-center gap-1">
                            {/* Show DollarSign icon for paid PPV (canAccess: true) */}
                            {post.canAccess && (
                              <DollarSign className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                            )}
                            {/* Show price for locked PPV, just "Pay Per View" for unlocked */}
                            {!post.canAccess && post.priceInUsd ? (
                              <>
                                <span>${typeof post.priceInUsd === 'number' ? post.priceInUsd.toFixed(2) : parseFloat(post.priceInUsd || 0).toFixed(2)}</span>
                                <span>Pay Per View</span>
                              </>
                            ) : (
                              <span>Pay Per View</span>
                            )}
                            {/* Show video icon for PPV videos (only when unlocked) */}
                            {post.type === "video" && post.canAccess && (
                              <Play className="h-2 w-2 sm:h-2.5 sm:w-2.5 fill-white ml-0.5" />
                            )}
                          </div>
                        ) : (post.visibilityFor === "subscription" || post.visibilityFor === "subscribers") ? (
                          <div className="flex items-center gap-1">
                            <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-yellow-400 text-yellow-400" />
                            <span>Subscription</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <Eye className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                            <span>Public</span>
                          </div>
                        )}
                      </Badge>
                    </div>
                  )}
                  
                  {/* Video Play Icon - Highlighted with gradient (show for all videos, including locked PPV) */}
                  {post.type === "video" && (
                    <div className="absolute top-2 right-2 z-30 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full p-1 sm:p-1.5 shadow-lg shadow-purple-500/50 backdrop-blur-sm border border-purple-400/50">
                      <Play className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-white fill-white" />
                    </div>
                  )}
                  
                  {/* Title, Description and Stats Overlay */}
                  <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/60 to-transparent flex flex-col justify-end p-2 sm:p-3">
                    {/* Title */}
                    {post.title && (
                      <h3 className="text-white font-semibold text-xs sm:text-sm mb-1 line-clamp-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                        {post.title}
                      </h3>
                    )}
                    {/* Description */}
                    {post.description && (
                      <p className="text-white/90 text-[10px] sm:text-xs mb-2 line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                        {post.description}
                      </p>
                    )}
                    {/* Views and Likes Count - Show views only for videos */}
                    <div className="flex items-center gap-3 sm:gap-4 text-white text-[10px] sm:text-sm font-medium">
                      {/* Show view icon only for videos */}
                      {post.type === "video" && (
                        <span className="flex items-center gap-1 sm:gap-1.5">
                          <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                          {post.views?.toLocaleString() || 0}
                        </span>
                      )}
                      <span className="flex items-center gap-1 sm:gap-1.5">
                        <Heart className="h-3 w-3 sm:h-4 sm:w-4" />
                        {post.likes?.toLocaleString() || 0}
                      </span>
                    </div>
                  </div>
                </Card>
                ))}
                </div>
              )}
            </Suspense>
          </TabsContent>

          <TabsContent value="images" className="mt-4 sm:mt-6">
            <Suspense fallback={
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <ImageSkeleton key={i} className="aspect-square" />
                ))}
              </div>
            }>
              {contentLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <ImageSkeleton key={i} className="aspect-square" />
                  ))}
                </div>
              ) : posts.filter((p) => p.type === "image").length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <p className="text-white/60">No images available</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
                  {posts
                    .filter((p) => p.type === "image")
                    .map((post) => (
                  <Card
                    key={post.id}
                    className="relative aspect-square overflow-hidden group cursor-pointer bg-white/5 border-white/10 hover:bg-white/10 hover:shadow-[0_20px_40px_rgba(168,85,247,0.3)] transition-all p-0"
                    onClick={() => {
                      // Handle PPV content click
                      if (post.visibilityFor === "ppv" && !post.canAccess) {
                        handlePPVClick(post)
                        return
                      }
                      // Open media modal for both images and videos if user has access
                      if (post.canAccess && !post.isLocked) {
                        setSelectedVideo(post)
                        setIsVideoModalOpen(true)
                      }
                    }}
                  >
                  {(post.thumbnailUrl || (post.type === "image" && post.mediaUrl)) ? (
                      <Suspense fallback={<ImageSkeleton className="w-full h-full" aspectRatio="" />}>
                        <div className="absolute inset-0 w-full h-full bg-black/20 flex items-center justify-center">
                          <ProgressiveImage
                            src={post.thumbnailUrl || post.mediaUrl}
                            alt={post.title || "Post"}
                            fill
                            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            className={`w-full h-full object-contain object-center ${post.visibilityFor === "ppv" && !post.canAccess ? 'blur-3xl' : ''}`}
                            blurDataURL={post.thumbnailUrl}
                            unoptimized
                          />
                        </div>
                      </Suspense>
                    ) : (
                      <div className="absolute inset-0 w-full h-full bg-linear-to-br from-purple-600 via-pink-500 to-purple-600 flex items-center justify-center">
                        <ImageIcon className="h-12 w-12 text-white/50" />
                      </div>
                    )}
                    {/* PPV Click Overlay */}
                    {post.visibilityFor === "ppv" && !post.canAccess && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      className="absolute inset-0 flex items-center justify-center pt-8 sm:pt-0 z-20 cursor-pointer bg-black/60 backdrop-blur-sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          handlePPVClick(post)
                        }}
                      >
                        <motion.div
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        className="text-center space-y-1.5 sm:space-y-3 px-2"
                        >
                          <div className="relative mx-auto">
                          <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full blur-lg sm:blur-xl opacity-45" />
                          <div className="relative w-8 h-8 sm:w-16 sm:h-16 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-purple-500/50 mx-auto">
                            <DollarSign className="h-3.5 w-3.5 sm:h-8 sm:w-8 text-white" />
                            </div>
                          </div>
                          <div className="space-y-1">
                          <p className="text-white font-bold text-xs sm:text-lg tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">Pay Per View</p>
                            <div className="flex items-center justify-center gap-2">
                            <span className="text-base sm:text-2xl font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">${post.priceInUsd ? (typeof post.priceInUsd === 'number' ? post.priceInUsd.toFixed(2) : parseFloat(post.priceInUsd || 0).toFixed(2)) : '0.00'}</span>
                            </div>
                          <div className="flex items-center justify-center gap-2 text-white/90 text-[9px] sm:text-xs drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                            <Lock className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                              <span>Click to unlock</span>
                            </div>
                          </div>
                        </motion.div>
                      </motion.div>
                    )}
                  {/* Top Badge - Visibility (Public/Subscription/PPV - always show for PPV) */}
                  {(post.visibilityFor !== "ppv" || post.visibilityFor === "ppv") && (
                    <div className="absolute top-2 left-2 z-30">
                      {/* Visibility Badge */}
                      <Badge className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 font-semibold backdrop-blur-xl border shadow-lg ${
                        post.visibilityFor === "ppv"
                          ? "bg-blue-500/30 text-white border-blue-400/50"
                          : (post.visibilityFor === "subscription" || post.visibilityFor === "subscribers")
                          ? "bg-yellow-500/30 text-white border-yellow-400/50"
                          : "bg-green-500/30 text-white border-green-400/50"
                      }`}>
                        {post.visibilityFor === "ppv" ? (
                          <div className="flex items-center gap-1">
                            {/* Show DollarSign icon for paid PPV (canAccess: true) */}
                            {post.canAccess && (
                              <DollarSign className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                            )}
                            {/* Show price for locked PPV, just "Pay Per View" for unlocked */}
                            {!post.canAccess && post.priceInUsd ? (
                              <>
                                <span>${typeof post.priceInUsd === 'number' ? post.priceInUsd.toFixed(2) : parseFloat(post.priceInUsd || 0).toFixed(2)}</span>
                                <span>Pay Per View</span>
                              </>
                            ) : (
                              <span>Pay Per View</span>
                            )}
                            {/* Show video icon for PPV videos (only when unlocked) */}
                            {post.type === "video" && post.canAccess && (
                              <Play className="h-2 w-2 sm:h-2.5 sm:w-2.5 fill-white ml-0.5" />
                            )}
                          </div>
                        ) : (post.visibilityFor === "subscription" || post.visibilityFor === "subscribers") ? (
                          <div className="flex items-center gap-1">
                            <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-yellow-400 text-yellow-400" />
                            <span>Subscription</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <Eye className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                            <span>Public</span>
                          </div>
                        )}
                      </Badge>
                    </div>
                  )}
                    
                    {/* For images: show lock only if cannot access (non-PPV) */}
                    {post.isLocked && post.type === "image" && !post.canAccess && post.visibilityFor !== "ppv" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                        <div className="text-center space-y-2">
                          <Lock className="h-8 w-8 text-white mx-auto" />
                          <p className="text-white text-sm font-medium">{post.blurReason || "Subscribe to unlock"}</p>
                        </div>
                      </div>
                    )}
                    
                    {/* Title, Description and Stats Overlay */}
                    <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/60 to-transparent flex flex-col justify-end p-2 sm:p-3">
                      {/* Title */}
                      {post.title && (
                        <h3 className="text-white font-semibold text-xs sm:text-sm mb-1 line-clamp-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                          {post.title}
                        </h3>
                      )}
                      {/* Description */}
                      {post.description && (
                        <p className="text-white/90 text-[10px] sm:text-xs mb-2 line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                          {post.description}
                        </p>
                      )}
                      {/* Likes Count */}
                      <div className="flex items-center gap-3 sm:gap-4 text-white text-[10px] sm:text-sm font-medium">
                        <span className="flex items-center gap-1 sm:gap-1.5">
                          <Heart className="h-3 w-3 sm:h-4 sm:w-4" />
                          {post.likes?.toLocaleString() || 0}
                        </span>
                      </div>
                    </div>
                    </Card>
                  ))}
                </div>
              )}
            </Suspense>
          </TabsContent>

          <TabsContent value="videos" className="mt-4 sm:mt-6">
            <Suspense fallback={
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <ImageSkeleton key={i} className="aspect-square" />
                ))}
              </div>
            }>
              {contentLoading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <ImageSkeleton key={i} className="aspect-square" />
                  ))}
                </div>
              ) : posts.filter((p) => p.type === "video").length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <p className="text-white/60">No videos available</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
                  {posts
                    .filter((p) => p.type === "video")
                    .map((post) => (
                  <Card
                    key={post.id}
                    className="relative aspect-square overflow-hidden group cursor-pointer bg-white/5 border-white/10 hover:bg-white/10 hover:shadow-[0_20px_40px_rgba(168,85,247,0.3)] transition-all p-0"
                    onClick={() => {
                      // Handle PPV content click
                      if (post.visibilityFor === "ppv" && !post.canAccess) {
                        handlePPVClick(post)
                        return
                      }
                      // Open video modal if user has access
                      if (post.canAccess && !post.isLocked) {
                        setSelectedVideo(post)
                        setIsVideoModalOpen(true)
                      }
                    }}
                  >
                    {post.thumbnailUrl ? (
                      <Suspense fallback={<ImageSkeleton className="w-full h-full" aspectRatio="" />}>
                        <div className="absolute inset-0 w-full h-full bg-black/20 flex items-center justify-center">
                          <ProgressiveImage
                            src={post.thumbnailUrl}
                            alt={post.title || "Post"}
                            fill
                            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            className={`w-full h-full object-contain object-center ${post.visibilityFor === "ppv" && !post.canAccess ? 'blur-3xl' : ''}`}
                            blurDataURL={post.thumbnailUrl}
                            unoptimized
                          />
                        </div>
                      </Suspense>
                    ) : (
                      <div className="absolute inset-0 w-full h-full bg-linear-to-br from-purple-600 via-pink-500 to-purple-600 flex items-center justify-center">
                        <Play className="h-12 w-12 text-white/50" />
                      </div>
                    )}
                  {/* Top Badge - Visibility (Public/Subscription/PPV - always show for PPV) */}
                  {(post.visibilityFor !== "ppv" || post.visibilityFor === "ppv") && (
                    <div className="absolute top-2 left-2 z-30">
                      {/* Visibility Badge */}
                      <Badge className={`text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 font-semibold backdrop-blur-xl border shadow-lg ${
                        post.visibilityFor === "ppv"
                          ? "bg-blue-500/30 text-white border-blue-400/50"
                          : (post.visibilityFor === "subscription" || post.visibilityFor === "subscribers")
                          ? "bg-yellow-500/30 text-white border-yellow-400/50"
                          : "bg-green-500/30 text-white border-green-400/50"
                      }`}>
                        {post.visibilityFor === "ppv" ? (
                          <div className="flex items-center gap-1">
                            {/* Show DollarSign icon for paid PPV (canAccess: true) */}
                            {post.canAccess && (
                              <DollarSign className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                            )}
                            {/* Show price for locked PPV, just "Pay Per View" for unlocked */}
                            {!post.canAccess && post.priceInUsd ? (
                              <>
                                <span>${typeof post.priceInUsd === 'number' ? post.priceInUsd.toFixed(2) : parseFloat(post.priceInUsd || 0).toFixed(2)}</span>
                                <span>Pay Per View</span>
                              </>
                            ) : (
                              <span>Pay Per View</span>
                            )}
                            {/* Show video icon for PPV videos (only when unlocked) */}
                            {post.type === "video" && post.canAccess && (
                              <Play className="h-2 w-2 sm:h-2.5 sm:w-2.5 fill-white ml-0.5" />
                            )}
                          </div>
                        ) : (post.visibilityFor === "subscription" || post.visibilityFor === "subscribers") ? (
                          <div className="flex items-center gap-1">
                            <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-yellow-400 text-yellow-400" />
                            <span>Subscription</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <Eye className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                            <span>Public</span>
                          </div>
                        )}
                      </Badge>
                    </div>
                  )}
                    
                    {/* Video Play Icon - Highlighted with gradient (show for all videos, including locked PPV) */}
                    {post.type === "video" && (
                      <div className="absolute top-2 right-2 z-30 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full p-1.5 sm:p-2 shadow-lg shadow-purple-500/50 backdrop-blur-sm border border-purple-400/50">
                        <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white fill-white" />
                      </div>
                    )}
                    
                    {/* PPV Click Overlay */}
                    {post.visibilityFor === "ppv" && !post.canAccess && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      className="absolute inset-0 flex items-center justify-center pt-8 sm:pt-0 z-20 cursor-pointer bg-black/60 backdrop-blur-sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          handlePPVClick(post)
                        }}
                      >
                        <motion.div
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        className="text-center space-y-1.5 sm:space-y-3 px-2"
                        >
                          <div className="relative mx-auto">
                          <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full blur-lg sm:blur-xl opacity-45" />
                          <div className="relative w-8 h-8 sm:w-16 sm:h-16 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-purple-500/50 mx-auto">
                            <DollarSign className="h-3.5 w-3.5 sm:h-8 sm:w-8 text-white" />
                            </div>
                          </div>
                          <div className="space-y-1">
                          <p className="text-white font-bold text-xs sm:text-lg tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">Pay Per View</p>
                            <div className="flex items-center justify-center gap-2">
                            <span className="text-base sm:text-2xl font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">${post.priceInUsd ? (typeof post.priceInUsd === 'number' ? post.priceInUsd.toFixed(2) : parseFloat(post.priceInUsd || 0).toFixed(2)) : '0.00'}</span>
                            </div>
                          <div className="flex items-center justify-center gap-2 text-white/90 text-[9px] sm:text-xs drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                            <Lock className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                              <span>Click to unlock</span>
                            </div>
                          </div>
                        </motion.div>
                      </motion.div>
                    )}
                    {/* Videos are viewable for subscribers (canAccess: true), so no lock overlay */}
                    
                    {/* Title, Description and Stats Overlay */}
                    <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/60 to-transparent flex flex-col justify-end p-2 sm:p-3">
                      {/* Title */}
                      {post.title && (
                        <h3 className="text-white font-semibold text-xs sm:text-sm mb-1 line-clamp-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                          {post.title}
                        </h3>
                      )}
                      {/* Description */}
                      {post.description && (
                        <p className="text-white/90 text-[10px] sm:text-xs mb-2 line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                          {post.description}
                        </p>
                      )}
                      {/* Views and Likes Count */}
                      <div className="flex items-center gap-3 sm:gap-4 text-white text-[10px] sm:text-sm font-medium">
                        <span className="flex items-center gap-1 sm:gap-1.5">
                          <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                          {post.views?.toLocaleString() || 0}
                        </span>
                        <span className="flex items-center gap-1 sm:gap-1.5">
                          <Heart className="h-3 w-3 sm:h-4 sm:w-4" />
                          {post.likes?.toLocaleString() || 0}
                        </span>
                      </div>
                    </div>
                  </Card>
                  ))}
                </div>
              )}
            </Suspense>
          </TabsContent>
        </Tabs>
      </div>

      {/* Slim, Elegant Subscription Tier Modal - Matching TrendingCreatorCard style */}
      <Dialog open={showTierModal} onOpenChange={setShowTierModal}>
        <DialogContent 
          showCloseButton={false}
          className={`bg-white border-gray-200 shadow-[0_20px_60px_rgba(0,0,0,0.15)] rounded-2xl max-h-[90vh] overflow-hidden p-0 text-slate-900 flex flex-col ${
            tiers.length === 1 
              ? 'w-full max-w-md sm:max-w-lg' 
              : 'w-[99vw] max-w-[99vw] sm:min-w-[1200px]'
          }`}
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
              Get instant access to premium features and exclusive content from {creator?.name || 'this creator'}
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
                  const isPopular = index === Math.floor(tiers.length / 2)
                  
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
                          <span className="bg-linear-to-r from-purple-500 to-pink-500 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-md">
                            Popular
                          </span>
                        </div>
                      )}

                      {/* Compact Tier Card - Fixed Height */}
                      <div
                        className={`h-[280px] sm:h-[300px] flex flex-col p-5 sm:p-6 rounded-xl border transition-all duration-200 ${
                          isPopular
                            ? 'border-purple-300 bg-linear-to-br from-purple-50 to-pink-50 shadow-md hover:shadow-lg scale-105 sm:scale-105'
                            : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                        }`}
                      >
                        {/* Tier Name & Price */}
                        <div className="mb-4 flex-shrink-0">
                          <h3 className={`text-lg sm:text-xl font-bold text-slate-900 mb-1`}>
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
                          onClick={() => handleSubscribe(tier.id)}
                          disabled={isSubscribing}
                          className={`w-full py-2.5 px-4 rounded-lg font-semibold text-sm sm:text-base transition-all duration-200 flex items-center justify-center gap-2 ${
                            isPopular
                              ? 'bg-linear-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-md hover:shadow-lg hover:scale-[1.02]'
                              : 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm hover:shadow-md'
                          } disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                          Subscribe Now
                          <ArrowRight className="h-4 w-4" />
                        </button>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Compact Footer */}
          <div className="px-6 sm:px-8 py-4 border-t border-gray-100 bg-gray-50 flex-shrink-0">
            <p className="text-center text-xs sm:text-sm text-gray-500 flex items-center justify-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-orange-500" />
              Secure subscription
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={handlePaymentModalClose}>
        <DialogContent 
          showCloseButton={false}
          className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-md w-full p-0 text-white sm:max-w-md"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 animate-pulse pointer-events-none z-0" />
            
          <div className="relative z-10">
            {paymentSuccess ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="relative p-8"
              >
                <div className="text-center space-y-6">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 flex items-center justify-center mx-auto"
                  >
                    <CheckCircle2 className="h-14 w-14 text-green-400" />
                  </motion.div>
                  
                  <div className="space-y-2">
                    <h3 className="text-2xl font-semibold text-[#E0D4FF]">Subscription Successful!</h3>
                    <p className="text-[#F0E6FF] text-sm">
                      You are now subscribed to {creator?.name || 'creator'}
                    </p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <>
                <DialogHeader className="relative p-6 border-b border-white/10 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-pink-500/10 to-purple-500/0 opacity-50" />
                  
                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="relative shrink-0">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/20">
                          <Crown className="h-6 w-6 text-purple-300" />
                        </div>
                        <div className="absolute inset-0 rounded-full bg-purple-500/30 blur-xl opacity-50" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <DialogTitle className="text-xl font-bold bg-gradient-to-r from-[#E0D4FF] via-white to-[#E0D4FF] bg-clip-text text-transparent">
                          Subscribe to {creator?.name || 'Creator'}
                        </DialogTitle>
                        <DialogDescription className="text-[#D8B4FE] text-xs mt-1 font-medium">
                          {selectedTier?.name || 'Subscription Plan'}
                        </DialogDescription>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowPaymentModal(false)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors shrink-0 group"
                    >
                      <X className="h-5 w-5 text-white/70 group-hover:text-white transition-colors" />
                    </button>
                  </div>
                </DialogHeader>

                <div className="relative p-6 space-y-6">
                  {/* Creator Preview */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative h-32 w-full rounded-xl overflow-hidden border border-white/10 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 backdrop-blur-sm"
                  >
                    {creator?.coverImage ? (
                      <>
                        <Image
                          src={creator.coverImage}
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
                      {creatorId && (
                        <div className="relative w-8 h-8 rounded-full border-2 border-white overflow-hidden">
                          <Image
                            src={`/api/profile-image?userId=${creatorId}`}
                            alt={creator.name}
                            fill
                            className="rounded-full object-cover object-center"
                            style={{ objectPosition: 'center' }}
                            unoptimized
                          />
                        </div>
                      )}
                      <p className="text-white font-semibold text-sm drop-shadow-lg">{creator?.name || 'Creator'}</p>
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
                              You are about to subscribe to {creator?.name || 'creator'} for {selectedTier && (() => {
                                const priceInfo = formatPrice(selectedTier);
                                return priceInfo.isCrypto ? `${priceInfo.amount} ${priceInfo.currency}` : priceInfo.amount;
                              })()}. 
                              This is a subscription that will auto-renew.
                            </p>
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

                  {/* Error Display - Above Payment Method */}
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
                            setPaymentMethodType('wallet');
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
                            setPaymentMethodType('qr');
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
                          <p className="text-[#D8B4FE] text-sm">Generating payment QR code...</p>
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
                          {qrPaymentData && qrPaymentData.qrUrl && (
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
                          )}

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
                      ) : null}
                    </motion.div>
                  )}

                  {/* Wallet Connection Status - Only show when wallet method is selected */}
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
                          <CreditCard className="h-5 w-5 mr-2" />
                          Continue to Payment
                        </Button>
                      ) : (
                        <div className="space-y-3">
                          <Button
                            onClick={handlePaymentConfirm}
                            disabled={isProcessingPayment}
                            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold py-6 rounded-xl transition-all duration-200 shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5 text-base"
                          >
                            {isProcessingPayment ? (
                              <>
                                <Loader2 className="h-5 w-5 animate-spin" />
                                Processing Payment...
                              </>
                            ) : (
                              <>
                                <CreditCard className="h-5 w-5" />
                                Pay {selectedTier && (() => {
                                  const priceInfo = formatPrice(selectedTier);
                                  return priceInfo.isCrypto ? `${priceInfo.amount} ${priceInfo.currency}` : priceInfo.amount;
                                })()}
                              </>
                            )}
                          </Button>
                          <Button
                            onClick={() => setShowPaymentConfirmation(false)}
                            variant="outline"
                            className="w-full bg-white/5 border-2 border-white/10 text-white hover:bg-white/10 hover:border-white/20 py-3 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Progress Indicator */}
                  {isProcessingPayment && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex flex-col items-center gap-3 py-4"
                    >
                      <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
                      <p className="text-[#D8B4FE] text-sm font-medium">Processing your payment...</p>
                      <p className="text-[#D8B4FE] text-xs">Please wait while we confirm your transaction</p>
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
                          // Set payment method to wallet so address displays immediately
                          setUserSelectedPaymentMethod('wallet');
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

      {/* Media Viewer Modal - For both images and videos */}
      <Dialog open={isVideoModalOpen} onOpenChange={setIsVideoModalOpen}>
        <DialogContent className="bg-black/95 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-0 sm:max-w-5xl max-w-[95vw] max-h-[95vh] overflow-hidden">
          {selectedVideo && selectedVideo.canAccess && !selectedVideo.isLocked && (
            <div className="relative w-full h-full">
              {selectedVideo.type === "video" ? (
                <div className="relative w-full bg-black min-h-[400px] flex items-center justify-center">
                  <CloudflareVideoPlayer
                    src={selectedVideo.mediaUrl || selectedVideo.thumbnailUrl}
                    poster={selectedVideo.thumbnailUrl || undefined}
                    className="w-full h-full max-h-[90vh] object-contain"
                    autoPlay={true}
                  />
                </div>
              ) : (
                <div className="relative w-full bg-black min-h-[400px] flex items-center justify-center">
                  <ProgressiveImage
                    src={selectedVideo.mediaUrl || selectedVideo.thumbnailUrl}
                    alt={selectedVideo.title || "Post"}
                    fill
                    sizes="(max-width: 768px) 100vw, 90vw"
                    className="w-full h-full max-h-[90vh] object-contain"
                    blurDataURL={selectedVideo.thumbnailUrl || selectedVideo.mediaUrl}
                    unoptimized
                  />
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* PPV Payment Modal */}
      {selectedPPVContent && (
        <PPVPaymentModal
          open={showPPVPaymentModal}
          onOpenChange={handlePPVModalClose}
          creator={{
            creatorId: creatorId,
            name: creator?.name || 'Creator',
            avatarSrc: creatorId ? `/api/profile-image?userId=${creatorId}` : creator?.avatar,
          }}
          content={selectedPPVContent}
          contentId={selectedPPVContent.id}
          priceInUsd={selectedPPVContent.priceInUsd}
          onPurchaseSuccess={handlePPVPurchaseSuccess}
          onClose={() => handlePPVModalClose(false)}
          onPaymentConfirm={handlePPVPaymentConfirm}
          onPaymentError={() => setIsProcessingPPVPayment(false)}
          onPaymentCancel={() => {
            setShowPPVPaymentConfirmation(false)
            setIsProcessingPPVPayment(false)
          }}
          showPaymentConfirmation={showPPVPaymentConfirmation}
          isProcessingPayment={isProcessingPPVPayment}
        />
      )}
    </div>
  )
}

