/**
 * useCommentSocket Hook
 * Manages Socket.IO connection and real-time comment events
 */

'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { getSocket } from '@/lib/socket';
import { BASE_API_URL } from '@/lib/api/routes';
import { getToken } from '@/lib/utils/auth';

/**
 * Custom hook for managing comment WebSocket connection
 * @param {Object} options - Hook options
 * @param {string} options.token - Authentication token
 * @param {number} [options.contentId] - Content ID to join room for
 * @param {Function} [options.onNewComment] - Callback for new comment events
 * @param {Function} [options.onCommentLiked] - Callback for comment liked events
 * @param {Function} [options.onCommentDeleted] - Callback for comment deleted events
 * @param {Function} [options.onContentLiked] - Callback for content liked events
 * @param {Function} [options.onCommentCountUpdated] - Callback for comment count updates
 * @param {Function} [options.onError] - Callback for error events
 * @returns {Object} Socket methods and connection status
 */
export const useCommentSocket = ({
  token,
  contentId,
  onNewComment,
  onCommentLiked,
  onCommentDeleted,
  onContentLiked,
  onCommentCountUpdated,
  onError,
}) => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [socketConnected, setSocketConnected] = useState(false);
  const [userId, setUserId] = useState(null); // ✅ Track userId from socket connection
  const hasJoinedRoomRef = useRef(false);
  const currentRoomRef = useRef(null); // ✅ Track which room we're currently in

  // Initialize socket connection
  useEffect(() => {
    if (!token) {
      // ✅ If token is removed, don't disconnect - just mark as not connected
      // This allows the connection to persist when dialog closes/reopens
      return;
    }

    const socket = getSocket(token);
    socketRef.current = socket;
    
    // ✅ Only set connecting if not already connected
    if (!socket.connected && connectionStatus !== 'connected') {
      setConnectionStatus('connecting');
    }

    // Connection events - set connected immediately
    // ✅ Check if already connected (socket might persist across dialog open/close)
    if (socket.connected) {
      setConnectionStatus('connected');
      setIsConnected(true);
      setSocketConnected(true);
    }
    
    socket.on('connect', () => {
      setConnectionStatus('connected');
      setIsConnected(true);
      setSocketConnected(true); // ✅ Track actual socket connection
    });

    // ✅ NEW: Connection confirmation from backend
    socket.on('connected', (data) => {
      setConnectionStatus('connected');
      setIsConnected(true);
      setSocketConnected(true); // ✅ Track actual socket connection
      // ✅ Extract userId from connection confirmation
      if (data?.userId) {
        setUserId(data.userId);
      }
    });
    
    // ✅ NEW: Handle connection errors
    socket.on('connect_error', (error) => {
      setConnectionStatus('error');
      setIsConnected(false);
      setSocketConnected(false);
      onError?.('Failed to connect to server');
    });

    // ✅ IMPROVED: Better disconnect handling
    socket.on('disconnect', (reason) => {
      setIsConnected(false);
      setSocketConnected(false); // ✅ Track actual socket disconnection
      hasJoinedRoomRef.current = false;
      currentRoomRef.current = null; // ✅ Clear room tracking on disconnect
      
      if (reason === 'io server disconnect') {
        // Server disconnected, need to reconnect manually
        setConnectionStatus('disconnected');
        socket.connect();
      } else if (reason === 'transport close') {
        // Connection lost, will auto-reconnect
        setConnectionStatus('reconnecting');
      } else {
        setConnectionStatus('disconnected');
      }
    });

    // ✅ NEW: Handle reconnection
    socket.on('reconnect', (attemptNumber) => {
      setConnectionStatus('connected');
      setIsConnected(true);
      setSocketConnected(true); // ✅ Track actual socket reconnection
      // Rejoin room if needed
      if (contentId) {
        socket.emit('join-content', { contentId }, (response) => {
          if (response?.success) {
            hasJoinedRoomRef.current = true;
          }
        });
      }
    });

    // ✅ NEW: Handle reconnection attempts
    socket.on('reconnect_attempt', (attemptNumber) => {
      setConnectionStatus('reconnecting');
    });

    // ✅ NEW: Handle reconnection errors
    socket.on('reconnect_error', (error) => {
      setConnectionStatus('error');
      onError?.('Reconnection failed');
    });

    // ✅ NEW: Ping/pong for connection stability
    socket.on('pong', () => {
      // Server responded to ping - connection is alive
      // No action needed, just confirms connection is stable
    });

    // Real-time events
    socket.on('new-comment', (comment) => {
      onNewComment?.(comment);
    });

    socket.on('comment-liked', (data) => {
      onCommentLiked?.(data);
    });

    socket.on('comment-deleted', (data) => {
      onCommentDeleted?.(data);
    });

    socket.on('content-liked', (data) => {
      onContentLiked?.(data);
    });

    // ✅ NEW: Comment count updates
    socket.on('comment-count-updated', (data) => {
      onCommentCountUpdated?.(data);
    });

    socket.on('error', (error) => {
      const errorMessage = error?.message || error?.error || 'Unknown error';
      onError?.(errorMessage);
    });

    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.off('connected');
        socketRef.current.off('connect');
        socketRef.current.off('disconnect');
        socketRef.current.off('reconnect');
        socketRef.current.off('reconnect_attempt');
        socketRef.current.off('reconnect_error');
        socketRef.current.off('pong');
        socketRef.current.off('new-comment');
        socketRef.current.off('comment-liked');
        socketRef.current.off('comment-deleted');
        socketRef.current.off('content-liked');
        socketRef.current.off('comment-count-updated');
        socketRef.current.off('error');
      }
    };
  }, [token, onNewComment, onCommentLiked, onCommentDeleted, onContentLiked, onCommentCountUpdated, onError, contentId]);

  // Join content room when contentId changes (only if contentId is provided)
  useEffect(() => {
    // ✅ If contentId becomes undefined/null (dialog closed), leave the room
    if (!contentId && hasJoinedRoomRef.current && socketRef.current && currentRoomRef.current) {
      const roomToLeave = currentRoomRef.current;
      socketRef.current.emit('leave-content', { contentId: roomToLeave }, () => {
        console.log(`👋 Left room: content-${roomToLeave} (dialog closed)`);
      });
      hasJoinedRoomRef.current = false;
      currentRoomRef.current = null;
      return;
    }
    
    // ✅ Don't join if contentId is undefined/null or not connected
    if (!socketRef.current || !contentId || connectionStatus !== 'connected') {
      return;
    }
    
    // ✅ If already joined to this room, don't join again
    if (hasJoinedRoomRef.current && currentRoomRef.current === contentId) {
      return;
    }
    
    // ✅ If joined to a different room, leave it first
    if (hasJoinedRoomRef.current && currentRoomRef.current && currentRoomRef.current !== contentId) {
      const oldRoom = currentRoomRef.current;
      socketRef.current.emit('leave-content', { contentId: oldRoom }, () => {
        console.log(`👋 Left previous room: content-${oldRoom}`);
      });
      hasJoinedRoomRef.current = false;
      currentRoomRef.current = null;
    }

    // Add timeout to prevent hanging
    const timeoutId = setTimeout(() => {
      if (!hasJoinedRoomRef.current) {
        console.warn('⚠️ Room join timeout - connection may still work');
        // Don't set error, just log - connection is still active
      }
    }, 5000); // 5 second timeout

    socketRef.current.emit('join-content', { contentId }, (response) => {
      clearTimeout(timeoutId);
      
      if (response?.success) {
        hasJoinedRoomRef.current = true;
        currentRoomRef.current = contentId; // ✅ Track which room we joined
      } else {
        // Don't show error to user if it's a backend issue - connection is still active
        // Only show error if it's a critical issue
        if (response?.error && !response.error.includes('rooms') && !response.error.includes('undefined')) {
          onError?.(response.error);
        } else {
          console.warn('⚠️ Room join failed but connection is active:', response?.error);
          // Mark as joined anyway - connection works, just room management has issues
          // This allows comments to still work via auto-join on create
          hasJoinedRoomRef.current = true;
          currentRoomRef.current = contentId; // ✅ Track even if backend had issues
        }
      }
    });
    
    // Fallback: If no response after timeout, assume connection works
    // (backend error prevents callback but socket is still connected)
    const fallbackTimeout = setTimeout(() => {
      if (!hasJoinedRoomRef.current && socketRef.current?.connected) {
        console.warn('⚠️ Room join timeout - assuming connection works');
        hasJoinedRoomRef.current = true; // Allow comments to work
        currentRoomRef.current = contentId; // ✅ Track room even on timeout
      }
    }, 3000);

    // Leave room on cleanup (when contentId changes to a different value or component unmounts)
    return () => {
      clearTimeout(timeoutId);
      clearTimeout(fallbackTimeout);
      
      // ✅ Only leave if we actually joined this specific room and it's still the current room
      if (socketRef.current && contentId && hasJoinedRoomRef.current && currentRoomRef.current === contentId) {
        // Use timeout to prevent hanging on leave
        const leaveTimeout = setTimeout(() => {
          console.warn('⚠️ Leave room timeout');
        }, 2000);
        
        socketRef.current.emit('leave-content', { contentId }, () => {
          clearTimeout(leaveTimeout);
        });
        hasJoinedRoomRef.current = false;
        currentRoomRef.current = null;
      }
    };
  }, [contentId, connectionStatus, onError]);

  // Create comment via REST API (backend broadcasts via WebSocket)
  const createComment = useCallback(
    async (payload) => {
      // Get token from multiple sources for reliability (works for both fan and creator)
      const authToken = getToken() || socketRef.current?.auth?.token;
      
      if (!authToken) {
        console.error('❌ No authentication token found for comment creation');
        onError?.('Please login to post comments');
        return null;
      }

      try {
        const response = await fetch(`${BASE_API_URL}/comment`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Failed to create comment' }));
          onError?.(errorData.error || errorData.message || 'Failed to create comment');
          return null;
        }

        const comment = await response.json();
        // ✅ Comment will be broadcasted via WebSocket and handled by onNewComment
        // Return the comment for immediate UI update
        return comment;
      } catch (error) {
        onError?.('Failed to create comment. Please try again.');
        return null;
      }
    },
    [onError]
  );

  // Like comment
  const likeComment = useCallback(
    async (commentId, contentId) => {
      if (!socketRef.current || connectionStatus !== 'connected') {
        onError?.('Not connected to WebSocket');
        return null;
      }

      return new Promise((resolve) => {
        socketRef.current?.emit(
          'like-comment',
          { commentId, contentId },
          (response) => {
            if (response?.success && response?.likesCount !== undefined) {
              resolve(response.likesCount);
            } else {
              onError?.(response?.error || 'Failed to like comment');
              resolve(null);
            }
          }
        );
      });
    },
    [connectionStatus, onError]
  );

  // Delete comment via REST API (backend broadcasts via WebSocket)
  const deleteComment = useCallback(
    async (commentId, contentId) => {
      // Get token from multiple sources for reliability (works for both fan and creator)
      const authToken = getToken() || socketRef.current?.auth?.token;
      
      if (!authToken) {
        onError?.('Please login to delete comments');
        return false;
      }

      try {
        const response = await fetch(`${BASE_API_URL}/comment/${commentId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${authToken}`,
          },
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Failed to delete comment' }));
          onError?.(errorData.error || errorData.message || 'Failed to delete comment');
          return false;
        }

        const result = await response.json();
        // ✅ Comment deletion will be broadcasted via WebSocket and handled by onCommentDeleted
        return result.deleted === true;
      } catch (error) {
        onError?.('Failed to delete comment. Please try again.');
        return false;
      }
    },
    [onError]
  );

  // Like/Unlike content
  const likeContent = useCallback(
    async (contentId, likeStatus) => {
      if (!socketRef.current || connectionStatus !== 'connected') {
        onError?.('Not connected to WebSocket');
        return null;
      }

      return new Promise((resolve) => {
        socketRef.current?.emit(
          'like-content',
          { contentId, likeStatus },
          (response) => {
            if (response?.success && response?.likesCount !== undefined) {
              resolve({
                likesCount: response.likesCount,
                likeStatus: response.likeStatus ?? likeStatus,
              });
            } else {
              onError?.(response?.error || 'Failed to like content');
              resolve(null);
            }
          }
        );
      });
    },
    [connectionStatus, onError]
  );

  // ✅ Check if socket is actually connected (regardless of React state)
  // This ensures we detect connection even when dialog reopens
  const actualSocketConnected = socketRef.current?.connected || false;
  
  // ✅ Update socketConnected state if socket is actually connected but state says otherwise
  useEffect(() => {
    if (actualSocketConnected && !socketConnected && socketRef.current) {
      setSocketConnected(true);
      setIsConnected(true);
      if (connectionStatus !== 'connected') {
        setConnectionStatus('connected');
      }
    }
  }, [actualSocketConnected, socketConnected, connectionStatus]);

  return {
    isConnected: connectionStatus === 'connected' || actualSocketConnected, // ✅ Allow if socket is connected
    connectionStatus, // ✅ NEW: Return detailed status
    socketConnected: actualSocketConnected, // ✅ NEW: Return actual socket connection state
    userId, // ✅ NEW: Return userId from socket connection
    createComment,
    likeComment,
    deleteComment,
    likeContent,
  };
};

