/**
 * useNotificationSocket Hook
 * Manages Socket.IO connection for real-time notification events
 */

'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { getSocket } from '@/lib/socket';

/**
 * Custom hook for managing notification WebSocket connection
 * @param {Object} options - Hook options
 * @param {string} options.token - Authentication token
 * @param {Function} [options.onNewNotification] - Callback for new notification events
 * @param {Function} [options.onNotificationRead] - Callback for notification read events
 * @param {Function} [options.onNotificationCountUpdated] - Callback for notification count updates
 * @param {Function} [options.onError] - Callback for error events
 * @returns {Object} Socket connection status
 */
export const useNotificationSocket = ({
  token,
  onNewNotification,
  onNotificationRead,
  onNotificationCountUpdated,
  onError,
}) => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const hasJoinedRoomRef = useRef(false);

  // Initialize socket connection
  useEffect(() => {
    if (!token) {
      return;
    }

    const socket = getSocket(token);
    socketRef.current = socket;
    
    if (!socket.connected && connectionStatus !== 'connected') {
      setConnectionStatus('connecting');
    }

    // Check if already connected
    if (socket.connected) {
      setConnectionStatus('connected');
      setIsConnected(true);
      
      // Join notification room if not already joined
      if (!hasJoinedRoomRef.current) {
        socket.emit('join-notifications', {}, (response) => {
          if (response?.success) {
            hasJoinedRoomRef.current = true;
          }
        });
      }
    }
    
    socket.on('connect', () => {
      setConnectionStatus('connected');
      setIsConnected(true);
      
      // Join notification room when connected
      socket.emit('join-notifications', {}, (response) => {
        if (response?.success) {
          hasJoinedRoomRef.current = true;
        }
      });
    });

    socket.on('connected', (data) => {
      setConnectionStatus('connected');
      setIsConnected(true);
      
      // Join notification room
      socket.emit('join-notifications', {}, (response) => {
        if (response?.success) {
          hasJoinedRoomRef.current = true;
        }
      });
    });
    
    socket.on('connect_error', (error) => {
      console.error('❌ Notification connection error:', error);
      setConnectionStatus('error');
      setIsConnected(false);
      onError?.('Failed to connect to notification server');
    });

    socket.on('disconnect', (reason) => {
      setIsConnected(false);
      hasJoinedRoomRef.current = false;
      
      if (reason === 'io server disconnect') {
        setConnectionStatus('disconnected');
      } else {
        setConnectionStatus('reconnecting');
      }
    });

    socket.on('reconnect', (attemptNumber) => {
      setConnectionStatus('connected');
      setIsConnected(true);
      
      // Rejoin notification room
      socket.emit('join-notifications', {}, (response) => {
        if (response?.success) {
          hasJoinedRoomRef.current = true;
        }
      });
    });

    socket.on('reconnect_attempt', (attemptNumber) => {
      setConnectionStatus('reconnecting');
    });

    socket.on('reconnect_error', (error) => {
      setConnectionStatus('error');
      onError?.('Reconnection failed');
    });

    // ========== NOTIFICATION EVENTS ==========
    
    // New notification received
    socket.on('new-notification', (notification) => {
      onNewNotification?.(notification);
    });

    // Notification marked as read
    socket.on('notification-read', (data) => {
      onNotificationRead?.(data);
    });

    // Notification count updated
    socket.on('notification-count-updated', (data) => {
      onNotificationCountUpdated?.(data);
    });

    socket.on('error', (error) => {
      const errorMessage = error?.message || error?.error || 'Unknown error';
      onError?.(errorMessage);
    });

    // Cleanup on unmount
    return () => {
      // Don't disconnect socket as it might be used by other components
      // Just remove event listeners
      if (socketRef.current) {
        socketRef.current.off('connect');
        socketRef.current.off('connected');
        socketRef.current.off('disconnect');
        socketRef.current.off('connect_error');
        socketRef.current.off('reconnect');
        socketRef.current.off('reconnect_attempt');
        socketRef.current.off('reconnect_error');
        socketRef.current.off('new-notification');
        socketRef.current.off('notification-read');
        socketRef.current.off('notification-count-updated');
        socketRef.current.off('error');
      }
    };
  }, [token, onNewNotification, onNotificationRead, onNotificationCountUpdated, onError, connectionStatus]);

  return {
    isConnected: connectionStatus === 'connected',
    connectionStatus,
  };
};

