/**
 * ChatStyleCommentModal Component
 * A beautiful chat-style comment modal that matches the modern messaging UI design
 */

'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCommentSocket } from '@/hooks/useCommentSocket';
import { getToken } from '@/lib/utils/auth';
import { BASE_API_URL } from '@/lib/api/routes';
import { api } from '@/lib/api';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { 
  ImageIcon, 
  Sparkles, 
  MoreVertical,
  Trash2,
  AlertCircle,
  MessageSquare,
  Crown,
  Zap,
  User,
  Smile,
  X,
  UserCircle
} from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import { toast } from 'sonner';
import { getImageUrl, isValidImageUrl } from '@/lib/utils/imageUrl';

/**
 * Chat Style Comment Item - Individual comment bubble
 */
const ChatCommentItem = ({ comment, currentUserId, onDelete, creatorName }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [imageError, setImageError] = useState(false);
  const menuRef = useRef(null);

  const isOwner = currentUserId && Number(comment.userId) === Number(currentUserId);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  const handleDelete = () => {
    if (onDelete) {
      onDelete(comment.id);
      setShowMenu(false);
    }
  };

  const userDisplayName = comment.user?.firstName && comment.user?.lastName
    ? `${comment.user.firstName} ${comment.user.lastName}`
    : comment.user?.username || 'User';

  const username = comment.user?.username || 'user';
  const userId = comment.userId || comment.user?.id || 'N/A';

  // Format time to show like "12:05"
  const formatTime = (timeAgo) => {
    if (!timeAgo) return '';
    // If it's already in time format, return as is
    if (/^\d{1,2}:\d{2}$/.test(timeAgo)) return timeAgo;
    // Otherwise return the timeAgo string
    return timeAgo;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className="flex gap-3 p-4 border-0 group"
      style={{ border: 'none', borderBottom: 'none' }}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        <Avatar className="h-10 w-10">
          {comment.userId || comment.user?.id ? (
            <AvatarImage
              src={api.getProfileImageUrl(comment.userId || comment.user?.id)}
              alt={userDisplayName}
              onError={() => setImageError(true)}
            />
          ) : null}
          <AvatarFallback className="bg-white/10 text-white/70">
            {comment.user?.username?.[0]?.toUpperCase() || 'U'}
          </AvatarFallback>
        </Avatar>
      </div>

      {/* Comment Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-sm text-white">
            {userDisplayName}
          </span>
          <span className="text-xs text-gray-400">
            (@{username})
          </span>
          <span className="text-xs text-gray-500">
            • ID: {userId}
          </span>
          {comment.timeAgo && (
            <span className="text-xs text-white/50 ml-auto">{formatTime(comment.timeAgo)}</span>
          )}
        </div>

        <p className="text-sm text-white/80 break-words">{comment.commentText}</p>
      </div>

      {/* 3 Dots Menu - Only show for comment owner */}
      {isOwner && onDelete && (
        <div className="relative flex-shrink-0" ref={menuRef}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="h-8 w-8 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all opacity-0 group-hover:opacity-100"
          >
            <MoreVertical className="h-4 w-4" />
          </button>

          {/* Dropdown Menu */}
          <AnimatePresence>
            {showMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -5 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -5 }}
                className="absolute right-0 top-8 z-50 min-w-[100px] rounded-lg border border-white/10 bg-slate-900/95 backdrop-blur-xl shadow-xl overflow-hidden"
              >
                <button
                  onClick={handleDelete}
                  className="w-full px-3 py-2 text-left text-xs text-red-400 hover:bg-red-500/10 transition-colors flex items-center gap-2"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Delete</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
};

/**
 * Typing Indicator Component
 */
const TypingIndicator = ({ isVisible, creatorName }) => {
  if (!isVisible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className="flex items-center gap-2 text-gray-400 text-sm py-2"
    >
      <span>{creatorName || 'Someone'} typing</span>
      <div className="flex gap-0.5">
        <span
          className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"
          style={{ animationDelay: '0ms' }}
        />
        <span
          className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"
          style={{ animationDelay: '150ms' }}
        />
        <span
          className="w-1 h-1 bg-gray-400 rounded-full animate-bounce"
          style={{ animationDelay: '300ms' }}
        />
      </div>
    </motion.div>
  );
};

/**
 * Chat Style Comment Modal
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether the modal is open
 * @param {Function} props.onClose - Callback when modal is closed
 * @param {number} props.contentId - Content/Post ID
 * @param {Object} props.creator - Creator information { name, avatar, handle }
 */
export const ChatStyleCommentModal = ({
  isOpen,
  onClose,
  contentId,
  creator,
}) => {
  const [comments, setComments] = useState([]);
  const [commentCount, setCommentCount] = useState(0);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTyping, setShowTyping] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const emojiPickerRef = useRef(null);

  // Get token from storage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedToken = getToken();
      if (storedToken) {
        setToken(storedToken);
      }
    }
  }, []);

  // Extract user ID from token
  const getCurrentUserId = useCallback(() => {
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.userId || payload.id || payload.sub || payload.user?.id || null;
    } catch (e) {
      console.warn('Failed to parse token for userId:', e);
      return null;
    }
  }, [token]);

  const currentUserId = getCurrentUserId();

  // Scroll to bottom when new comments arrive
  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 100);
    }
  }, []);

  // Fetch comments
  useEffect(() => {
    if (!token || !contentId || isNaN(contentId) || !isOpen) {
      setLoading(false);
      return;
    }

    const fetchComments = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${BASE_API_URL}/comment/content/${contentId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error('Failed to fetch comments');
        }

        const commentsData = await response.json();
        const commentsArray = Array.isArray(commentsData) ? commentsData : [];
        // Keep chronological order: oldest at top, newest at bottom
        // If backend returns newest first, reverse it; if oldest first, keep as is
        // Assuming backend returns oldest first, we keep the order
        const sortedComments = commentsArray.sort((a, b) => {
          // Sort by creation date/id to ensure oldest first, newest last
          const dateA = new Date(a.createdAt || a.created_at || 0);
          const dateB = new Date(b.createdAt || b.created_at || 0);
          return dateA - dateB; // Oldest first
        });
        setComments(sortedComments);
        setCommentCount(sortedComments.length);
        setTimeout(scrollToBottom, 100);
      } catch (error) {
        console.error('Error fetching comments:', error);
        toast.error('Failed to load comments');
      } finally {
        setLoading(false);
      }
    };

    fetchComments();
  }, [contentId, token, isOpen, scrollToBottom]);

  // Handle new comment from WebSocket
  const handleNewComment = useCallback((comment) => {
    setComments((prev) => {
      if (prev.some((c) => c.id === comment.id)) {
        return prev;
      }
      return [...prev, comment]; // Add to end - newest at bottom
    });
    setCommentCount((prev) => prev + 1);
    setTimeout(() => {
      scrollToBottom();
    }, 150);
    setShowTyping(false);
  }, [scrollToBottom]);

  // Handle comment liked
  const handleCommentLiked = useCallback((data) => {
    setComments((prev) =>
      prev.map((comment) =>
        comment.id === data.commentId
          ? { ...comment, likesCount: data.likesCount }
          : comment
      )
    );
  }, []);

  // Handle comment deleted
  const handleCommentDeleted = useCallback((data) => {
    setComments((prev) => prev.filter((comment) => comment.id !== data.commentId));
    setCommentCount((prev) => Math.max(0, prev - 1));
  }, []);

  // Handle comment count updates
  const handleCommentCountUpdated = useCallback((data) => {
    const eventContentId = String(data.contentId || data.content_id || '');
    const currentContentId = String(contentId);
    
    if (eventContentId === currentContentId || Number(eventContentId) === Number(contentId)) {
      const newCount = data.commentCount || data.count || 0;
      setCommentCount(newCount);
    }
  }, [contentId]);

  // Memoize socket parameters
  const socketToken = useMemo(() => {
    return token && contentId && !isNaN(contentId) ? token : null;
  }, [token, contentId]);

  const socketContentId = useMemo(() => {
    return isOpen && contentId && !isNaN(contentId) ? Number(contentId) : undefined;
  }, [isOpen, contentId]);

  // Initialize WebSocket
  const { createComment, deleteComment, isConnected, connectionStatus, socketConnected, userId: socketUserId } = useCommentSocket({
    token: socketToken,
    contentId: socketContentId,
    onNewComment: handleNewComment,
    onCommentLiked: handleCommentLiked,
    onCommentDeleted: handleCommentDeleted,
    onCommentCountUpdated: handleCommentCountUpdated,
    onError: (errorMessage) => {
      setError(errorMessage);
      toast.error(errorMessage);
    },
  });

  const effectiveUserId = socketUserId || currentUserId;

  // Handle send message
  const handleSendMessage = useCallback(async (e) => {
    e?.preventDefault();
    
    if (!message.trim() || isSubmitting) return;
    
    // Check if user can post
    if (!token) {
      toast.error('Please login to post comments');
      return;
    }

    const commentText = message.trim();
    setIsSubmitting(true);
    setMessage(''); // Clear immediately for better UX

    try {
      
      const newComment = await createComment({
        contentId: Number(contentId),
        commentText,
        commentFor: 'content',
      });

      if (newComment) {
        // Add comment to list immediately (optimistic update)
        // WebSocket will also broadcast but we check for duplicates
        setComments((prev) => {
          if (prev.some((c) => c.id === newComment.id)) {
            return prev;
          }
          return [...prev, newComment];
        });
        setCommentCount((prev) => prev + 1);
        setError(null);
        toast.success('Reply posted!');
        
        // Scroll to bottom to show new comment
        setTimeout(() => {
          scrollToBottom();
        }, 150);
      } else {
        // Restore the message if posting failed
        setMessage(commentText);
        toast.error('Failed to post reply');
      }
    } catch (error) {
      console.error('Error posting comment:', error);
      setMessage(commentText); // Restore message on error
      toast.error('Failed to post reply');
    } finally {
      setIsSubmitting(false);
    }
  }, [message, isSubmitting, token, createComment, contentId, scrollToBottom]);

  // Handle delete comment
  const handleDeleteComment = useCallback(async (commentId) => {
    const commentToDelete = comments.find(c => c.id === commentId);
    if (!commentToDelete) return;

    // Optimistically remove
    setComments((prev) => prev.filter((comment) => comment.id !== commentId));
    setCommentCount((prev) => Math.max(0, prev - 1));

    const toastId = toast('Comment deleted', {
      description: 'You can undo this action',
      action: {
        label: 'Undo',
        onClick: async () => {
          setComments((prev) => {
            if (prev.some((c) => c.id === commentToDelete.id)) return prev;
            return [...prev, commentToDelete];
          });
          setCommentCount((prev) => prev + 1);
          toast.dismiss(toastId);
          toast.success('Comment restored');
        },
      },
      duration: 5000,
    });

    const success = await deleteComment(commentId, contentId);
    
    if (!success) {
      setComments((prev) => {
        if (prev.some((c) => c.id === commentToDelete.id)) return prev;
        return [...prev, commentToDelete];
      });
      setCommentCount((prev) => prev + 1);
      toast.dismiss(toastId);
      toast.error('Failed to delete comment');
    }
  }, [comments, contentId, deleteComment]);

  // Focus input when modal opens and handle Escape key
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300);
      // Prevent body scroll when panel is open
      document.body.style.overflow = 'hidden';
    }
    
    // Handle Escape key to close
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
        setShowEmojiPicker(false);
      }
    };

    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showEmojiPicker]);

  // Handle emoji selection
  const handleEmojiClick = useCallback((emojiData) => {
    setMessage((prev) => prev + emojiData.emoji);
    // Keep emoji picker open for multiple selections
    // Focus back on input after emoji selection
    inputRef.current?.focus();
  }, []);

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
          <DialogContent 
            showCloseButton={false}
            noBlur={true}
            className="!p-0 !border-0 !bg-transparent !shadow-none !max-w-none !w-screen !h-screen !fixed !inset-0 !top-0 !left-0 !translate-x-0 !translate-y-0 !rounded-none flex items-stretch justify-end"
            style={{ height: '100vh', minHeight: '100vh', maxHeight: '100vh', margin: 0, padding: 0 }}
          >
            {/* Overlay Backdrop - covers entire screen, closes on click */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="fixed inset-0 z-[999] cursor-pointer"
              onClick={onClose}
              style={{
                background: 'rgba(0, 0, 0, 0.6)',
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
                width: '100vw',
                height: '100vh',
              }}
            />
            
            {/* Comment Panel - Right Side */}
            <motion.div
              initial={{ opacity: 0, x: '100%' }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: '100%' }}
              transition={{ duration: 0.3, ease: [0.4, 0.0, 0.2, 1] }}
              className="fixed top-0 right-0 w-full max-w-[500px] flex flex-col overflow-hidden"
              style={{ 
                margin: 0, 
                padding: 0, 
                height: '100vh', 
                maxHeight: '100vh', 
                minHeight: '100vh', 
                top: 0, 
                bottom: 0, 
                right: 0,
                background: '#1e1429',
                boxShadow: '-4px 0 24px rgba(0, 0, 0, 0.5), -8px 0 48px rgba(139, 92, 246, 0.15)',
                zIndex: 1000,
              }}
              data-comment-panel
              onClick={(e) => e.stopPropagation()}
            >
          {/* Header - Enhanced Design */}
          <div 
            className="flex items-center justify-between px-6 py-5 flex-shrink-0 relative overflow-hidden"
            style={{ 
              height: '80px', 
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(236, 72, 153, 0.05) 100%)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
            }}
          >
            {/* Animated gradient background */}
            <div className="absolute inset-0 opacity-30">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-2xl animate-pulse" />
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-pink-500 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
            </div>
            
            <div className="flex items-center gap-3 relative z-10">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/50">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-white text-lg bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
                  Comments
                </h2>
                <p className="text-xs text-purple-300/70 font-medium">
                  {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
                </p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              className="relative z-10 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all hover:scale-110"
              onClick={onClose}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Connection Status Warning */}
          {connectionStatus !== 'connected' && connectionStatus !== 'joining' && (
            <div className={`px-4 py-2 border-b flex items-center gap-2 text-sm ${
              connectionStatus === 'reconnecting' 
                ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300'
                : connectionStatus === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300'
            }`}>
              <AlertCircle className="h-4 w-4" />
              <span>
                {connectionStatus === 'connecting' && 'Connecting...'}
                {connectionStatus === 'reconnecting' && 'Reconnecting...'}
                {connectionStatus === 'disconnected' && 'Reconnecting...'}
                {connectionStatus === 'error' && 'Connection error'}
              </span>
            </div>
          )}

          {/* Messages Area - Enhanced Design */}
          <div 
            className="flex-1 overflow-y-auto px-6 py-6 chat-messages-scroll relative"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              border: 'none',
              minHeight: 0,
              flex: '1 1 auto',
              background: '#1e1429',
            }}
          >
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="flex gap-2">
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            ) : comments.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 relative z-20">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mb-4 backdrop-blur-sm border border-purple-500/20">
                  <Sparkles className="w-10 h-10 text-purple-400" />
                </div>
                <p className="text-sm font-medium text-white mb-1">No comments yet</p>
                <p className="text-xs text-purple-300/60">Be the first to comment!</p>
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                {comments.map((comment) => (
                  <ChatCommentItem
                    key={comment.id}
                    comment={comment}
                    currentUserId={effectiveUserId}
                    onDelete={handleDeleteComment}
                    creatorName={creator?.name}
                  />
                ))}
              </AnimatePresence>
            )}
            
            <TypingIndicator isVisible={showTyping} creatorName={creator?.name} />
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area - Enhanced Design */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleSendMessage(e);
            }} 
            className="px-6 py-5 relative flex-shrink-0"
            style={{ 
              height: '100px', 
              border: 'none',
              background: 'linear-gradient(180deg, rgba(45, 27, 61, 0.8) 0%, rgba(30, 20, 41, 0.9) 100%)',
              borderTop: '1px solid rgba(255, 255, 255, 0.05)',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
          >
            {/* Animated gradient background */}
            <div className="absolute inset-0 opacity-20">
              <div className="absolute bottom-0 right-0 w-32 h-32 bg-purple-500 rounded-full blur-2xl animate-pulse" />
            </div>
            {/* Emoji Picker */}
            <AnimatePresence>
              {showEmojiPicker && (
                <motion.div
                  ref={emojiPickerRef}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="absolute bottom-full left-0 right-0 mb-2 z-50 flex justify-center"
                >
                  <div className="relative">
                    {/* Close button */}
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(false)}
                      className="absolute -top-2 -right-2 z-10 w-6 h-6 bg-gray-800 hover:bg-gray-700 rounded-full flex items-center justify-center border border-gray-600 transition-colors"
                    >
                      <X className="w-3 h-3 text-white" />
                    </button>
                    <EmojiPicker
                      onEmojiClick={handleEmojiClick}
                      theme="dark"
                      width={320}
                      height={400}
                      searchPlaceholder="Search emojis..."
                      skinTonesDisabled
                      previewConfig={{ showPreview: false }}
                      lazyLoadEmojis={true}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="relative z-10 flex items-center gap-3 bg-gradient-to-r from-white/5 via-purple-500/10 to-white/5 rounded-full px-4 py-3 border border-purple-500/20 focus-within:border-purple-400/50 focus-within:from-white/10 focus-within:via-purple-500/20 focus-within:to-white/10 transition-all duration-300 shadow-lg shadow-purple-500/10 focus-within:shadow-purple-500/20">
              <Button 
                type="button"
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 shrink-0 text-gray-400 hover:text-white hover:bg-transparent p-0"
              >
                <ImageIcon className="w-5 h-5" />
              </Button>
              
              {/* Quick Emoji Buttons */}
              <div className="flex items-center gap-1">
                {/* Thumbs Up Quick Emoji */}
                <button
                  type="button"
                  onClick={() => {
                    setMessage((prev) => prev + '👍');
                    inputRef.current?.focus();
                  }}
                  className="h-7 w-7 flex items-center justify-center text-lg hover:bg-white/10 rounded-full transition-all hover:scale-110 active:scale-95"
                  title="Add 👍"
                >
                  👍
                </button>
                
                {/* Water Droplets Quick Emoji */}
                <button
                  type="button"
                  onClick={() => {
                    setMessage((prev) => prev + '💦');
                    inputRef.current?.focus();
                  }}
                  className="h-7 w-7 flex items-center justify-center text-lg hover:bg-white/10 rounded-full transition-all hover:scale-110 active:scale-95"
                  title="Add 💦"
                >
                  💦
                </button>
                
                {/* Emoji Picker Button */}
                <Button 
                  type="button"
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className={`h-8 w-8 shrink-0 hover:bg-transparent p-0 transition-colors ${
                    showEmojiPicker 
                      ? 'text-yellow-400 hover:text-yellow-300' 
                      : 'text-gray-400 hover:text-yellow-400'
                  }`}
                >
                  <Smile className="w-5 h-5" />
                </Button>
              </div>
              
              <Input
                ref={inputRef}
                placeholder="Add a comment..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (message.trim() && token && !isSubmitting) {
                      handleSendMessage(e);
                    }
                  }
                }}
                disabled={!token || isSubmitting}
                className="border-0 bg-transparent text-white placeholder:text-gray-500 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none h-8 text-sm"
              />
              <Button
                type="submit"
                size="sm"
                disabled={!message.trim() || !token || isSubmitting}
                className="relative overflow-hidden bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 hover:from-purple-500 hover:via-pink-500 hover:to-purple-500 text-white rounded-full px-5 h-9 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/40 hover:shadow-purple-500/60 transition-all font-semibold group"
              >
                {/* Shimmer effect */}
                <motion.div
                  animate={{
                    x: ['-100%', '100%'],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                />
                <span className="relative z-10 flex items-center gap-2">
                  {isSubmitting ? (
                    <div className="flex gap-1">
                      <span className="w-1 h-1 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1 h-1 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1 h-1 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                      Post
                    </>
                  )}
                </span>
              </Button>
            </div>
            
            {!token && (
              <p className="text-center text-xs text-gray-500 mt-2">
                Please login to post comments
              </p>
            )}
          </form>
            </motion.div>

          {/* Hide scrollbar and remove dialog overlay blur */}
          <style jsx global>{`
            .chat-messages-scroll::-webkit-scrollbar {
              display: none;
            }
            /* Remove blur from dialog overlay for this modal */
            [data-slot="dialog-overlay"] {
              backdrop-filter: none !important;
              -webkit-backdrop-filter: none !important;
              background: transparent !important;
            }
            /* Prevent form outline and borders on submit */
            form:focus-within {
              outline: none !important;
              border: none !important;
            }
            form *:focus {
              outline: none !important;
            }
            /* Remove all borders from comment panel */
            [data-comment-panel] {
              border: none !important;
              outline: none !important;
            }
            [data-comment-panel] * {
              border-top: none !important;
              border-bottom: none !important;
    border-left: none !important;
    border-right: none !important;
            }
            /* Ensure full screen coverage and visibility */
            [data-comment-panel] {
              margin: 0 !important;
              padding: 0 !important;
              top: 0 !important;
              right: 0 !important;
              height: 100vh !important;
              visibility: visible !important;
              opacity: 1 !important;
              display: flex !important;
              z-index: 1000 !important;
            }
            /* Ensure DialogContent doesn't hide the panel */
            [data-slot="dialog-content"] {
              z-index: 1000 !important;
              pointer-events: auto !important;
            }
          `}</style>
        </DialogContent>
      </Dialog>
      )}
    </AnimatePresence>
  );
};

export default ChatStyleCommentModal;

