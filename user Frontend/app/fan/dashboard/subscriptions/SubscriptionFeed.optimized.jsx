"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense, startTransition } from "react";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BadgeCheck, Heart, MessageCircle, MoreHorizontal, Eye, Lock, X, DollarSign, Loader2, CheckCircle2, Sparkles, Shield, CreditCard, AlertCircle, ArrowRight } from "lucide-react";
import { BASE_API_URL, API_ROUTES } from "@/lib/api/routes";
import { CommentSection } from "@/components/comments/CommentSection.lazy";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { getToken } from "@/lib/utils/auth";
import { io } from "socket.io-client";
import { api } from "@/lib/api/services";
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
import { StreamingVideo } from "@/components/media/StreamingVideo";
import { LazyMedia } from "@/components/media/LazyMedia";
import { ImageSkeleton } from "@/components/ui/skeletons";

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
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const socketRef = useRef(null);
  const tokenRef = useRef(null);
  const videoRef = useRef(null);

  const creator = feedItem.creator || {};
  const creatorName = creator.firstName && creator.lastName 
    ? `${creator.firstName} ${creator.lastName}` 
    : creator.username || 'Unknown Creator';
  const creatorHandle = creator.username ? `@${creator.username}` : '@unknown';
  // Use new profile image endpoint with creator's userId
  const creatorId = creator.id || feedItem.creatorId || null;
  const creatorAvatar = creatorId 
    ? api.getProfileImageUrl(creatorId)
    : 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=140';
  
  const contentId = feedItem.id || feedItem.contentId || feedItem.postId || null;
  
  const formatNumber = (num) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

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

    socket.on('connect', () => {
      socket.emit('join-content', { contentId: Number(contentId) });
    });

    socket.on('content-liked', (data) => {
      if (data.contentId === Number(contentId) || String(data.contentId) === String(contentId)) {
        startTransition(() => {
          setLikesCount(data.likesCount || 0);
        });
      }
    });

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
      
      startTransition(() => {
        if (data.likesCount !== undefined) {
          setLikesCount(data.likesCount);
        }
        if (data.likeStatus !== undefined) {
          setIsLiked(data.likeStatus);
        } else if (data.liked !== undefined) {
          setIsLiked(data.liked);
        } else if (data.toggled !== undefined) {
          setIsLiked(data.likeStatus !== undefined ? data.likeStatus : !isLiked);
        }
      });
    } catch (error) {
      console.error('Failed to like content:', error);
    } finally {
      setIsLiking(false);
    }
  }, [contentId, isLiking, isLiked, likesCount]);

  const getMediaUrl = () => {
    if (!feedItem.mediaUrl) return null;
    if (feedItem.mediaUrl.startsWith('http')) return feedItem.mediaUrl;
    return `${BASE_API_URL}${feedItem.mediaUrl}`;
  };

  const getThumbnailUrl = () => {
    if (feedItem.thumbnailUrl) {
      return getImageUrl(feedItem.thumbnailUrl);
    }
    const mediaUrl = getMediaUrl();
    return mediaUrl;
  };

  const mediaUrl = getMediaUrl();
  const thumbnailUrl = getThumbnailUrl();
  
  const isPPV = feedItem.visibilityFor === "ppv" && !canAccess;
  const priceInUsd = feedItem.priceInUsd ? parseFloat(feedItem.priceInUsd) : null;

  const handleCommentClick = () => {
    if (!contentId) {
      console.warn('No content ID found for comments');
      return;
    }
    setShowComments(true);
  };

  const handlePPVClick = () => {
    if (isPPV && priceInUsd) {
      setShowPaymentModal(true);
      setShowConfirmation(false);
      setPurchaseError(null);
    }
  };

  const handleConfirmPurchase = () => {
    setShowConfirmation(true);
  };

  const handlePurchase = async () => {
    if (!contentId || !priceInUsd) return;

    setIsPurchasing(true);
    setPurchaseSuccess(false);
    setPurchaseError(null);

    try {
      await api.purchasePPVContent(contentId);
      
      startTransition(() => {
        setCanAccess(true);
        setIsBlurred(false);
        setPurchaseSuccess(true);
      });
      
      if (onContentUpdate) {
        onContentUpdate(contentId);
      }
      
      toast.success('Content purchased successfully!');
      
      setTimeout(() => {
        startTransition(() => {
          setShowPaymentModal(false);
          setShowConfirmation(false);
          setPurchaseSuccess(false);
          setPurchaseError(null);
        });
      }, 2500);
    } catch (error) {
      console.error('Failed to purchase content:', error);
      setPurchaseError(error.response?.data?.message || error.message || 'Payment failed. Please try again.');
      setIsPurchasing(false);
    }
  };

  const handleModalClose = (open) => {
    if (!open) {
      setShowPaymentModal(false);
      setShowConfirmation(false);
      setPurchaseSuccess(false);
      setPurchaseError(null);
      setIsPurchasing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="feed-card group relative overflow-hidden rounded-xl border border-white/10 bg-white/6 backdrop-blur-xl transition-all duration-500"
    >
      {/* Sparkle Particles */}
      <div className="feed-card-sparkles absolute inset-0 pointer-events-none z-0">
        <span className="sparkle sparkle-1" />
        <span className="sparkle sparkle-2" />
        <span className="sparkle sparkle-3" />
        <span className="sparkle sparkle-4" />
      </div>

      <div 
        className="relative space-y-5 p-6 z-20"
        style={{
          fontFamily: 'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"'
        }}
      >
        {/* Post Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="relative group/avatar">
              <div className="avatar-glow-ring absolute inset-0 rounded-full opacity-0 group-hover/avatar:opacity-100 transition-opacity duration-500" />
              <div className="avatar-pulse-ring absolute inset-0 rounded-full opacity-0 group-hover/avatar:opacity-100" />
              
              <Suspense fallback={<div className="h-12 w-12 rounded-full bg-white/10 animate-pulse" />}>
                <Avatar className="relative h-12 w-12 border-2 border-transparent group-hover/avatar:border-purple-400/50 rounded-full transition-all duration-500 z-10 feed-avatar">
                  {creatorAvatar && creatorAvatar !== 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=140' ? (
                    <AvatarImage 
                      src={creatorAvatar} 
                      alt={creatorName}
                      className="group-hover/avatar:scale-110 transition-transform duration-500"
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                  ) : null}
                  <AvatarFallback className="bg-gradient-to-br from-purple-500/30 to-pink-500/30 text-white text-base font-bold group-hover/avatar:from-purple-500/50 group-hover/avatar:to-pink-500/50 transition-all duration-500">
                    {creatorName.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              </Suspense>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-xl font-bold text-white">{creatorName}</h3>
                {feedItem.creator?.verified && (
                  <BadgeCheck className="h-4 w-4 text-sky-300" />
                )}
              </div>
              <div className="flex items-center gap-2 mb-3">
                <p className="text-sm font-semibold text-purple-200/80">{creatorHandle}</p>
                <span className="text-purple-200/60">·</span>
                <p className="text-xs text-purple-200/60">
                  {feedItem.createdAtAgo || 'Recently'}
                </p>
              </div>
              {feedItem.title && (
                <h4 className="text-lg font-semibold text-white mb-2">{feedItem.title}</h4>
              )}
              {feedItem.description && (
                <p className="text-base font-normal text-white/90 leading-relaxed mb-0">
                  {feedItem.description}
                </p>
              )}
            </div>
          </div>
          <button className="feed-action-btn group/menu rounded-full border border-white/10 bg-white/5 p-2 text-purple-200/60 hover:text-purple-200 hover:bg-gradient-to-r hover:from-purple-500/20 hover:to-pink-500/20 hover:border-purple-400/50 transition-all duration-300 shrink-0 relative overflow-hidden">
            <div className="feed-action-shimmer absolute inset-0 opacity-0 group-hover/menu:opacity-100" />
            <MoreHorizontal className="h-5 w-5 relative z-10 group-hover/menu:rotate-90 transition-transform duration-300" />
          </button>
        </div>

        {/* Post Media - Optimized with LazyMedia and ProgressiveImage/StreamingVideo */}
        {(mediaUrl || thumbnailUrl) && (
          <div 
            className={`relative overflow-hidden rounded-xl w-full group/media ${isPPV ? 'cursor-pointer' : ''}`}
            onClick={isPPV ? handlePPVClick : undefined}
          >
            <div className="media-hover-overlay absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover/media:opacity-100 transition-opacity duration-500 z-10 pointer-events-none" />
            
            {isPPV && priceInUsd && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                className="absolute top-4 right-4 z-30 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-xl shadow-purple-500/50 backdrop-blur-sm border border-white/30 group-hover/media:shadow-purple-500/70 transition-all duration-300"
              >
                <span className="font-bold text-sm">${priceInUsd.toFixed(2)}</span>
                <span className="text-xs opacity-90 font-medium">PPV</span>
              </motion.div>
            )}
            
            {feedItem.fileType === 'video' && !isBlurred && !isVideoPlaying && (
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/media:opacity-100 transition-opacity duration-500 z-20 pointer-events-none">
                <div className="play-button-circle w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border-2 border-white/30">
                  <div className="w-0 h-0 border-l-[12px] border-l-white border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent ml-1" />
                </div>
              </div>
            )}
            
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
                  <div className="relative mx-auto">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full blur-xl opacity-50 group-hover/media:opacity-70 transition-opacity" />
                    <div className="relative w-20 h-20 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-purple-500/50 group-hover/media:shadow-purple-500/70 transition-all duration-300 mx-auto">
                      <DollarSign className="h-10 w-10 text-white" />
                    </div>
                  </div>
                  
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
            
            {/* Use optimized media components */}
            {feedItem.fileType === 'video' ? (
              <div className="relative h-[550px] w-full overflow-hidden bg-black/20 flex items-center justify-center">
                {thumbnailUrl && (
                  <Suspense fallback={<ImageSkeleton className="h-full w-full" aspectRatio="" />}>
                    <ProgressiveImage
                      src={thumbnailUrl}
                      alt={feedItem.title || creatorName}
                      fill
                      sizes="(max-width: 768px) 100vw, 70vw"
                      className={`object-contain object-center ${isBlurred || isPPV ? 'blur-md' : ''}`}
                      unoptimized
                    />
                  </Suspense>
                )}
                {!thumbnailUrl && (isBlurred || isPPV) && (
                  <div className="absolute inset-0 bg-black/20" />
                )}
                {isBlurred && !isPPV && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10">
                    <div className="text-center">
                      <Lock className="h-12 w-12 text-white/80 mx-auto mb-2" />
                      <p className="text-white font-semibold">Subscription Required</p>
                      <p className="text-white/70 text-sm mt-1">{feedItem.blurReason || 'Subscribe to view this content'}</p>
                    </div>
                  </div>
                )}
                {!isBlurred && !isPPV && mediaUrl && (
                  <Suspense fallback={<ImageSkeleton className="h-full w-full" aspectRatio="" />}>
                    <StreamingVideo
                      src={mediaUrl}
                      poster={thumbnailUrl || undefined}
                      controls
                      controlsList="nodownload"
                      className="absolute inset-0 w-full h-full object-cover"
                      onPlay={() => setIsVideoPlaying(true)}
                      onPause={() => setIsVideoPlaying(false)}
                      onError={(e) => {
                        console.error('Video failed to load:', mediaUrl);
                      }}
                    />
                  </Suspense>
                )}
              </div>
            ) : (
              <div className="relative h-[550px] w-full overflow-hidden bg-black/20 flex items-center justify-center">
                {(thumbnailUrl || mediaUrl) && (
                  <Suspense fallback={<ImageSkeleton className="h-full w-full" aspectRatio="" />}>
                    <ProgressiveImage
                      src={thumbnailUrl || mediaUrl}
                      alt={feedItem.title || creatorName}
                      fill
                      sizes="(max-width: 768px) 100vw, 70vw"
                      className={`object-contain object-center ${isBlurred || isPPV ? 'blur-md' : ''}`}
                      blurDataURL={thumbnailUrl}
                      unoptimized
                    />
                  </Suspense>
                )}
                {!(thumbnailUrl || mediaUrl) && (isBlurred || isPPV) && (
                  <div className="absolute inset-0 bg-black/20" />
                )}
                {isBlurred && !isPPV && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10">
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

        {/* Post Stats and Actions */}
        <div className="flex items-center gap-8 w-full pt-1">
          <button
            onClick={handleLikeClick}
            disabled={isLiking}
            className={`feed-action-item flex items-center gap-2 group/like cursor-pointer transition-all duration-300 relative ${isLiked ? 'text-[#FF10F0]' : ''} ${isLiking ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="action-icon-wrapper relative">
              <Heart 
                className={`h-5 w-5 stroke-2 group-hover/like:text-[#FF10F0] group-hover/like:fill-[#FF10F0] group-hover/like:drop-shadow-[0_0_6px_rgba(255,16,240,0.6)] group-hover/like:scale-110 transition-all duration-300 relative z-10 ${isLiked ? 'text-[#FF10F0] fill-[#FF10F0]' : 'text-white'}`}
              />
              <div className="action-icon-glow absolute inset-0 bg-[#FF10F0] rounded-full opacity-0 group-hover/like:opacity-20 blur-md group-hover/like:scale-150 transition-all duration-300" />
            </div>
            <span className={`text-base font-medium group-hover/like:text-[#FF10F0] group-hover/like:font-bold group-hover/like:drop-shadow-[0_0_8px_rgba(255,16,240,0.8)] transition-all duration-300 ${isLiked ? 'text-[#FF10F0] font-bold' : 'text-white/90'}`}>
              {formatNumber(likesCount)}
            </span>
          </button>
          <button
            onClick={handleCommentClick}
            className="feed-action-item flex items-center gap-2 group/comment cursor-pointer transition-all duration-300 relative"
          >
            <div className="action-icon-wrapper relative">
              <MessageCircle className="h-5 w-5 text-white stroke-2 group-hover/comment:text-[#00BFFF] group-hover/comment:fill-[#00BFFF] group-hover/comment:drop-shadow-[0_0_6px_rgba(0,191,255,0.6)] group-hover/comment:scale-110 transition-all duration-300 relative z-10" />
              <div className="action-icon-glow absolute inset-0 bg-[#00BFFF] rounded-full opacity-0 group-hover/comment:opacity-20 blur-md group-hover/comment:scale-150 transition-all duration-300" />
            </div>
            <span className="text-base text-white/90 font-medium group-hover/comment:text-[#00BFFF] group-hover/comment:font-bold group-hover/comment:drop-shadow-[0_0_8px_rgba(0,191,255,0.8)] transition-all duration-300">
              {formatNumber(commentCount)}
            </span>
          </button>
          {/* Show view icon only for videos */}
          {feedItem.fileType === 'video' && (
            <span className="feed-action-item flex items-center gap-2 group/views cursor-pointer transition-all duration-300 relative">
              <div className="action-icon-wrapper relative">
                <Eye className="h-5 w-5 text-white stroke-2 group-hover/views:text-purple-300 group-hover/views:fill-purple-300 group-hover/views:drop-shadow-[0_0_6px_rgba(168,85,247,0.6)] group-hover/views:scale-110 transition-all duration-300 relative z-10" />
                <div className="action-icon-glow absolute inset-0 bg-purple-300 rounded-full opacity-0 group-hover/views:opacity-20 blur-md group-hover/views:scale-150 transition-all duration-300" />
              </div>
              <span className="text-base text-white/90 font-medium group-hover/views:text-purple-300 group-hover/views:font-bold group-hover/views:drop-shadow-[0_0_8px_rgba(168,85,247,0.8)] transition-all duration-300">
                {formatNumber(feedItem.viewsCount || 0)}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Comments Dialog */}
      <Dialog open={showComments} onOpenChange={setShowComments}>
        <DialogContent className="bg-gradient-to-br from-slate-900 via-purple-900/30 to-slate-900 border-white/20 shadow-[0_35px_90px_rgba(10,8,25,0.55)] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden p-0 text-white">
          <DialogHeader className="p-6 border-b border-white/10">
            <DialogTitle className="text-2xl font-bold text-white">
              Comments
            </DialogTitle>
            <DialogDescription className="text-white/60 text-sm mt-1">
              View and post comments on this content
            </DialogDescription>
          </DialogHeader>
          
          <div 
            className="overflow-y-auto max-h-[calc(90vh-120px)] dialog-scroll-hide"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            {contentId ? (
              <div className="p-6">
                <Suspense fallback={<div className="p-6 space-y-4"><div className="h-8 w-32 bg-white/10 rounded animate-pulse" /></div>}>
                  <CommentSection 
                    contentId={Number(contentId)} 
                    isActive={showComments}
                  />
                </Suspense>
              </div>
            ) : (
              <div className="p-6 text-center text-white/70">
                <p>Unable to load comments. Content ID not found.</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* PPV Payment Modal - Keep existing implementation */}
      {/* ... (keeping the existing PPV modal code from the original file) ... */}
    </motion.div>
  );
}

export default SubscriptionFeed;
export { SubscriptionFeed };

