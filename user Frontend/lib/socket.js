/**
 * Socket.IO Client Configuration
 * Manages WebSocket connection for real-time features
 */

import { io } from 'socket.io-client';
import { BASE_API_URL } from './api/routes';

let socket = null;

/**
 * Get or create Socket.IO connection
 * @param {string} token - Authentication token
 * @returns {import('socket.io-client').Socket} Socket instance
 */
export const getSocket = (token) => {
  if (socket?.connected) {
    return socket;
  }

  // Use NEXT_PUBLIC_WS_URL env variable first, then BASE_API_URL, then fallback
  // Convert HTTP URL to WebSocket URL if needed
  let wsUrl = process.env.NEXT_PUBLIC_WS_URL || BASE_API_URL || 'http://localhost:3002';
  
  // If URL is HTTP/HTTPS, convert to WS/WSS
  if (wsUrl.startsWith('http://')) {
    wsUrl = wsUrl.replace('http://', 'ws://');
  } else if (wsUrl.startsWith('https://')) {
    wsUrl = wsUrl.replace('https://', 'wss://');
  }
  
  // If URL doesn't start with ws:// or wss://, assume it's a base URL and add ws://
  if (!wsUrl.startsWith('ws://') && !wsUrl.startsWith('wss://')) {
    // If it's localhost or 127.0.0.1, use ws://, otherwise use wss://
    if (wsUrl.includes('localhost') || wsUrl.includes('127.0.0.1')) {
      wsUrl = `ws://${wsUrl.replace(/^https?:\/\//, '')}`;
    } else {
      wsUrl = `wss://${wsUrl.replace(/^https?:\/\//, '')}`;
    }
  }

  // Ensure we're connecting to the /realtime namespace
  const socketUrl = wsUrl.endsWith('/realtime') ? wsUrl : `${wsUrl}/realtime`;

  socket = io(socketUrl, {
    auth: {
      token: token, // ✅ REQUIRED: Token must be in auth object
    },
    transports: ['websocket', 'polling'], // ✅ REQUIRED: Support both transports
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
    timeout: 20000, // ✅ NEW: Connection timeout
    // ✅ NEW: Enable ping/pong for connection stability
    forceNew: false, // Reuse connection if available
    // Suppress connection errors in console if backend is not available
    autoConnect: true,
  });

  // Add error handler to suppress localhost connection errors
  socket.on('connect_error', (error) => {
    const errorMsg = error.message || '';
    // Suppress localhost/connection refused errors (backend might not be running locally)
    if (!errorMsg.includes('localhost') && 
        !errorMsg.includes('127.0.0.1') && 
        !errorMsg.includes('ECONNREFUSED') &&
        !errorMsg.includes('WebSocket is closed')) {
      console.error('❌ Socket connection error:', error.message);
    }
  });

  return socket;
};

/**
 * Disconnect Socket.IO connection
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

/**
 * Check if socket is connected
 * @returns {boolean} True if connected
 */
export const isSocketConnected = () => {
  return socket?.connected || false;
};

