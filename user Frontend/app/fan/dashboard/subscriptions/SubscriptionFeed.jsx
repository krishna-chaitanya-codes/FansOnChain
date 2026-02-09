"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense, startTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { HeartAvatar } from "@/components/ui/HeartAvatar";
import { BadgeCheck, Heart, MessageCircle, Eye, Lock, X, DollarSign, Loader2, CheckCircle2, Sparkles, Shield, CreditCard, AlertCircle, ArrowRight } from "lucide-react";
import { BASE_API_URL, API_ROUTES } from "@/lib/api/routes";
import { ChatStyleCommentModal } from "@/components/comments/ChatStyleCommentModal";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { getToken } from "@/lib/utils/auth";
import { io } from "socket.io-client";
import { api } from "@/lib/api/services";
import { useProfileImage } from "@/hooks/useProfileImage";
import { useLikedContentIds } from "@/lib/hooks/useLikedContentIds";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProgressiveImage } from "@/components/media/ProgressiveImage";
import { CloudflareVideoPlayer } from "@/components/media/CloudflareVideoPlayer";
import { ImageSkeleton } from "@/components/ui/skeletons";
import { PPVPaymentModal } from "@/components/payment/PPVPaymentModal";
import { useSolana } from "@/features/wallet/solana/providers/SolanaProvider";
import { SOLANA_NETWORK, getSolanaRpcUrl, getSplTokenMint } from "@/lib/config/solana";
import { PublicKey, Connection, LAMPORTS_PER_SOL, Transaction, SystemProgram } from "@solana/web3.js";
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, TOKEN_PROGRAM_ID, createAssociatedTokenAccountInstruction } from "@solana/spl-token";

