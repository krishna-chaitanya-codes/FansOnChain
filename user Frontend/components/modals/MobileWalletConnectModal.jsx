/**
 * Mobile Wallet Connect Modal
 * Shows a modal popup on mobile/tablet devices to connect wallet via deep link
 */

'use client';

import { useState, useEffect } from 'react';
import { X, Wallet, Smartphone, ExternalLink, Bug } from 'lucide-react';
import { usePhantomWallet } from '@/hooks/usePhantomWallet';
import { isMobileOrTablet } from '@/lib/utils/deviceDetection';
import { cookieUtils } from '@/lib/cookies';
import { PhantomSessionDebugModal } from './PhantomSessionDebugModal';

/**
 * Check if user is logged in by checking cookies for token and sessionId
 * @returns {boolean} True if user is authenticated
 */
function isUserLoggedIn() {
  if (typeof window === 'undefined') return false;
  
  const token = cookieUtils.getAccessToken();
  const sessionId = cookieUtils.getSessionId();
  
  // User is logged in if both token and sessionId exist
  return !!(token && sessionId);
}

export function MobileWalletConnectModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasShown, setHasShown] = useState(false);
  const [showDebugModal, setShowDebugModal] = useState(false);
  const { isConnected, connect, isConnecting, publicKey, isMobile } = usePhantomWallet();

  useEffect(() => {
    // Only show on mobile/tablet
    if (typeof window === 'undefined') return;
    
    const checkAndShowModal = () => {
      const isMobileDevice = isMobileOrTablet();
      if (!isMobileDevice) {
        setIsOpen(false);
        return;
      }

      // ✅ IMPORTANT: Only show modal if user is logged in (token AND sessionId exist)
      const isLoggedIn = isUserLoggedIn();
      if (!isLoggedIn) {
        setIsOpen(false);
        setHasShown(false);
        // Clear modal shown flag if user logs out
        sessionStorage.removeItem('phantom_modal_shown');
        return;
      }

      // Check if wallet is already connected - if connected, don't show modal
      if (isConnected) {
        setIsOpen(false);
        setHasShown(true);
        // Mark as shown so it doesn't appear again after connection
        sessionStorage.setItem('phantom_modal_shown', 'true');
        return;
      }

      // Check if user has already seen/connected the modal in this session
      const modalShown = sessionStorage.getItem('phantom_modal_shown');
      if (modalShown) {
        setHasShown(true);
        setIsOpen(false);
        return;
      }

      // Show modal after a short delay (only if logged in and not connected)
      // Delay ensures user sees the page first
      setTimeout(() => {
        setIsOpen(true);
      }, 1000);
    };

    // Initial check
    checkAndShowModal();

    // Listen for resize events to handle orientation changes
    window.addEventListener('resize', checkAndShowModal);
    window.addEventListener('orientationchange', checkAndShowModal);

    // Also check when auth state might change (polling every 2 seconds)
    const authCheckInterval = setInterval(() => {
      checkAndShowModal();
    }, 2000);

    return () => {
      window.removeEventListener('resize', checkAndShowModal);
      window.removeEventListener('orientationchange', checkAndShowModal);
      clearInterval(authCheckInterval);
    };
  }, [isConnected]);

  // Close modal if wallet gets connected
  useEffect(() => {
    if (isConnected && isOpen) {
      setIsOpen(false);
      setHasShown(true);
      // Mark as shown so it doesn't appear again after connection
      sessionStorage.setItem('phantom_modal_shown', 'true');
    }
  }, [isConnected, isOpen]);

  const handleConnect = async () => {
    try {
      await connect();
      setIsOpen(false);
      setHasShown(true);
      // Mark as shown so it doesn't appear again after connection
      sessionStorage.setItem('phantom_modal_shown', 'true');
    } catch (error) {
      console.error('Connect error:', error);
      alert(`Failed to connect: ${error.message}`);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setHasShown(true);
    // Don't show again in this session
    sessionStorage.setItem('phantom_modal_shown', 'true');
  };

  if (!isOpen || hasShown || isConnected) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-gradient-to-br from-[#1a0b2e] to-[#2d1b3d] rounded-2xl border border-purple-500/30 shadow-2xl p-6 animate-in fade-in zoom-in duration-300">
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Icon */}
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center shadow-lg">
            <Wallet className="w-8 h-8 text-white" />
          </div>
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-white text-center mb-2">
          Connect Your Wallet
        </h2>

        {/* Description */}
        <p className="text-white/70 text-center mb-6 text-sm">
          Connect your Phantom wallet to access all features and make secure transactions.
        </p>

        {/* Features */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center gap-3 text-white/80 text-sm">
            <div className="w-2 h-2 rounded-full bg-purple-400" />
            <span>Secure transactions</span>
          </div>
          <div className="flex items-center gap-3 text-white/80 text-sm">
            <div className="w-2 h-2 rounded-full bg-pink-400" />
            <span>Access premium content</span>
          </div>
          <div className="flex items-center gap-3 text-white/80 text-sm">
            <div className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>Manage subscriptions</span>
          </div>
        </div>

        {/* Connect button */}
        <button
          onClick={handleConnect}
          disabled={isConnecting}
          className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold py-3 px-6 rounded-xl hover:from-pink-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
        >
          {isConnecting ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <Smartphone className="w-5 h-5" />
              <span>Connect via Phantom App</span>
              <ExternalLink className="w-4 h-4" />
            </>
          )}
        </button>

        {/* Info text */}
        <p className="text-white/50 text-xs text-center mt-4">
          This will open the Phantom app on your device
        </p>

        {/* Debug Button - Always visible for mobile debugging */}
        <button
          onClick={() => setShowDebugModal(true)}
          className="w-full mt-4 bg-gray-700/50 hover:bg-gray-700 text-white/80 text-xs font-medium py-2 px-4 rounded-lg transition-all flex items-center justify-center gap-2 border border-white/10"
        >
          <Bug className="w-3 h-3" />
          <span>Debug Session Data</span>
        </button>
      </div>

      {/* Debug Modal */}
      <PhantomSessionDebugModal 
        open={showDebugModal} 
        onOpenChange={setShowDebugModal} 
      />
    </div>
  );
}

