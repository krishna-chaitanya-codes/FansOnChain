/**
 * CommentSection Component
 * Main component for displaying and managing comments with real-time updates
 */

'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useCommentSocket } from '@/hooks/useCommentSocket';
import { CommentList } from './CommentList';
import { CommentForm } from './CommentForm';
import { getToken } from '@/lib/utils/auth';
import { BASE_API_URL } from '@/lib/api/routes';
import { AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Comment Section Component
 * @param {Object} props
 * @param {number} props.contentId - Content/Post ID
 * @param {string} [props.token] - Authentication token (optional, will get from storage if not provided)
 * @param {number} [props.currentUserId] - Current user ID (optional, will try to extract from token)
 * @param {Array} [props.initialComments] - Initial comments to display (optional, will fetch if not provided)
 * @param {boolean} [props.isActive] - Whether the component is active (dialog open). If false, won't join room.
 */
export const CommentSection = ({
  contentId,
  token: providedToken,
  currentUserId: providedCurrentUserId,
  initialComments: providedInitialComments,
  isActive = true, // ✅ NEW: Control room joining based on dialog state
}) => {

  const [comments, setComments] = useState(providedInitialComments || []);
  const [commentCount, setCommentCount] = useState(providedInitialComments?.length || 0);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(!providedInitialComments);
  const [token, setToken] = useState(providedToken || null); // ✅ Use state for token
  const commentListRef = useRef(null);

  // ✅ Get token from storage if not provided (use useEffect to ensure it runs after mount)
  useEffect(() => {
    if (providedToken) {
      setToken(providedToken);
      return;
    }
    
    // Try to get token from storage
    if (typeof window !== 'undefined') {
      const storedToken = getToken();
      if (storedToken) {
        setToken(storedToken);
      }
    }
  }, [providedToken]);

  // Extract user ID from token if not provided
  const getCurrentUserId = () => {
    if (providedCurrentUserId) return providedCurrentUserId;
    if (!token) return null;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      // ✅ Try multiple possible field names for userId
      return payload.userId || payload.id || payload.sub || payload.user?.id || null;
    } catch (e) {
      console.warn('Failed to parse token for userId:', e);
      return null;
    }
  };

  const currentUserId = getCurrentUserId();

  // Fetch initial comments if not provided
  useEffect(() => {
    if (providedInitialComments) {
      setComments(providedInitialComments);
      setLoading(false);
      return;
    }

    if (!token || !contentId || isNaN(contentId)) {
      setLoading(false);
      return;
    }

    const fetchComments = async () => {
      try {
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
        setComments(commentsArray);
        setCommentCount(commentsArray.length);
      } catch (error) {
        console.error('Error fetching comments:', error);
        toast.error('Failed to load comments');
      } finally {
        setLoading(false);
      }
    };

    fetchComments();
  }, [contentId, token, providedInitialComments]);

  // Handle new comment from WebSocket
  const handleNewComment = useCallback((comment) => {
    setComments((prev) => {
      // Check if comment already exists (avoid duplicates)
      if (prev.some((c) => c.id === comment.id)) {
        return prev;
      }
      return [comment, ...prev];
    });

    // Also update via ref if available
    if (commentListRef.current?.addComment) {
      commentListRef.current.addComment(comment);
    }
  }, []);

  // Handle comment liked
  const handleCommentLiked = useCallback((data) => {
    setComments((prev) =>
      prev.map((comment) =>
        comment.id === data.commentId
          ? { ...comment, likesCount: data.likesCount }
          : comment
      )
    );

    // Also update via ref if available
    if (commentListRef.current?.updateComment) {
      commentListRef.current.updateComment(data.commentId, {
        likesCount: data.likesCount,
      });
    }
  }, []);

  // Handle comment deleted
  const handleCommentDeleted = useCallback((data) => {
    setComments((prev) => prev.filter((comment) => comment.id !== data.commentId));
    // Count will be updated via comment-count-updated event, but also update optimistically
    setCommentCount((prev) => Math.max(0, prev - 1));
  }, []);

  // ✅ NEW: Handle comment count updates
  const handleCommentCountUpdated = useCallback((data) => {
    // Handle both string and number contentId
    const eventContentId = String(data.contentId || data.content_id || '');
    const currentContentId = String(contentId);
    
    if (eventContentId === currentContentId || Number(eventContentId) === Number(contentId)) {
      const newCount = data.commentCount || data.count || 0;
      setCommentCount(newCount);
    }
  }, [contentId]);

  // Memoize socket hook parameters to prevent unnecessary re-initializations
  const socketToken = useMemo(() => {
    return token && contentId && !isNaN(contentId) ? token : null;
  }, [token, contentId]);

  const socketContentId = useMemo(() => {
    return isActive && contentId && !isNaN(contentId) ? Number(contentId) : undefined;
  }, [isActive, contentId]);

  // Initialize WebSocket connection (only if we have valid contentId and token)
  // ✅ Only join room if component is active (dialog is open)
  const { createComment, likeComment, deleteComment, isConnected, connectionStatus, socketConnected, userId: socketUserId } = useCommentSocket({
    token: socketToken,
    contentId: socketContentId, // ✅ Only join if active
    onNewComment: handleNewComment,
    onCommentLiked: handleCommentLiked,
    onCommentDeleted: handleCommentDeleted,
    onCommentCountUpdated: handleCommentCountUpdated, // ✅ NEW
    onError: (errorMessage) => {
      setError(errorMessage);
      toast.error(errorMessage);
    },
  });
  
  // ✅ Use userId from socket connection, fallback to token parsing, then to provided prop
  const effectiveUserId = socketUserId || currentUserId || providedCurrentUserId;
  
  // ✅ Allow comments if socket is connected, even if room join hasn't completed
  // Also check if token exists (socket will connect once token is available)
  const canPostComments = (isConnected || socketConnected) && !!token;

  // Create comment handler
  const handleCreateComment = useCallback(
    async (commentText) => {
      if (!canPostComments) {
        const errorMsg = 'Not connected. Please wait for connection...';
        setError(errorMsg);
        toast.error(errorMsg);
        return;
      }

      if (!commentText.trim()) {
        return;
      }

      const newComment = await createComment({
        contentId,
        commentText,
        commentFor: 'content',
      });

      if (!newComment) {
        const errorMsg = 'Failed to create comment';
        setError(errorMsg);
        toast.error(errorMsg);
      } else {
        setError(null);
        toast.success('Comment posted!');
      }
    },
    [contentId, createComment, canPostComments]
  );

  // Delete comment handler with Instagram-like toast
  const handleDeleteComment = useCallback(
    async (commentId) => {
      // Store the comment for potential undo
      const commentToDelete = comments.find(c => c.id === commentId);
      if (!commentToDelete) return;

      // Optimistically remove comment from UI
      setComments((prev) => prev.filter((comment) => comment.id !== commentId));
      setCommentCount((prev) => Math.max(0, prev - 1));

      // Show toast with undo option
      const toastId = toast('Comment deleted', {
        description: 'You can undo this action',
        action: {
          label: 'Undo',
          onClick: async () => {
            // Restore comment
            setComments((prev) => {
              // Check if comment already exists
              if (prev.some((c) => c.id === commentToDelete.id)) {
                return prev;
              }
              return [commentToDelete, ...prev];
            });
            setCommentCount((prev) => prev + 1);
            toast.dismiss(toastId);
            toast.success('Comment restored');
          },
        },
        duration: 5000,
      });

      // Actually delete the comment
      const success = await deleteComment(commentId, contentId);
      
      if (!success) {
        // If deletion failed, restore the comment
        setComments((prev) => {
          if (prev.some((c) => c.id === commentToDelete.id)) {
            return prev;
          }
          return [commentToDelete, ...prev];
        });
        setCommentCount((prev) => prev + 1);
        toast.dismiss(toastId);
        toast.error('Failed to delete comment');
      } else {
        // Dismiss the toast after a delay if not undone
        setTimeout(() => {
          toast.dismiss(toastId);
        }, 5000);
      }
    },
    [contentId, deleteComment, comments]
  );

  // Get ref to comment list for real-time updates
  useEffect(() => {
    if (typeof window !== 'undefined' && window.__commentListRef) {
      commentListRef.current = window.__commentListRef;
    }
  }, []);

  // Add style to hide scrollbar for WebKit browsers
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      .comment-scroll-hide::-webkit-scrollbar {
        display: none;
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  if (loading) {
    return (
      <div className="rounded-[24px] border border-white/10 bg-white/5 p-6">
        <div className="text-center py-8 text-white/50">Loading comments...</div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="rounded-[24px] border border-white/10 bg-white/5 p-6">
        <div className="text-center py-8 text-white/50">
          Please login to view and post comments
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[24px] border border-white/10 bg-white/5 shadow-[0_25px_45px_rgba(16,8,32,0.45)] overflow-hidden">

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-500/10 border-l-4 border-red-500 text-red-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">{error}</span>
          </div>
          <button
            onClick={() => setError(null)}
            className="text-red-200 hover:text-red-100 text-lg"
          >
            ×
          </button>
        </div>
      )}

      {/* Connection Status Warning */}
      {connectionStatus !== 'connected' && (
        <div className={`p-4 border-l-4 flex items-center gap-2 ${
          connectionStatus === 'reconnecting' 
            ? 'bg-yellow-500/10 border-yellow-500 text-yellow-200'
            : connectionStatus === 'error'
            ? 'bg-red-500/10 border-red-500 text-red-200'
            : 'bg-yellow-500/10 border-yellow-500 text-yellow-200'
        }`}>
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm">
            {connectionStatus === 'connecting' && 'Connecting to real-time updates...'}
            {connectionStatus === 'reconnecting' && 'Reconnecting...'}
            {connectionStatus === 'disconnected' && 'Disconnected. Attempting to reconnect...'}
            {connectionStatus === 'error' && 'Connection error. Please refresh the page.'}
          </span>
        </div>
      )}
      
      {/* Comment List - Hidden scrollbar but scrollable */}
      <div 
        className="max-h-96 overflow-y-auto comment-scroll-hide"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        <CommentList
          comments={comments}
          currentUserId={effectiveUserId ? Number(effectiveUserId) : null} // ✅ Use effective userId
          onDeleteComment={handleDeleteComment}
        />
      </div>

      {/* Comment Form */}
      <CommentForm 
        onSubmit={handleCreateComment} 
        disabled={!canPostComments}
      />
    </div>
  );
};