function SubscriptionFeed({ feedItem, onContentUpdate }) {
  if (!feedItem) return null;

  const [showComments, setShowComments] = useState(false);
  const [likesCount, setLikesCount] = useState(feedItem.likesCount || 0);
  const [isLiked, setIsLiked] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [commentCount, setCommentCount] = useState(feedItem.commentCount || 0);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);
  const [purchaseError, setPurchaseError] = useState(null);
  const [canAccess, setCanAccess] = useState(feedItem.canAccess || false);
  const [isBlurred, setIsBlurred] = useState(feedItem.isBlurred && !feedItem.canAccess);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [showPaymentConfirmation, setShowPaymentConfirmation] = useState(false);
  const [selectedToken, setSelectedToken] = useState('SOL');
  const [mediaRefreshKey, setMediaRefreshKey] = useState(0); // Cache-busting key for media after purchase
  const [thumbnailUrlFromMedia, setThumbnailUrlFromMedia] = useState(null); // Thumbnail URL extracted from media API response
  
  // Solana wallet connection
  const { publicKey, walletAddress, isConnected: isSolanaConnected, sendTransaction } = useSolana();
  
  // Solana connection
  const connection = new Connection(getSolanaRpcUrl(), {
    commitment: 'confirmed',
    confirmTransactionInitialTimeout: 60000,
  });
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isMediaViewerOpen, setIsMediaViewerOpen] = useState(false);
  const router = useRouter();
  const socketRef = useRef(null);
  const tokenRef = useRef(null);
  const videoRef = useRef(null);
  const viewRecordedRef = useRef(false);
  const watchedTimeRef = useRef(0);

  const creator = feedItem.creator || {};
  const creatorName = creator.firstName && creator.lastName 
    ? `${creator.firstName} ${creator.lastName}` 
    : creator.username || 'Unknown Creator';
  const creatorHandle = creator.username ? `@${creator.username}` : '@unknown';
  const creatorId = creator.id || feedItem.creatorId || null;
  // Use new profile image endpoint - for creators, pass creatorId
  const creatorAvatar = useProfileImage({ userId: creatorId, fallback: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=140' });
  
  // Get content ID - try different possible property names
  const contentId = feedItem.id || feedItem.contentId || feedItem.postId || null;
  
  // Set auth token in cookie for secure content media access
  useEffect(() => {
    const authToken = typeof window !== 'undefined' 
      ? sessionStorage.getItem('token') 
      : null;
    
    if (authToken && typeof document !== 'undefined') {
      const isSecure = window.location.protocol === 'https:';
      document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
    }
  }, []);

  // Note: Tokens are fetched by /api/content-media route when media is loaded
  // No need to pre-fetch tokens here - React Query will cache them per contentId+type
  
  // Check if this is PPV content that needs payment (defined early for use in callbacks)
  const isPPV = feedItem.visibilityFor === "ppv" && !canAccess;
  
  // Format numbers with K/M suffixes
  const formatNumber = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  // Add style to hide scrollbar for WebKit browsers
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      .dialog-scroll-hide::-webkit-scrollbar {
        display: none;
      }
    `;
    document.head.appendChild(style);
    return () => {
      if (document.head.contains(style)) {
        document.head.removeChild(style);
      }
    };
  }, []);

  // Initialize WebSocket connection for real-time likes
  useEffect(() => {
    const token = getToken();
    if (!token || !contentId) return;

    tokenRef.current = token;

    // Connect to realtime namespace
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || BASE_API_URL || 'http://localhost:3002';
    const socket = io(`${wsUrl}/realtime`, {
      auth: {
        token: token,
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    socketRef.current = socket;

    // Join content room when connected
    socket.on('connect', () => {
      socket.emit('join-content', { contentId: Number(contentId) });
    });

    // Listen for content-liked events
    socket.on('content-liked', (data) => {
      if (data.contentId === Number(contentId) || String(data.contentId) === String(contentId)) {
        startTransition(() => {
          setLikesCount(data.likesCount || 0);
        });
        // Update like status if it's for the current user
        if (data.userId) {
          // You might want to check if this is the current user's like
          // For now, we'll just update the count
        }
      }
    });

    // Listen for comment count updates
    socket.on('comment-count-updated', (data) => {
      if (data.contentId === String(contentId) || Number(data.contentId) === Number(contentId)) {
        startTransition(() => {
          setCommentCount(data.commentCount || 0);
        });
      }
    });

    socket.on('disconnect', () => {
      console.log('❌ WebSocket Disconnected');
    });

    socket.on('connect_error', (error) => {
      console.error('❌ WebSocket Connection Error:', error);
    });

    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.emit('leave-content', { contentId: Number(contentId) });
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [contentId]);

  // Use shared hook for liked content IDs (prevents duplicate API calls)
  const { data: likedContentIds } = useLikedContentIds();

  // Update like status when liked content IDs are loaded
  useEffect(() => {
    if (likedContentIds && contentId) {
      startTransition(() => {
        setIsLiked(likedContentIds.includes(Number(contentId)) || likedContentIds.includes(String(contentId)));
      });
    }
  }, [likedContentIds, contentId]);

  // Handle like button click
  const handleLikeClick = useCallback(async () => {
    if (isLiking || !contentId) return;

    const token = getToken();
    if (!token) {
      console.warn('No token found for like action');
      return;
    }

    setIsLiking(true);

    try {
      const response = await fetch(API_ROUTES.USER_LIKES.LIKE, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contentId: Number(contentId),
          targetType: 'content',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to like content');
      }

      const data = await response.json();
      
      // Update state based on response using startTransition for non-blocking updates
      // Backend returns: { liked: true, likesCount: ... } or { toggled: true, likeStatus: ..., likesCount: ... }
      startTransition(() => {
        if (data.likesCount !== undefined) {
          setLikesCount(data.likesCount);
        }
        if (data.likeStatus !== undefined) {
          setIsLiked(data.likeStatus);
        } else if (data.liked !== undefined) {
          setIsLiked(data.liked);
        } else if (data.toggled !== undefined) {
          // If toggled, the likeStatus should be in the response
          setIsLiked(data.likeStatus !== undefined ? data.likeStatus : !isLiked);
        }
      });
      
      // WebSocket will also update the count in real-time for other users
    } catch (error) {
      console.error('Failed to like content:', error);
      // Revert optimistic update on error
    } finally {
      setIsLiking(false);
    }
  }, [contentId, isLiking, isLiked, likesCount]);

  // Handle video time update for view tracking
  const handleVideoTimeUpdate = useCallback((currentTime, duration) => {
    // Only track views for videos
    if (feedItem.fileType !== 'video') return;
    
    // Only track if user has access to the content
    if (isBlurred || isPPV || !canAccess) return;
    
    // Only track if view hasn't been recorded yet
    if (viewRecordedRef.current) return;
    
    // Track the maximum time reached (handles seeking back/forward)
    // This ensures we count a view if the user has watched at least 5 seconds total
    watchedTimeRef.current = Math.max(watchedTimeRef.current, currentTime);
    
    // If 5 seconds have been watched, record the view
    // This follows common video platform practices (YouTube, etc.)
    if (watchedTimeRef.current >= 5) {
      viewRecordedRef.current = true;
      
      // Call API to add view
      if (contentId) {
        api.addView(contentId).catch((error) => {
          // Silently fail - view tracking shouldn't interrupt user experience
          console.error('Failed to record view:', error);
          // Don't reset flag on error - we don't want to retry and potentially double-count
        });
      }
    }
  }, [feedItem.fileType, feedItem.visibilityFor, isBlurred, canAccess, contentId, isPPV]);

  // Reset view tracking when content changes
  useEffect(() => {
    viewRecordedRef.current = false;
    watchedTimeRef.current = 0;
  }, [contentId]);

  // Handle favorite/follow creator
  const toggleFavorite = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!creatorId) {
      console.warn('No creator ID found');
      return;
    }

    const token = getToken();
    if (!token) {
      console.warn('No token found for favorite action');
      return;
    }

    try {
      // Toggle favorite state optimistically
      setIsFavorited((prev) => !prev);
      
      // API call to follow/unfollow creator
      if (isFavorited) {
        await api.unfollowCreator(creatorId);
        toast.success('Unfollowed creator');
      } else {
        await api.followCreator(creatorId);
        toast.success('Added to favorites!');
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
      // Revert on error
      setIsFavorited((prev) => !prev);
      toast.error('Failed to update favorite');
    }
  }, [creatorId, isFavorited]);

  // Get media URL - use secure proxy route if contentId is available
  const getMediaUrl = () => {
    // Use secure proxy route for content media if contentId is available
    if (contentId) {
      // Determine type based on fileType: media for image, media for video (actual file)
      const fileType = feedItem.fileType?.toLowerCase() || '';
      const isImage = fileType === 'image' || fileType.includes('image');
      const isVideo = fileType === 'video' || fileType.includes('video');
      // For both images and videos, use type=media for the actual media file
      const mediaType = 'media';
      // Add cache-busting parameter after purchase to force token refresh
      const cacheBuster = mediaRefreshKey > 0 ? `&_t=${mediaRefreshKey}` : '';
      return `/api/content-media?contentId=${contentId}&type=${mediaType}${cacheBuster}`;
    }
    
    // Fallback to original URL conversion if no contentId
    if (!feedItem.mediaUrl) {
      console.warn('SubscriptionFeed: No mediaUrl found for feed item', feedItem.id);
      return null;
    }
    try {
      // Use getImageUrl utility to properly convert relative URLs to absolute
      // This handles both relative paths and absolute URLs correctly
      const url = getImageUrl(feedItem.mediaUrl);
      if (!url) {
        console.warn('SubscriptionFeed: getImageUrl returned null for', feedItem.mediaUrl);
        return null;
      }
      return url;
    } catch (error) {
      console.error('SubscriptionFeed: Error converting mediaUrl', error, feedItem.mediaUrl);
      return null;
    }
  };

  // Get thumbnail URL - use thumbnailUrl from media API response for videos, or fallback
  const getThumbnailUrl = () => {
    const fileType = feedItem.fileType?.toLowerCase() || '';
    const isVideo = fileType === 'video' || fileType.includes('video');
    
    // For videos: use thumbnailUrl from media API response (Cloudflare provides it)
    if (isVideo && thumbnailUrlFromMedia) {
      return thumbnailUrlFromMedia;
    }
    
    // For images: use mediaUrl as thumbnail (same as media)
    if (!isVideo && contentId) {
      const cacheBuster = mediaRefreshKey > 0 ? `&_t=${mediaRefreshKey}` : '';
      return `/api/content-media?contentId=${contentId}&type=media${cacheBuster}`;
    }
    
    // Fallback to original URL conversion if no contentId
    try {
      // If thumbnailUrl exists in API response, use it
      if (feedItem.thumbnailUrl) {
        const url = getImageUrl(feedItem.thumbnailUrl);
        if (url) return url;
      }
      // For images: use mediaUrl as thumbnail if no thumbnailUrl
      if (feedItem.mediaUrl && feedItem.fileType === 'image') {
        return getImageUrl(feedItem.mediaUrl);
      }
      return null;
    } catch (error) {
      console.error('SubscriptionFeed: Error converting thumbnailUrl', error);
      return null;
    }
  };

  const mediaUrl = getMediaUrl();
  const thumbnailUrl = getThumbnailUrl();
  
  // Fetch media API response to extract thumbnailUrl for videos (only once, not separate thumbnail call)
  useEffect(() => {
    const fetchThumbnailFromMedia = async () => {
      const fileType = feedItem.fileType?.toLowerCase() || '';
      const isVideo = fileType === 'video' || fileType.includes('video');
      
      // Only fetch for videos with contentId
      if (!isVideo || !contentId || !mediaUrl) {
        setThumbnailUrlFromMedia(null);
        return;
      }
      
      try {
        // Fetch the media API response to get thumbnailUrl
        // This uses the same token security system (proxy, get token first, then get content)
        // We're NOT making a separate thumbnail API call - we're extracting thumbnailUrl from the media response
        const response = await fetch(mediaUrl, {
          method: 'GET',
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
        console.error('Error fetching thumbnail from media API:', error);
        setThumbnailUrlFromMedia(null);
      }
    };
    
    fetchThumbnailFromMedia();
  }, [contentId, mediaUrl, feedItem.fileType, mediaRefreshKey]);
  
  // // Debug logging for media URLs
  // useEffect(() => {
  //   if (feedItem.id) {
  //     console.log('SubscriptionFeed - Feed Item Debug:', {
  //       id: feedItem.id,
  //       title: feedItem.title,
  //       fileType: feedItem.fileType,
  //       originalMediaUrl: feedItem.mediaUrl,
  //       convertedMediaUrl: mediaUrl,
  //       originalThumbnailUrl: feedItem.thumbnailUrl,
  //       convertedThumbnailUrl: thumbnailUrl,
  //       canAccess: feedItem.canAccess,
  //       isBlurred: feedItem.isBlurred,
  //       visibilityFor: feedItem.visibilityFor,
  //       isPPV: feedItem.visibilityFor === "ppv" && !feedItem.canAccess,
  //     });
  //   }
  // }, [feedItem.id, feedItem.mediaUrl, mediaUrl, thumbnailUrl]);
  
  const priceInUsd = feedItem.priceInUsd ? parseFloat(feedItem.priceInUsd) : null;

  // Handle comment button click
  const handleCommentClick = () => {
    if (!contentId) {
      console.warn('No content ID found for comments');
      return;
    }
    setShowComments(true);
  };

  // Handle PPV image click
  const handlePPVClick = () => {
    if (isPPV && priceInUsd) {
      setShowPaymentModal(true);
      setShowConfirmation(false);
      setPurchaseError(null);
    }
  };

  // Handle confirmation step
  const handleConfirmPurchase = () => {
    setShowConfirmation(true);
  };

  // Handle Solana payment for PPV
  const handleSolanaPayment = async (paymentInfo) => {
    if (!publicKey || !(publicKey instanceof PublicKey)) {
      throw new Error('Invalid public key');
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
    };

    // Determine coin type
    let coin = selectedToken || paymentInfo.coin || paymentInfo.currency || 'SOL';
    coin = String(coin).toUpperCase();
    if (coin === 'WSOL') coin = 'SOL';
    if (!['SOL', 'USDT', 'USDC'].includes(coin)) coin = 'SOL';
    
    const isSPLToken = coin === 'USDT' || coin === 'USDC';
    const mintAddress = isSPLToken ? getSplTokenMint(coin) : null;
    const mintPubkey = mintAddress ? new PublicKey(mintAddress) : null;
    
    // Validate addresses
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
    };

    const creatorPubkey = createValidPublicKey(solanaPaymentInfo.creator.walletAddress, 'Creator');
    const adminPubkey = createValidPublicKey(solanaPaymentInfo.admin.walletAddress, 'Admin');
    const agentPubkey = solanaPaymentInfo.agent?.walletAddress 
      ? createValidPublicKey(solanaPaymentInfo.agent.walletAddress, 'Agent')
      : null;

    // Create transaction
    const transaction = new Transaction();
    let totalAmount = 0;

    if (isSPLToken && mintPubkey) {
      // SPL Token transfer
      for (const [recipientType, recipientPubkey, amount] of [
        ['creator', creatorPubkey, solanaPaymentInfo.creator.amountSol],
        ['admin', adminPubkey, solanaPaymentInfo.admin.amountSol],
        ...(agentPubkey ? [['agent', agentPubkey, solanaPaymentInfo.agent.amountSol]] : []),
      ]) {
        if (amount > 0) {
          try {
            const fromTokenAccount = await getAssociatedTokenAddress(mintPubkey, publicKey);
            const toTokenAccount = await getAssociatedTokenAddress(mintPubkey, recipientPubkey);
            
            // Check if recipient token account exists
            try {
              await getAccount(connection, toTokenAccount);
            } catch {
              // Create associated token account if it doesn't exist
              transaction.add(
                createAssociatedTokenAccountInstruction(
                  publicKey,
                  toTokenAccount,
                  recipientPubkey,
                  mintPubkey
                )
              );
            }
            
            const amountInSmallestUnit = Math.floor(amount * (coin === 'USDT' || coin === 'USDC' ? 1e6 : 1e9));
            transaction.add(
              createTransferInstruction(
                fromTokenAccount,
                toTokenAccount,
                publicKey,
                amountInSmallestUnit
              )
            );
            totalAmount += amount;
          } catch (error) {
            console.error(`Failed to create ${recipientType} token transfer:`, error);
            throw error;
          }
        }
      }
    } else {
      // SOL transfer
      for (const [recipientType, recipientPubkey, amount] of [
        ['creator', creatorPubkey, solanaPaymentInfo.creator.amountSol],
        ['admin', adminPubkey, solanaPaymentInfo.admin.amountSol],
        ...(agentPubkey ? [['agent', agentPubkey, solanaPaymentInfo.agent.amountSol]] : []),
      ]) {
        if (amount > 0) {
          const lamports = Math.floor(amount * LAMPORTS_PER_SOL);
          transaction.add(
            SystemProgram.transfer({
              fromPubkey: publicKey,
              toPubkey: recipientPubkey,
              lamports: lamports,
            })
          );
          totalAmount += amount;
        }
      }
    }

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = publicKey;

    // Send transaction
    if (!sendTransaction) {
      throw new Error('Wallet sendTransaction function not available');
    }

    const signature = await sendTransaction(transaction, connection);
    
    // Wait for confirmation
    await connection.confirmTransaction(signature, 'confirmed');
    
    return {
      signature,
      message: 'Payment completed successfully!',
    };
  };

  // Handle payment confirmation - Just show confirmation UI (payment is handled by modal)
  const handlePaymentConfirm = () => {
    // First click: Show payment confirmation (Pay/Cancel buttons)
    if (!showPaymentConfirmation) {
      setShowPaymentConfirmation(true);
      return;
    }
    // Second click: Set processing state immediately to prevent multiple clicks
    // The actual payment processing is handled by PPVPaymentModal
    setIsProcessingPayment(true);
  };

  // Handle purchase success callback from PPVPaymentModal
  const handlePurchaseSuccess = async (result) => {
    // First, fetch the token to ensure it's available before updating media
    try {
      const token = getToken();
      if (!token || !contentId) {
        console.warn('No token or contentId available for token refresh');
      } else {
        // Pre-fetch the token to ensure it's available
        const fileType = feedItem.fileType?.toLowerCase() || '';
        const isVideo = fileType === 'video' || fileType.includes('video');
        const mediaType = 'media';
        const thumbnailType = isVideo ? 'thumbnail' : 'media';
        
        // Fetch tokens for both media and thumbnail (if needed)
        const tokenPromises = [
          fetch(`${API_ROUTES.CONTENT.MEDIA_TOKEN(contentId, mediaType)}`, {
            headers: { 'Authorization': `Bearer ${token}` },
            cache: 'no-store',
          }),
        ];
        
        if (isVideo) {
          tokenPromises.push(
            fetch(`${API_ROUTES.CONTENT.MEDIA_TOKEN(contentId, thumbnailType)}`, {
              headers: { 'Authorization': `Bearer ${token}` },
              cache: 'no-store',
            })
          );
        }
        
        // Wait for tokens to be fetched
        await Promise.all(tokenPromises);
      }
    } catch (error) {
      console.error('Error pre-fetching tokens:', error);
      // Continue anyway - the media components will fetch tokens when needed
    }
    
    // Update state and add cache-busting key to force media refresh
    startTransition(() => {
      setCanAccess(true);
      setIsBlurred(false);
      setPurchaseSuccess(true);
      // Set refresh key to current timestamp to force media components to re-fetch
      setMediaRefreshKey(Date.now());
    });
    
    // Notify parent component to refresh feed
    if (onContentUpdate) {
      onContentUpdate(contentId);
    }
    
    toast.success('Content purchased successfully!');
    
    // Close modal after a short delay
    setTimeout(() => {
      startTransition(() => {
        setShowPaymentModal(false);
        setShowPaymentConfirmation(false);
        setPurchaseSuccess(false);
        setPurchaseError(null);
      });
    }, 2500);
  };

  // Reset modal state when closed
  const handleModalClose = (open) => {
    if (!open) {
      setShowPaymentModal(false);
      setShowConfirmation(false);
      setShowPaymentConfirmation(false);
      setPurchaseSuccess(false);
      setPurchaseError(null);
      setIsPurchasing(false);
      setIsProcessingPayment(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="feed-card group relative overflow-hidden rounded-lg sm:rounded-xl border border-white/10 bg-gradient-to-br from-white/6 via-white/5 to-white/4 backdrop-blur-xl transition-all duration-500 shadow-lg shadow-black/10"
    >
      {/* Sparkle Particles */}
      <div className="feed-card-sparkles absolute inset-0 pointer-events-none z-0">
        <span className="sparkle sparkle-1" />
        <span className="sparkle sparkle-2" />
        <span className="sparkle sparkle-3" />
        <span className="sparkle sparkle-4" />
      </div>

      <div 
        className="relative space-y-3 sm:space-y-4 md:space-y-5 p-4 sm:p-5 md:p-6 z-20"
        style={{
          fontFamily: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"'
        }}
      >
        {/* Post Header */}
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="flex items-start gap-2.5 sm:gap-3 flex-1 min-w-0">
            {/* Profile avatar - click navigates to creator profile, heart toggles favorite */}
            <div
              onClick={(e) => {
                e.stopPropagation();
                if (creatorId) {
                  router.push(`/profile/${creatorId}`);
                }
              }}
              className="shrink-0 rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  if (creatorId) {
                    router.push(`/profile/${creatorId}`);
                  }
                }
              }}
              aria-label={`View ${creatorName}'s profile`}
            >
              <Suspense fallback={<div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-white/10 animate-pulse" />}>
                <HeartAvatar
                  size="md"
                  src={creatorAvatar && creatorAvatar !== 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=140' ? creatorAvatar : undefined}
                  initials={creatorName.charAt(0)}
                  isLiked={isFavorited}
                  onToggleLike={(e) => toggleFavorite(e)}
                  alt={creatorName}
                />
              </Suspense>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                {creatorId ? (
                  <Link
                    href={`/profile/${creatorId}`}
                    className="text-base sm:text-lg md:text-xl font-bold text-white hover:text-purple-200 hover:underline decoration-purple-300/60 underline-offset-2 transition-colors cursor-pointer truncate"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {creatorName}
                  </Link>
                ) : (
                  <h3 className="text-base sm:text-lg md:text-xl font-bold text-white truncate">{creatorName}</h3>
                )}
                {feedItem.creator?.verified && (
                  <BadgeCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-sky-300 shrink-0" />
                )}
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3 flex-wrap">
                {/* Clickable Username */}
                {creatorId ? (
                  <Link 
                    href={`/profile/${creatorId}`}
                    className="text-xs sm:text-sm font-medium text-purple-300/90 hover:text-purple-400 hover:underline decoration-purple-400/50 underline-offset-2 transition-colors cursor-pointer truncate"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {creatorHandle}
                  </Link>
                ) : (
                  <p className="text-xs sm:text-sm font-medium text-purple-300/90 truncate">{creatorHandle}</p>
                )}
                <span className="text-purple-200/60 shrink-0">·</span>
                <p className="text-xs text-purple-200/60 shrink-0">
                  {feedItem.createdAtAgo || 'Recently'}
                </p>
              </div>
              {feedItem.title && (
                <h4 className="text-sm sm:text-base md:text-lg font-semibold text-white mb-1.5 sm:mb-2 break-words">{feedItem.title}</h4>
              )}
              {feedItem.description && (
                <p className="text-sm sm:text-base font-normal text-white/90 leading-relaxed sm:leading-relaxed mb-0 break-words">
                  {feedItem.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Post Media - Show if we have any media URL or fileType */}
        {((mediaUrl || thumbnailUrl) || feedItem.fileType) && (
          <div 
            className={`relative overflow-hidden rounded-xl w-full group/media ${isPPV || (!isBlurred && (mediaUrl || thumbnailUrl)) ? 'cursor-pointer' : ''}`}
            onClick={() => {
              if (isPPV) {
                handlePPVClick();
              } else if (!isBlurred && (mediaUrl || thumbnailUrl)) {
                setIsMediaViewerOpen(true);
              }
            }}
          >
            {/* Media Hover Overlay */}
            <div className="media-hover-overlay absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover/media:opacity-100 transition-opacity duration-500 z-10 pointer-events-none" />
            
            {/* PPV Price Badge - Enhanced & Mobile Responsive */}
            {isPPV && priceInUsd && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                className="absolute top-2 right-2 sm:top-4 sm:right-4 z-30 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-2 py-1 sm:px-4 sm:py-2 rounded-full flex items-center gap-1 sm:gap-2 shadow-lg sm:shadow-xl shadow-purple-500/40 sm:shadow-purple-500/50 backdrop-blur-sm border border-white/30 group-hover/media:shadow-purple-500/70 transition-all duration-300"
              >
                <span className="font-bold text-xs sm:text-sm leading-tight">${priceInUsd.toFixed(2)}</span>
                <span className="text-[10px] sm:text-xs opacity-90 font-medium leading-tight">PPV</span>
              </motion.div>
            )}
            
            {/* Play Button for Video - Show only when paused */}
            {feedItem.fileType === 'video' && !isBlurred && !isVideoPlaying && (
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/media:opacity-100 transition-opacity duration-500 z-20 pointer-events-none">
                <div className="play-button-circle w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border-2 border-white/30">
                  <div className="w-0 h-0 border-l-[12px] border-l-white border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent ml-1" />
                </div>
              </div>
            )}
            
            {/* PPV Click Overlay - Enhanced */}
            {isPPV && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 flex items-center justify-center z-20 cursor-pointer"
                onClick={handlePPVClick}
              >
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-center space-y-4"
                >
                  {/* Icon with Glow */}
                  <div className="relative mx-auto">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full blur-xl opacity-50 group-hover/media:opacity-70 transition-opacity" />
                    <div className="relative w-20 h-20 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-purple-500/50 group-hover/media:shadow-purple-500/70 transition-all duration-300 mx-auto">
                      <DollarSign className="h-10 w-10 text-white" />
                    </div>
                  </div>
                  
                  {/* Text Content with backdrop for readability */}
                  <div className="space-y-2">
                    <p className="text-white font-bold text-xl tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">Pay Per View</p>
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-3xl font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">${priceInUsd?.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-white/90 text-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                      <Lock className="h-4 w-4" />
                      <span>Click to unlock</span>
                    </div>
                  </div>
                  
                  {/* Subtle Arrow Indicator */}
                  <motion.div
                    animate={{ y: [0, 5, 0] }}
                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                    className="flex justify-center"
                  >
                    <ArrowRight className="h-5 w-5 text-white/80 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] rotate-90" />
                  </motion.div>
                </motion.div>
              </motion.div>
            )}
            {feedItem.fileType === 'video' ? (
              <div className="relative h-[300px] sm:h-[400px] md:h-[550px] w-full overflow-hidden bg-black/20 flex items-center justify-center rounded-lg sm:rounded-xl">
                {/* Show thumbnail for videos - blurred if PPV or subscription-locked */}
                {thumbnailUrl ? (
                  <Suspense fallback={<ImageSkeleton className="h-full w-full" aspectRatio="" />}>
                    <ProgressiveImage
                      src={thumbnailUrl}
                      alt={feedItem.title || creatorName}
                      fill
                      sizes="(max-width: 768px) 100vw, 70vw"
                      className={`object-contain object-center ${isBlurred || isPPV ? 'blur-3xl' : ''}`}
                      blurDataURL={thumbnailUrl}
                      unoptimized
                      onError={(e) => {
                        console.error('Thumbnail failed to load:', thumbnailUrl);
                      }}
                    />
                  </Suspense>
                ) : (
                  <div className="absolute inset-0 bg-black/20" />
                )}
                {/* Subscription required overlay (not PPV) */}
                {isBlurred && !isPPV && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-3xl z-10">
                    <div className="text-center">
                      <Lock className="h-12 w-12 text-white/80 mx-auto mb-2" />
                      <p className="text-white font-semibold">Subscription Required</p>
                      <p className="text-white/70 text-sm mt-1">{feedItem.blurReason || 'Subscribe to view this content'}</p>
                    </div>
                  </div>
                )}
                {/* Show video only if not blurred and not PPV - video will overlay thumbnail */}
                {/* {!isBlurred && !isPPV && mediaUrl ? (
                  <Suspense fallback={<ImageSkeleton className="h-full w-full" aspectRatio="" />}> 
                    <CloudflareVideoPlayer
                      src={mediaUrl}
                      poster={thumbnailUrl || undefined}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  </Suspense>
                ) : !mediaUrl && !isBlurred && !isPPV ? ( */}
                 {/* Video only plays in modal - show thumbnail only in feed */}
                 {!mediaUrl && !isBlurred && !isPPV ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                    <div className="text-center text-white/60">
                      <p className="text-sm">Video URL not available</p>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="relative h-[300px] sm:h-[400px] md:h-[550px] w-full overflow-hidden bg-black/20 flex items-center justify-center rounded-lg sm:rounded-xl">
                {/* Show image - prioritize mediaUrl, fallback to thumbnailUrl */}
                {mediaUrl && mediaUrl.trim() !== '' ? (
                  <Suspense fallback={<ImageSkeleton className="h-full w-full" aspectRatio="" />}>
                    <ProgressiveImage
                      src={mediaUrl}
                      alt={feedItem.title || creatorName || 'Content'}
                      fill
                      sizes="(max-width: 768px) 100vw, 70vw"
                      className={`object-contain object-center ${isBlurred || isPPV ? 'blur-3xl' : ''}`}
                      blurDataURL={thumbnailUrl && thumbnailUrl.trim() !== '' ? thumbnailUrl : undefined}
                      unoptimized
                      onError={(e) => {
                        console.error('Image failed to load:', mediaUrl, e);
                      }}
                    />
                  </Suspense>
                ) : thumbnailUrl && thumbnailUrl.trim() !== '' ? (
                  <Suspense fallback={<ImageSkeleton className="h-full w-full" aspectRatio="" />}>
                    <ProgressiveImage
                      src={thumbnailUrl}
                      alt={feedItem.title || creatorName || 'Content'}
                      fill
                      sizes="(max-width: 768px) 100vw, 70vw"
                      className={`object-contain object-center ${isBlurred || isPPV ? 'blur-3xl' : ''}`}
                      blurDataURL={thumbnailUrl}
                      unoptimized
                      onError={(e) => {
                        console.error('Thumbnail failed to load:', thumbnailUrl, e);
                      }}
                    />
                  </Suspense>
                ) : (
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                    <div className="text-center text-white/60">
                      <p className="text-sm mb-1">No media available</p>
                      {feedItem.fileType && (
                        <p className="text-xs">Type: {feedItem.fileType}</p>
                      )}
                    </div>
                  </div>
                )}
                {/* Subscription required overlay (not PPV) */}
                {isBlurred && !isPPV && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-3xl z-10">
                    <div className="text-center">
                      <Lock className="h-12 w-12 text-white/80 mx-auto mb-2" />
                      <p className="text-white font-semibold">Subscription Required</p>
                      <p className="text-white/70 text-sm mt-1">{feedItem.blurReason || 'Subscribe to view this content'}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Post Stats and Actions - Enhanced & Responsive */}
        <div className="flex items-center gap-4 sm:gap-6 md:gap-8 w-full pt-1">
          <button
            onClick={handleLikeClick}
            disabled={isLiking}
            className={`feed-action-item flex items-center gap-1.5 sm:gap-2 group/like cursor-pointer transition-all duration-300 relative ${isLiked ? 'text-[#FF10F0]' : ''} ${isLiking ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="action-icon-wrapper relative">
              <Heart 
                className={`h-4 w-4 sm:h-5 sm:w-5 stroke-2 group-hover/like:text-[#FF10F0] group-hover/like:fill-[#FF10F0] group-hover/like:drop-shadow-[0_0_6px_rgba(255,16,240,0.6)] group-hover/like:scale-110 transition-all duration-300 relative z-10 ${isLiked ? 'text-[#FF10F0] fill-[#FF10F0]' : 'text-white'}`}
              />
              <div className="action-icon-glow absolute inset-0 bg-[#FF10F0] rounded-full opacity-0 group-hover/like:opacity-20 blur-md group-hover/like:scale-150 transition-all duration-300" />
            </div>
            <span className={`text-sm sm:text-base font-medium group-hover/like:text-[#FF10F0] group-hover/like:font-bold group-hover/like:drop-shadow-[0_0_8px_rgba(255,16,240,0.8)] transition-all duration-300 ${isLiked ? 'text-[#FF10F0] font-bold' : 'text-white/90'}`}>
              {formatNumber(likesCount)}
            </span>
          </button>
          <button
            onClick={handleCommentClick}
            className="feed-action-item flex items-center gap-1.5 sm:gap-2 group/comment cursor-pointer transition-all duration-300 relative"
          >
            <div className="action-icon-wrapper relative">
              <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5 text-white stroke-2 group-hover/comment:text-[#00BFFF] group-hover/comment:fill-[#00BFFF] group-hover/comment:drop-shadow-[0_0_6px_rgba(0,191,255,0.6)] group-hover/comment:scale-110 transition-all duration-300 relative z-10" />
              <div className="action-icon-glow absolute inset-0 bg-[#00BFFF] rounded-full opacity-0 group-hover/comment:opacity-20 blur-md group-hover/comment:scale-150 transition-all duration-300" />
            </div>
            <span className="text-sm sm:text-base text-white/90 font-medium group-hover/comment:text-[#00BFFF] group-hover/comment:font-bold group-hover/comment:drop-shadow-[0_0_8px_rgba(0,191,255,0.8)] transition-all duration-300">
              {formatNumber(commentCount)}
            </span>
          </button>
          {/* Show view icon only for videos */}
          {feedItem.fileType === 'video' && (
            <span className="feed-action-item flex items-center gap-1.5 sm:gap-2 group/views cursor-pointer transition-all duration-300 relative">
              <div className="action-icon-wrapper relative">
                <Eye className="h-4 w-4 sm:h-5 sm:w-5 text-white stroke-2 group-hover/views:text-purple-300 group-hover/views:fill-purple-300 group-hover/views:drop-shadow-[0_0_6px_rgba(168,85,247,0.6)] group-hover/views:scale-110 transition-all duration-300 relative z-10" />
                <div className="action-icon-glow absolute inset-0 bg-purple-300 rounded-full opacity-0 group-hover/views:opacity-20 blur-md group-hover/views:scale-150 transition-all duration-300" />
              </div>
              <span className="text-sm sm:text-base text-white/90 font-medium group-hover/views:text-purple-300 group-hover/views:font-bold group-hover/views:drop-shadow-[0_0_8px_rgba(168,85,247,0.8)] transition-all duration-300">
                {formatNumber(feedItem.viewsCount || 0)}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Media Viewer Modal */}
      <Dialog open={isMediaViewerOpen} onOpenChange={setIsMediaViewerOpen}>
        <DialogContent className="bg-black/95 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-0 sm:max-w-5xl max-w-[95vw] max-h-[95vh] overflow-hidden">
          {(!isBlurred && (mediaUrl || thumbnailUrl)) && (
            <div className="relative w-full h-full">
              {feedItem.fileType === 'video' ? (
                <div className="relative w-full bg-black min-h-[400px] flex items-center justify-center">
                  <CloudflareVideoPlayer
                    src={mediaUrl || thumbnailUrl}
                    poster={thumbnailUrl || undefined}
                    className="w-full h-full max-h-[90vh] object-contain"
                    autoPlay={true}
                  />
                </div>
              ) : (
                <div className="relative w-full bg-black min-h-[400px] flex items-center justify-center">
                  <ProgressiveImage
                    src={mediaUrl || thumbnailUrl}
                    alt={feedItem.title || creatorName}
                    fill
                    sizes="(max-width: 768px) 100vw, 90vw"
                    className="w-full h-full max-h-[90vh] object-contain"
                    blurDataURL={thumbnailUrl || mediaUrl}
                    unoptimized
                  />
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Chat Style Comments Modal */}
      <ChatStyleCommentModal
        isOpen={showComments}
        onClose={() => setShowComments(false)}
        contentId={contentId ? Number(contentId) : null}
        creator={{
          name: creatorName,
          avatar: creatorAvatar,
          handle: creatorHandle,
        }}
      />

      {/* PPV Payment Modal - Using PPVPaymentModal component */}
      <PPVPaymentModal
        open={showPaymentModal}
        onOpenChange={(open) => {
          if (!open) {
            handleModalClose(false);
          }
        }}
        creator={{
          creatorId: creatorId,
          name: creatorName,
          avatarSrc: creatorAvatar,
        }}
        content={feedItem}
        contentId={contentId}
        priceInUsd={priceInUsd}
        onPurchaseSuccess={handlePurchaseSuccess}
        onClose={() => handleModalClose(false)}
        onPaymentConfirm={handlePaymentConfirm}
        onPaymentError={() => setIsProcessingPayment(false)}
        onPaymentCancel={() => {
          setShowPaymentConfirmation(false);
          setIsProcessingPayment(false);
        }}
        showPaymentConfirmation={showPaymentConfirmation}
        isProcessingPayment={isProcessingPayment}
      />

    </motion.div>
  );
}

export default SubscriptionFeed;
export { SubscriptionFeed };

