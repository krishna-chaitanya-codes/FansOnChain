"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, Check, UserPlus, Loader2, Lock, Sparkles, Crown, Star, Zap, X, ArrowRight, CheckCircle2, BadgeCheck, AlertCircle, Shield, CreditCard, Wallet, Copy, ExternalLink, LogOut, Clock, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import Image from "next/image";
import { api } from "@/lib/api/services";
import { API_ROUTES } from "@/lib/api/routes";
import { toast } from "react-hot-toast";
import { HeartAvatar } from "@/components/ui/HeartAvatar";
import Link from "next/link";
import { useSolana } from "@/features/wallet/solana/providers/SolanaProvider";
import { SOLANA_NETWORK, getSolanaRpcUrl, getSolanaCluster, getSplTokenMint, SPL_TOKEN_MINTS } from "@/lib/config/solana";
import { useConnect } from "@wallet-standard/react";
import { getWalletFeature } from "@wallet-standard/ui-features";
import bs58 from "bs58";
import { PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL, Connection, clusterApiUrl } from "@solana/web3.js";
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, TOKEN_PROGRAM_ID, createAssociatedTokenAccountInstruction } from "@solana/spl-token";
import { generatePhantomPaymentUrls, checkOnChainTransaction } from "@/lib/utils/phantom-deeplinks";
import QRCode from "react-qr-code";
import { pollTransactionStatusByReference } from "@/lib/services/TransactionReferenceService";
import { refreshAfterSubscription } from "@/lib/utils/subscriptionRefresh";
import { usePhantomWallet } from '@/hooks/usePhantomWallet';
import { isMobileOrTablet } from '@/lib/utils/deviceDetection';

/**
 * TrendingCreatorCard Component
 * 
 * Reference design: adult-content-homepage CreatorCard
 * 
 * Beautiful card design for trending creators with:
 * - Glass morphism effects (bg-white/10, backdrop-blur-2xl)
 * - Gradient hover shadows
 * - Animated avatar glow rings
 * - Modern rounded-3xl corners
 * - Aspect ratio 4/5 for images
 * - Premium button gradients
 * 
 * Features:
 * - Subscribe/Unsubscribe with tier selection
 * - Follow/Unfollow functionality
 * - Animated heart effect on subscribe
 * - Loading and error states
 * - Tier selection modal
 * 
 * @param {Object} creator - Creator data object
 * @param {number} index - Index for staggered animations
 * @param {boolean} enableHover - Enable hover animations (default: true)
 */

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

export function TrendingCreatorCard({ 
  creator, 
  index = 0,
  enableHover = true,
  className = "",
  onSubscriptionSuccess,
  onFollowSuccess
}) {
  const router = useRouter();
  const { 
    selectedAccount, 
    isConnected: isSolanaConnected, 
    selectedWallet,
    rpc,
    desktopSignAndSendTransaction,
  } = useSolana();
  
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
      // Don't throw - just set publicKey to null so wallet appears disconnected
    }
  }
  
  // Check if wallet is actually connected (Solana or EVM)
  // CRITICAL: Only consider wallet connected if explicitly connected via navbar
  // Strict validation: must have valid address AND be properly connected
  // IMPORTANT: isSolanaConnected from hook might be true even if wallet not actually connected
  // So we need to verify BOTH the hook state AND the actual wallet address
  const isSolanaWalletConnected = Boolean(
    isSolanaConnected && 
    selectedAccount && // Must have selected account
    walletAddress && 
    publicKey && 
    walletAddress.length >= 32 && 
    walletAddress.length <= 44 &&
    publicKey instanceof PublicKey // Must be valid PublicKey instance
  );
  
  // Explicit wallet connection check - must have valid address AND be properly connected
  const isWalletConnected = Boolean(
    isSolanaWalletConnected && walletAddress && publicKey
  );
  
  // Payment method state - only Solana is supported
  const selectedPaymentMethod = useMemo(() => {
    // Don't show any payment method if no wallet is connected
    if (!isWalletConnected) {
      return null;
    }
    
    // If Solana is connected, use Solana
    if (isSolanaWalletConnected && walletAddress && walletAddress.length >= 32 && walletAddress.length <= 44 && publicKey) {
      return 'solana';
    }
    
    // Default: no payment method - don't show anything
    return null;
  }, [isWalletConnected, isSolanaWalletConnected, walletAddress, publicKey]);
  
  // Create connection for transactions
  // Create connection for transactions with better timeout settings
  // Using centralized network configuration
  const connection = new Connection(getSolanaRpcUrl(), {
    commitment: 'confirmed',
    confirmTransactionInitialTimeout: 60000, // 60 seconds timeout
  });
  
  // Wallet connection state
  const [showWalletOptions, setShowWalletOptions] = useState(false);
  const { wallets, setWalletAndAccount } = useSolana();
  
  // ✅ CRITICAL: Use usePhantomWallet for mobile Phantom transactions
  const {
    isConnected: isPhantomMobileConnected,
    publicKey: phantomMobilePublicKey,
    signAndSendTransaction: signAndSendTransactionPhantomMobile,
  } = usePhantomWallet();
  
  // Helper to handle wallet connection - Show wallet options
  const handleWalletConnection = async () => {
    setShowWalletOptions(true);
  };

  // Payment handling functions

  // Poll payment status to track transaction from mobile
  const startPaymentStatusPolling = (paymentId, creatorId, tierId, coin, paymentDetails, connection = null, feePayerAddress = null, trackingInfo = null) => {
    // Clear any existing polling
    if (paymentPollIntervalRef.current) {
      clearInterval(paymentPollIntervalRef.current);
      paymentPollIntervalRef.current = null;
    }

    let pollCount = 0;
    const maxPolls = 120; // Poll for 10 minutes (120 * 5 seconds)
    const pollIntervalMs = 5000; // Poll every 5 seconds

    const intervalId = setInterval(async () => {
      pollCount++;
      
      try {
        // Skip backend status check - using direct blockchain polling only

        // Also check URL for transaction hash (if user returns from callback)
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search);
          const txHash = urlParams.get('signature') || urlParams.get('transactionHash');
          if (txHash && txHash !== transactionHash) {
            clearInterval(intervalId);
            paymentPollIntervalRef.current = null;
            // Verify transaction and send to backend
            verifyTransactionAndConfirmPayment(txHash, creatorId, tierId, coin, paymentDetails);
            return;
          }
        }

        // Check on-chain for Solana Pay URI transactions (if tracking info available)
        // FRONTEND-ONLY: This works without backend
        // Use Helius RPC for better transaction detection
        if (trackingInfo && feePayerAddress && pollCount > 2) {
          // Wait a few polls before checking on-chain (give transaction time to confirm)
          try {
            // Create fresh connection using Helius RPC for transaction checking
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
              maxAgeSeconds: 600, // 10 minutes
            });

            if (onChainTx && onChainTx.signature) {
              // Transaction found on-chain!
              clearInterval(intervalId);
              paymentPollIntervalRef.current = null;
              
              // Verify transaction and send to backend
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
            // Log error but continue polling
            if (pollCount % 6 === 0) { // Log every 30 seconds
              console.log('On-chain check error:', onChainError.message);
            }
          }
        }

        // Update status message
        if (pollCount === 1) {
          setPaymentStatus('processing');
          setPaymentStatusMessage('Waiting for transaction confirmation...');
        } else if (pollCount > 10) {
          setPaymentStatusMessage(`Checking payment status... (${Math.floor(pollCount * pollIntervalMs / 1000)}s)`);
        }

      } catch (error) {
        // If status check fails, continue polling (might be network issue)
        if (pollCount % 6 === 0) { // Log every 30 seconds
          console.log('Payment status check:', error.message);
        }
      }

      // Stop polling after max attempts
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

    // Cleanup on unmount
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

      // Verify transaction exists on-chain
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

      // Transaction verified! Now send to backend
      setPaymentStatusMessage('Transaction confirmed! Sending to backend...');

      // Prepare request body according to backend format
      // Format matches: POST /transactions/confirm-payment
      const confirmPaymentData = {
        creatorId: Number(creatorId),
        tierId: Number(tierId),
        autoRenew: true,
        paymentMethod: "solana", // "solana" for Solana payments, "evm" for EVM payments
        transactionHash: txHash,
        payments: {
          creator: {
            id: paymentDetails.creator?.id || Number(creatorId),
            walletAddress: paymentDetails.creator.walletAddress,
            amount: paymentDetails.creatorAmount,
            coin: coin.toUpperCase(), // "SOL", "USDC", "USDT"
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


      // Call backend to confirm payment
      const result = await api.confirmPayment(confirmPaymentData);


      // Success!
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

      // Refresh APIs after successful subscription
      refreshAfterSubscription(creator.creatorId);
      
      // Call subscription success callback to refresh trending creators data
      // This updates the subscribe button to show "subscribed" status
      if (onSubscriptionSuccess) {
        onSubscriptionSuccess({
          creatorId: creator.creatorId,
          transactionId: result.transactionId,
          transactionHash: txHash,
        });
      }
      
      // Auto-close modal after 3 seconds and redirect
      setTimeout(() => {
        setShowPaymentModal(false);
        router.push(`/fan/dashboard/subscriptions`);
      }, 3000);

    } catch (error) {
      // Handle 401/403 auth errors gracefully - don't trigger automatic logout
      const status = error.response?.status;
      if (status === 401 || status === 403) {
        const errorMessage = error.response?.data?.message || 'Please log in again to complete subscription';
        setPaymentStatus('failed');
        setPaymentStatusMessage(errorMessage);
        toast.error(errorMessage);
        return; // Don't show generic error, return early
      }
      
      console.error('Payment verification/confirmation error:', error);
      setPaymentStatus('failed');
      const errorMessage = error.response?.data?.message || error.message || 'Failed to verify payment';
      setPaymentStatusMessage(errorMessage);
      toast.error(errorMessage);
    }
  };


  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (paymentPollIntervalRef.current) {
        clearInterval(paymentPollIntervalRef.current);
        paymentPollIntervalRef.current = null;
      }
    };
  }, []);

  const handleNavigateToProfile = () => {
    if (!creator.creatorId) {
      return;
    }
    router.push(`/profile/${creator.creatorId}`);
  };
  
  // Extract first letter for avatar initial
  const avatarInitial = creator.name ? creator.name.charAt(0).toUpperCase() : "?";
  
  // Token-based profile image URL - use secure proxy route
  const [avatarSrc, setAvatarSrc] = useState(creator.avatarSrc || '');
  
  // Token-based content media URL - use secure proxy route
  const [bannerSrc, setBannerSrc] = useState(creator.bannerSrc || '');
  
  // For videos (contentPreviewType === "thumbnail"), extract thumbnail from media API response
  const [thumbnailUrlFromMedia, setThumbnailUrlFromMedia] = useState(null);
  
  // Check if this is a video based on contentPreviewType
  const isVideo = creator.contentPreviewType === 'thumbnail';
  
  // Set auth token in cookie and use secure proxy routes for profile images and content media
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
      
      // Use secure proxy route for profile images if creatorId is available
      // This route has security checks to prevent direct access
      if (creator.creatorId) {
        const proxyUrl = `/api/profile-image?userId=${creator.creatorId}`;
        setAvatarSrc(proxyUrl);
      } else {
        // Fallback to passed avatarSrc if no creatorId
        setAvatarSrc(creator.avatarSrc || '');
      }
      
      // Use secure proxy route for content media if contentId is available
      // For videos (contentPreviewType === "thumbnail"), use type=media and extract thumbnail from response
      // For images, use type=media (same as before)
      if (creator.contentId) {
        // Always use type=media (both for images and videos)
        // For videos, thumbnail will be extracted from the media API response
        const contentProxyUrl = `/api/content-media?contentId=${creator.contentId}&type=media`;
        setBannerSrc(contentProxyUrl);
      } else {
        // Fallback to passed bannerSrc if no contentId
        // Note: This won't have the same security until backend includes contentId
        setBannerSrc(creator.bannerSrc || '');
      }
    };
    
    setupSecureMedia();
  }, [creator.creatorId, creator.avatarSrc, creator.contentId, creator.bannerSrc, creator.contentPreviewType]);
  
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
        console.error('TrendingCreatorCard: Error fetching thumbnail from media API:', error);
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
  
  // Subscription state management
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(creator.isSubscribed || false);
  const [showTierModal, setShowTierModal] = useState(false);
  const [tiers, setTiers] = useState([]);
  const [isLoadingTiers, setIsLoadingTiers] = useState(false);
  const [floatingHearts, setFloatingHearts] = useState([]);
  const [isRedirecting, setIsRedirecting] = useState(false);
  
  // Payment modal state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPaymentConfirmation, setShowPaymentConfirmation] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [selectedTier, setSelectedTier] = useState(null);
  // User-selected token for Solana payments (SOL, USDT, USDC)
  const [selectedToken, setSelectedToken] = useState('USDT');
  // Backend tokens fetched from API
  const [backendTokens, setBackendTokens] = useState([]);
  const [isLoadingTokens, setIsLoadingTokens] = useState(false);
  const [tokenAmount, setTokenAmount] = useState(null); // Amount in selected token (USDT/USDC/SOL)
  const [paymentStatus, setPaymentStatus] = useState(null); // 'pending' | 'processing' | 'success' | 'failed'
  const [paymentStatusMessage, setPaymentStatusMessage] = useState('');
  const [transactionHash, setTransactionHash] = useState(null);
  const paymentPollIntervalRef = React.useRef(null); // Use ref instead of state for interval ID
  const qrExpiryIntervalRef = React.useRef(null);
  
  // QR Code payment state
  const [isLoadingQR, setIsLoadingQR] = useState(false);
  const [qrPaymentData, setQrPaymentData] = useState(null);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [qrExpiryTime, setQrExpiryTime] = useState(null);
  const [qrRemainingTime, setQrRemainingTime] = useState(120);
  const [userSelectedPaymentMethod, setUserSelectedPaymentMethod] = useState('wallet'); // 'wallet' | 'qr' - Default to wallet
  const [transactionReference, setTransactionReference] = useState(null); // Reference from QR generation
  const [pollingStatus, setPollingStatus] = useState(null); // Polling status
  const referencePollingRef = React.useRef(null); // Store polling reference
  const pollingCancellationRef = React.useRef({ cancelled: false }); // Ref to cancel polling
  // Use refs to access current state values in polling callbacks (avoid stale closures)
  const showPaymentModalRef = React.useRef(showPaymentModal);
  const userSelectedPaymentMethodRef = React.useRef(userSelectedPaymentMethod);
  
  // Function to fetch active tokens from backend (called when Subscribe Now is clicked)
  const fetchActiveTokens = async () => {
    // Only fetch if tokens haven't been loaded yet
    if (backendTokens.length > 0) {
      return;
    }
    
    setIsLoadingTokens(true);
    try {
      const tokens = await api.getActiveTokens();
      
      // Map backend token structure to frontend format
      const mappedTokens = tokens.map(token => ({
        symbol: token.symbol,
        name: token.name,
        address: token.address,
        chain: token.chain,
        decimals: token.decimals,
        isActive: token.isActive,
        iconUrl: token.iconUrl,
        // Map address to mintAddress format for compatibility
        mintAddress: {
          devnet: token.chain === 'solana' ? (token.symbol === 'SOL' ? 'So11111111111111111111111111111111111111112' : token.address) : token.address,
          mainnet: token.address,
        },
        // Determine if native token (SOL)
        isNative: token.symbol === 'SOL' && token.chain === 'solana',
        // Use icon from backend or fallback emoji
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
      // Show error toast but don't set fallback tokens
      toast.error('Failed to load payment tokens. Please refresh the page.');
      setBackendTokens([]);
    } finally {
      setIsLoadingTokens(false);
    }
  }; // Run once on mount

  
  // Follow state management
  const [isFollowing, setIsFollowing] = useState(creator.isFollowed || false);
  const [isFollowingLoading, setIsFollowingLoading] = useState(false);
  
  // Display price - use price from creator prop (no automatic API call)
  const displayPrice = creator.price || '$0.00';
  
  // Update state when props change - sync with creator prop
  useEffect(() => {
    setIsSubscribed(creator.isSubscribed || false);
  }, [creator.isSubscribed, creator.creatorId]); // Also watch creatorId to catch prop updates

  useEffect(() => {
    setIsFollowing(creator.isFollowed || false);
  }, [creator.isFollowed, creator.creatorId]);
  
  // Function to get priority price and tier name from tiers (basic > premium > vip)
  // Only used when subscribe button is clicked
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
  
  // Index-based button gradients (exact match from SubscriptionCard)
  const BUTTON_GRADIENTS = [
    {
      from: "#C84BFF", // Purple
      to: "#F97316",   // Orange
    },
    {
      from: "#3B82F6", // Blue
      to: "#06B6D4",   // Cyan
    },
    {
      from: "#10B981", // Green
      to: "#34D399",   // Emerald
    },
    {
      from: "#F59E0B", // Yellow
      to: "#EF4444",   // Red
    },
    {
      from: "#EC4899", // Pink
      to: "#D946EF",   // Purple
    },
  ];
  
  const buttonGradient = BUTTON_GRADIENTS[index % BUTTON_GRADIENTS.length];
  const buttonGradientStyle = {
    backgroundImage: `linear-gradient(to right, ${buttonGradient.from}, ${buttonGradient.to})`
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
    // Set default payment method to wallet when modal opens
    setUserSelectedPaymentMethod('wallet');
    setQrPaymentData(null);
    setQrCodeData(null);
    setTokenAmount(null); // Reset token amount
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
    setQrPaymentData(null);
    setQrCodeData(null);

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
      
      console.log('📤 Calling getPaymentInfo with:', paymentInfoRequest);
      
      const paymentInfo = await api.getPaymentInfo(paymentInfoRequest);

      console.log('✅ QR Payment info received from backend:', paymentInfo);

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

      // Store reference for polling
      if (qrTransactionResponse.reference) {
        setTransactionReference(qrTransactionResponse.reference);
      } else {
        console.warn('⚠️ [TrendingCreatorCard] No reference in QR response:', qrTransactionResponse);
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

      // Start listening for transaction signature
      startQrTransactionPolling(paymentInfo, coin);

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

  // Update refs when state changes (for polling callbacks to avoid stale closures)
  useEffect(() => {
    showPaymentModalRef.current = showPaymentModal;
  }, [showPaymentModal]);

  useEffect(() => {
    userSelectedPaymentMethodRef.current = userSelectedPaymentMethod;
  }, [userSelectedPaymentMethod]);

  /**
   * Start polling for transaction by reference when QR is generated
   * Polls Helius RPC every 10 seconds to find transaction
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

    if (!transactionReference || !qrPaymentData) {
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    // All conditions met - reset cancellation flag and start polling
    pollingCancellationRef.current.cancelled = false;

    const startPolling = async () => {
      try {
        setPollingStatus({ attempt: 0, maxAttempts: 7, status: 'polling' });

        // ✅ Poll for transaction by reference using BACKEND endpoint
        // Backend handles blockchain queries via /transactions/solana/status?reference=<reference>
        // This will return { signature: 'txHash', slot: number, ... } when transaction is found
        // The transaction hash (signature) is extracted from result.signature
        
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

        // Extract transaction hash from polling result
        if (signatureInfo && signatureInfo.signature) {
          // ✅ KEY IMPROVEMENT: Extract transaction hash from result.signature
          const txHash = signatureInfo.signature;
          
          // Validate transaction hash format (Base58, typically 88 characters)
          if (!txHash || typeof txHash !== 'string' || txHash.length < 64) {
            console.error('❌ [TrendingCreatorCard] Invalid transaction hash format:', txHash);
            throw new Error('Invalid transaction hash received from polling');
          }
          
          // Store transaction hash in state immediately
          setTransactionHash(txHash);
          
         

          if (selectedTier) {
            try {
              setPaymentStatus('processing');
              setPaymentStatusMessage('Verifying transaction on backend...');

              // ✅ Call /transactions/confirm-payment endpoint with transaction hash
              // The service function will:
              // 1. Fetch payment info from /transactions/payment-info
              // 2. Build the new request body format with payments structure
              // 3. Call /transactions/confirm-payment
              const requestPayload = {
                signature: txHash, // ✅ Using extracted txHash (will be converted to transactionHash)
                creatorId: String(creator.creatorId),
                subscriptionTierId: String(selectedTier.id),
                coin: selectedToken ? String(selectedToken).toUpperCase() : 'SOL', // Include coin for payment info
              };
              
              const result = await api.verifyAndProcessSolanaPayment(requestPayload);

              if (result.success && result.data) {
                // Set transaction hash FIRST before setting success status
                setTransactionHash(txHash);
                
                // Save transaction hash to history
                
                setPaymentStatus('success');
                setPaymentStatusMessage(
                  result.data.message || 'Payment verified and processed successfully!'
                );
                
                toast.success(result.data.message || 'Payment completed successfully!', {
                  duration: 5000,
                });

                // Refresh APIs after successful subscription
                refreshAfterSubscription(creator.creatorId);

                // ✅ Call subscription success callback with stored txHash
                if (onSubscriptionSuccess) {
                  onSubscriptionSuccess({
                    creatorId: creator.creatorId,
                    transactionId: result.data.transactionId,
                    transactionHash: txHash, // ✅ Using stored txHash instead of signatureInfo.signature
                    subscriptionId: result.data.subscriptionId,
                  });
                }

                // Auto-close modal after 3 seconds and redirect
                setTimeout(() => {
                  setShowPaymentModal(false);
                  router.push(`/fan/dashboard/subscriptions`);
                }, 3000);
              } else {
                throw new Error(result.message || 'Verification failed');
              }
            } catch (error) {
              // Don't show error if polling was cancelled
              if (error.message?.includes('Polling cancelled') || error.message?.includes('cancelled')) {
                return;
              }
              
              // Handle 401/403 auth errors gracefully - don't trigger automatic logout
              const status = error.response?.status;
              if (status === 401 || status === 403) {
                const errorMessage = error.response?.data?.message || 'Please log in again to complete subscription';
                setPaymentStatus('failed');
                setPaymentStatusMessage(errorMessage);
                toast.error(errorMessage);
                return; // Don't show generic error, return early
              }
              
             
              
              setPaymentStatus('failed');
              const errorMessage = error.response?.data?.message || error.message || 'Failed to verify payment';
              setPaymentStatusMessage(errorMessage);
              toast.error(errorMessage);
            }
          } else {
            console.warn('⚠️ [TrendingCreatorCard] No selected tier, cannot verify payment');
            console.warn('📝 [TrendingCreatorCard] Transaction Hash found but not processed:', txHash);
          }
        } else {
          console.warn('⚠️ [TrendingCreatorCard] Polling returned result but no signature found');
          console.warn('📋 [TrendingCreatorCard] Signature Info:', signatureInfo);
        }
      } catch (error) {
        // Don't show error if polling was cancelled (user closed modal or switched payment method)
        if (error.message?.includes('Polling cancelled') || error.message?.includes('cancelled')) {
          return;
        }
        
        // Don't set to failed yet - user might still complete transaction via deep link
        if (error.message?.includes('timeout')) {
          toast.error('Transaction polling timeout. Please check your wallet.');
        }
      }
    };

    // Start polling immediately
    startPolling();

    // Cleanup on unmount or when reference changes
    return () => {
      // Cancel polling when component unmounts or dependencies change
      pollingCancellationRef.current.cancelled = true;
      if (referencePollingRef.current) {
        clearInterval(referencePollingRef.current);
        referencePollingRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactionReference, qrPaymentData, showPaymentModal, userSelectedPaymentMethod]);

  // Poll for QR transaction confirmation
  const startQrTransactionPolling = React.useCallback((paymentInfo, coin) => {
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

  // Handle payment confirmation - Supports both Solana and EVM
  const handlePaymentConfirm = async () => {
    if (!creator.creatorId || !selectedTier) {
      toast.error('Creator ID and Tier ID are required');
      return;
    }

    // Check if Solana wallet is connected
    if (!isSolanaWalletConnected || !publicKey) {
      toast.error('Please connect your Solana wallet first');
      return;
    }

    setIsProcessingPayment(true);
    setPaymentError(null);
    setPaymentSuccess(false);

    try {
      // Step 1: Get payment information from API (backend returns both Solana and EVM addresses)
      // Include selected payment token (coin) in the request
      const coin = selectedToken ? selectedToken.toUpperCase() : 'SOL';
      const paymentInfo = await api.getPaymentInfo({
        creatorId: String(creator.creatorId),
        subscriptionTierId: String(selectedTier.id),
        coin: coin, // Selected payment token (SOL, USDT, USDC)
      });


      // Handle Solana payment
      await handleSolanaPayment(paymentInfo, 'solana', selectedToken);
    } catch (error) {
      toast.dismiss('transaction');
      
      // Handle different error types
      if (error.name === 'WalletConnectionError' || error.message?.includes('User rejected')) {
        toast.error('Transaction cancelled by user');
        setPaymentError('Transaction was cancelled');
      } else if (error.message?.includes('recipient accounts do not exist') || error.message?.includes('account does NOT exist')) {
        const errorMessage = error.message || 'Recipient accounts need to be initialized.';
        setPaymentError(errorMessage);
        toast.error('Recipient accounts need initialization. Check console for details.');
        console.error('Account existence check failed:', error);
      } else if (error.message?.includes('insufficient funds') || error.message?.includes('Insufficient balance') || error.message?.includes('Insufficient')) {
        // Extract the error message
        const errorMsg = error.message || 'You do not have enough funds to complete this transaction';
        
        setPaymentError(errorMsg);
        toast.error('Insufficient balance');
      } else if (error.message?.includes('Non-base58') || error.message?.includes('invalid characters') || error.message?.includes('Invalid public key') || error.message?.includes('wallet address')) {
        const errorMessage = error.message || 'Invalid wallet address format. Please contact support.';
        setPaymentError(errorMessage);
        toast.error('Invalid wallet address format. Please check backend API response.');
        console.error('Wallet address validation error:', error);
      } else {
        // Handle 401/403 auth errors gracefully - don't trigger automatic logout
        const status = error.response?.status;
        if (status === 401 || status === 403) {
          const errorMessage = error.response?.data?.message || 'Please log in again to complete subscription';
          setPaymentError(errorMessage);
          toast.error(errorMessage);
          return; // Don't show generic error, return early
        }
        
        // Handle error message - could be string, array, or object
        let errorMessage = 'Payment failed. Please try again.';
        
        if (error.response?.data?.message) {
          const message = error.response.data.message;
          // Handle array of error messages (validation errors)
          if (Array.isArray(message)) {
            errorMessage = message.join(', ');
          } else if (typeof message === 'string') {
            errorMessage = message;
          } else {
            errorMessage = JSON.stringify(message);
          }
        } else if (error.response?.data?.error) {
          errorMessage = String(error.response.data.error);
        } else if (error.message) {
          errorMessage = String(error.message);
        }
        
        setPaymentError(errorMessage);
        
        // Log full error for debugging
        console.error('Subscription API error:', {
          status: error.response?.status,
          data: error.response?.data,
          message: errorMessage
        });
        
        if (errorMessage.toLowerCase().includes('already subscribed')) {
          toast.error('You are already subscribed to this creator');
        } else {
          toast.error(errorMessage);
        }
      }
    } finally {
      setIsProcessingPayment(false);
    }
  };

  // Handle Solana payment
  const handleSolanaPayment = async (paymentInfo, paymentMethod, token = 'SOL') => {
      // Ensure publicKey is a valid PublicKey instance
      if (!publicKey || !(publicKey instanceof PublicKey)) {
        throw new Error('Invalid public key');
      }
      
    // Determine coin type FIRST (SOL, USDT, USDC) - needed for amount extraction
    // Priority: User-selected token > paymentInfo > selectedTier > default SOL
    let coin = token || 
               paymentInfo.coin || 
               paymentInfo.currency || 
               paymentInfo.token || 
               selectedTier?.currency || 
               selectedTier?.coin ||
               'SOL';
    
    coin = String(coin).toUpperCase();
    if (coin === 'WSOL') {
      coin = 'SOL';
    }
    
    // Ensure coin is valid - only USDT/USDC are supported (not SOL)
    if (!['USDT', 'USDC'].includes(coin)) {
      console.warn(`Invalid coin ${coin}, only USDT/USDC are supported. Defaulting to USDT`);
      coin = 'USDT';
    }
    
    // Use centralized network configuration
    const network = SOLANA_NETWORK; // Uses centralized network configuration
    const isSPLToken = coin === 'USDT' || coin === 'USDC';
    
    // Extract Solana-specific addresses and amounts from API response
    // Backend returns both Solana and EVM addresses, we use Solana ones
    // For USDT/USDC: backend returns 'amount' field (in token units)
    // For SOL: backend returns 'amountSol' field (in SOL units)
    // Since we only support USDT/USDC, we use 'amount' field
    const solanaPaymentInfo = {
      creator: {
        walletAddress: paymentInfo.creator?.walletAddressSol || 
                      paymentInfo.creator?.solanaAddress || 
                      paymentInfo.creator?.walletAddress,
        amountSol: paymentInfo.creator?.amount || paymentInfo.creator?.amountSol || 0, // Use 'amount' for USDT/USDC
      },
      admin: {
        walletAddress: paymentInfo.admin?.walletAddressSol || 
                      paymentInfo.admin?.solanaAddress || 
                      paymentInfo.admin?.walletAddress,
        amountSol: paymentInfo.admin?.amount || paymentInfo.admin?.amountSol || 0, // Use 'amount' for USDT/USDC
      },
      agent: paymentInfo.agent ? {
        walletAddress: paymentInfo.agent?.walletAddressSol || 
                      paymentInfo.agent?.solanaAddress || 
                      paymentInfo.agent?.walletAddress,
        amountSol: paymentInfo.agent?.amount || paymentInfo.agent?.amountSol || 0, // Use 'amount' for USDT/USDC
      } : null,
    };

   
    const mintAddress = isSPLToken ? getSplTokenMint(coin) : null;
    const mintPubkey = mintAddress ? new PublicKey(mintAddress) : null;
    
   

      // Ensure publicKey is a valid PublicKey instance
      if (!publicKey || !(publicKey instanceof PublicKey)) {
        throw new Error('Invalid public key');
      }
      
      // Helper function to validate and create PublicKey from wallet address
      const createValidPublicKey = (address, addressType) => {
        if (!address) {
          const error = `${addressType} wallet address is missing from API response`;
          console.error(error);
          throw new Error(error);
        }
        
        // **CRITICAL: Trim whitespace from address** (most common issue!)
        const trimmedAddress = String(address).trim();
        
        if (!trimmedAddress) {
          const error = `${addressType} wallet address is empty after trimming`;
          console.error(error);
          throw new Error(error);
        }
        
        // Validate address format (basic check - should be base58 string)
        // Solana addresses are typically 32-44 characters
        if (trimmedAddress.length < 32 || trimmedAddress.length > 44) {
          const error = `${addressType} wallet address has invalid length: ${trimmedAddress.length} characters (expected 32-44). Address: "${trimmedAddress}"`;
          console.error(error);
          throw new Error(error);
        }
        
        try {
          const pubkey = new PublicKey(trimmedAddress);
          return pubkey;
        } catch (error) {
          // **ADD DETAILED ERROR LOGGING**
          console.error(`Failed to parse ${addressType} wallet:`, trimmedAddress);
          console.error(`Error details:`, error.message);
          const errorMsg = error.message?.includes('Invalid public key') || error.message?.includes('Non-base58')
            ? `${addressType} wallet address contains invalid base58 characters: "${trimmedAddress.substring(0, 20)}..." (Full address: "${trimmedAddress}")`
            : `Failed to parse ${addressType} wallet address "${trimmedAddress}": ${error.message}`;
          throw new Error(errorMsg);
        }
      };
      
      // **COMPREHENSIVE TRANSACTION DEBUG LOGGING**
    
      
      // Check SOL balance (needed for transaction fees, even for SPL tokens)
      let balance;
      try {
        balance = await connection.getBalance(publicKey);
      } catch (e) {
        throw new Error(`Failed to check wallet balance: ${e.message}`);
      }
      
      // Log payment info with RAW addresses (shows whitespace)
     
      
      // For SPL tokens, we only need SOL for transaction fees (~0.000005 SOL)
      // For SOL payments, we need SOL for both payment and fees
      const estimatedFee = 5000; // ~0.000005 SOL for transaction fee
      const minRequiredSOL = estimatedFee;
      const balanceInSol = balance / LAMPORTS_PER_SOL;
      
      if (isSPLToken) {
        // For SPL tokens, only check SOL balance for fees
        if (balance < minRequiredSOL) {
          const errorMsg = `Insufficient SOL for transaction fees. You have ${balanceInSol.toFixed(6)} SOL but need at least ${(minRequiredSOL / LAMPORTS_PER_SOL).toFixed(6)} SOL for fees`;
          console.error('Balance check failed:', errorMsg);
          throw new Error(errorMsg);
        }
      } else {
        // This should not happen since we only support USDT/USDC, but keep for safety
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
      
      // Try creating PublicKeys INDIVIDUALLY to identify which one fails
      let creatorPubkey, adminPubkey, agentPubkey;
      
      try {
        creatorPubkey = createValidPublicKey(solanaPaymentInfo.creator.walletAddress, 'Creator');
      } catch (e) {
        console.error('✗ Creator PublicKey FAILED:', e.message);
        throw e; // Re-throw to stop execution
      }
      
      try {
        adminPubkey = createValidPublicKey(solanaPaymentInfo.admin.walletAddress, 'Admin');
      } catch (e) {
        console.error('✗ Admin PublicKey FAILED:', e.message);
        throw e; // Re-throw to stop execution
      }
      
      if (solanaPaymentInfo.agent?.walletAddress) {
        try {
          agentPubkey = createValidPublicKey(solanaPaymentInfo.agent.walletAddress, 'Agent');
        } catch (e) {
          console.error('✗ Agent PublicKey FAILED:', e.message);
          throw e; // Re-throw to stop execution
        }
      } else {
        console.log('✓ Agent: Skipped (not present)');
      }
      
      
      // **CRITICAL: Check if recipient accounts exist on current network**
      // On Solana, you cannot send SOL to an account that doesn't exist
      
      const checkAccount = async (pubkey, name, address) => {
        try {
          const accountInfo = await connection.getAccountInfo(pubkey);
          
          if (!accountInfo) {
            console.warn(`⚠️ ${name} account does NOT exist on ${SOLANA_NETWORK}:`, address);
            const faucetUrl = SOLANA_NETWORK === 'devnet' ? 'https://faucet.solana.com/' : 'https://solana.com/';
            console.warn(`   Account needs to be initialized. Visit ${faucetUrl} and airdrop SOL to this address.`);
            return false;
          }
          
          return true;
        } catch (error) {
          console.error(`✗ Error checking ${name} account:`, error);
          return false;
        }
      };
      
      // Check all recipient accounts
      const creatorExists = await checkAccount(creatorPubkey, 'Creator', solanaPaymentInfo.creator.walletAddress);
      const adminExists = await checkAccount(adminPubkey, 'Admin', solanaPaymentInfo.admin.walletAddress);
      const agentExists = solanaPaymentInfo.agent?.walletAddress && agentPubkey
        ? await checkAccount(agentPubkey, 'Agent', solanaPaymentInfo.agent.walletAddress)
        : true; // Agent is optional
      
      // If any required account doesn't exist, throw error with helpful message
      if (!creatorExists || !adminExists || (!agentExists && solanaPaymentInfo.agent?.walletAddress)) {
        const missingAccounts = [];
        if (!creatorExists) missingAccounts.push(`Creator: ${solanaPaymentInfo.creator.walletAddress}`);
        if (!adminExists) missingAccounts.push(`Admin: ${solanaPaymentInfo.admin.walletAddress}`);
        if (!agentExists && solanaPaymentInfo.agent?.walletAddress) missingAccounts.push(`Agent: ${solanaPaymentInfo.agent.walletAddress}`);
        
        const faucetUrl = SOLANA_NETWORK === 'devnet' ? 'https://faucet.solana.com/' : 'https://solana.com/';
        const errorMsg = 
          `One or more recipient accounts do not exist on ${SOLANA_NETWORK}:\n\n` +
          `${missingAccounts.join('\n')}\n\n` +
          `Please initialize these accounts by:\n` +
          `1. Visit ${faucetUrl}\n` +
          `2. Enter each wallet address above\n` +
          `3. Click "Airdrop" to receive 1 SOL\n` +
          `4. Try the transaction again`;
        
        console.error('Account check failed:', errorMsg);
        throw new Error(errorMsg);
      }
      
      // Helper function to get or create associated token account
      const getOrCreateATA = async (ownerPubkey, mintPubkey, payerPubkey) => {
        const ata = await getAssociatedTokenAddress(mintPubkey, ownerPubkey, false);
        
        try {
          // Check if ATA exists
          await getAccount(connection, ata);
          return { ata, needsCreation: false };
        } catch (error) {
          // ATA doesn't exist, need to create it
          const createATAInstruction = createAssociatedTokenAccountInstruction(
            payerPubkey, // payer
            ata, // ata
            ownerPubkey, // owner
            mintPubkey // mint
          );
          return { ata, needsCreation: true, createInstruction: createATAInstruction };
        }
      };
      
      // Now create the transaction
      const transaction = new Transaction();
      
      // For USDT/USDC, we MUST have a valid mint address
      if (isSPLToken && !mintPubkey) {
        throw new Error(`Invalid mint address for ${coin}. Cannot create ${coin} transfer transaction.`);
      }
      
      if (isSPLToken && mintPubkey) {
        // SPL Token Transfer Logic
        
        // Get sender's token account
        const senderATA = await getAssociatedTokenAddress(mintPubkey, publicKey, false);
        
        // Check sender's token balance (generalized for all Solana wallets)
        try {
          let senderBalance = 0;
          let decimals = 6; // USDC/USDT typically have 6 decimals
          
          try {
            const senderTokenAccount = await getAccount(connection, senderATA);
            senderBalance = Number(senderTokenAccount.amount);
            decimals = senderTokenAccount.mint.toString() === mintAddress ? 6 : 6;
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
        
        // Get or create ATAs for recipients
        const creatorATAInfo = await getOrCreateATA(creatorPubkey, mintPubkey, publicKey);
        const adminATAInfo = await getOrCreateATA(adminPubkey, mintPubkey, publicKey);
        const agentATAInfo = solanaPaymentInfo.agent?.walletAddress && agentPubkey
          ? await getOrCreateATA(agentPubkey, mintPubkey, publicKey)
          : null;
        
        // Add ATA creation instructions if needed
        if (creatorATAInfo.needsCreation) {
          transaction.add(creatorATAInfo.createInstruction);
        }
        if (adminATAInfo.needsCreation) {
          transaction.add(adminATAInfo.createInstruction);
        }
        if (agentATAInfo?.needsCreation) {
          transaction.add(agentATAInfo.createInstruction);
        }
        
        // Get decimals (USDC/USDT typically have 6 decimals)
        const decimals = 6;
        const creatorAmountTokens = BigInt(Math.floor(solanaPaymentInfo.creator.amountSol * Math.pow(10, decimals)));
        const adminAmountTokens = BigInt(Math.floor(solanaPaymentInfo.admin.amountSol * Math.pow(10, decimals)));
        const agentAmountTokens = solanaPaymentInfo.agent?.walletAddress 
          ? BigInt(Math.floor(solanaPaymentInfo.agent.amountSol * Math.pow(10, decimals)))
          : BigInt(0);
        
        // Create transfer instructions
        const creatorTransferInstruction = createTransferInstruction(
          senderATA,
          creatorATAInfo.ata,
          publicKey,
          creatorAmountTokens,
          [],
          TOKEN_PROGRAM_ID
        );
        transaction.add(creatorTransferInstruction);
        
        const adminTransferInstruction = createTransferInstruction(
          senderATA,
          adminATAInfo.ata,
          publicKey,
          adminAmountTokens,
          [],
          TOKEN_PROGRAM_ID
        );
        transaction.add(adminTransferInstruction);
        
        if (solanaPaymentInfo.agent?.walletAddress && agentPubkey && agentATAInfo) {
          const agentTransferInstruction = createTransferInstruction(
            senderATA,
            agentATAInfo.ata,
            publicKey,
            agentAmountTokens,
            [],
            TOKEN_PROGRAM_ID
          );
          transaction.add(agentTransferInstruction);
        }
      } else {
        // This should never happen since we only support USDT/USDC
        // But if it does, throw an error instead of creating SOL transfers
        throw new Error(`Invalid payment type. Only USDT and USDC are supported. Received: ${coin}`);
      }

      // Step 3: Get recent blockhash from Helius RPC and set fee payer
      // ⚠️ IMPORTANT: Blockhash is retrieved via Helius RPC (configured in getSolanaRpcUrl)
      // All Solana connections use mainnet (not devnet) via getSolanaRpcUrl()
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = publicKey;
      
      // Verify instruction count
      // For SPL tokens: base transfers (2-3) + ATA creations (0-3)
      // For SOL: base transfers (2-3)
      const baseTransfers = solanaPaymentInfo.agent?.walletAddress ? 3 : 2;
      const minInstructions = baseTransfers; // Minimum (no ATA creations)
      const maxInstructions = isSPLToken ? baseTransfers + 3 : baseTransfers; // Maximum (all ATAs need creation)
      
      if (transaction.instructions.length < minInstructions || transaction.instructions.length > maxInstructions) {
        console.warn(`⚠️ Unexpected instruction count: ${transaction.instructions.length}, expected between ${minInstructions} and ${maxInstructions}`);
      } else {
        console.log(`✓ Instruction count valid: ${transaction.instructions.length} (expected ${minInstructions}-${maxInstructions})`);
      }
      
      

      // Step 4: Sign and send transaction (works with any Solana wallet)
      const walletName = selectedWallet?.name || 'wallet';
      
      // ✅ CRITICAL: Detect if this is a mobile Phantom wallet (EXACT PATTERN FROM PPVPaymentModal)
      const isMobile = typeof window !== 'undefined' && isMobileOrTablet();
      const isPhantomWallet = selectedWallet?.name?.toLowerCase().includes('phantom') || 
                              walletName?.toLowerCase().includes('phantom');
      
      // ✅ Check if Phantom MOBILE session exists (must have walletType === 'mobile')
      let hasPhantomMobileSession = false;
      if (typeof window !== 'undefined') {
        try {
          const sessionData = sessionStorage.getItem('phantom_session');
          if (sessionData) {
            const parsed = JSON.parse(sessionData);
            // CRITICAL: Only treat as mobile session if walletType is explicitly 'mobile'
            hasPhantomMobileSession = parsed.walletType === 'mobile' && !!(parsed.publicKey || parsed.session || parsed.sharedSecret);
          }
        } catch (e) {
          // Ignore parse errors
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
      
      if (shouldUseMobilePhantom) {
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
            console.warn('⚠️ [TrendingCreatorCard] Failed to store in sessionStorage:', e);
          }
          
          try {
            localStorage.setItem('phantom_subscription_payment_params', paymentParamsJson);
          } catch (e) {
            console.warn('⚠️ [TrendingCreatorCard] Failed to store in localStorage:', e);
          }
        } else {
          console.error('❌ [TrendingCreatorCard] Cannot store payment params - missing creatorId or tierId', {
            hasCreator: !!creator,
            creatorId: creator?.creatorId,
            tierId: selectedTier?.id,
          });
        }
        
        // This will redirect to Phantom - user approves, callback sends tx via RPC, stores signature in sessionStorage
        // After redirect back, the signature will be in sessionStorage as 'phantom_last_signature'
        // Note: This is an async redirect flow - the function redirects immediately
        await signAndSendTransactionPhantomMobile(transaction);
        
        // This line won't execute because redirect happens, but included for type safety
        return { signature: null, message: 'Transaction initiated - redirecting to Phantom' };
      }
      
      toast.loading(`Please approve the transaction in your ${walletName}...`, { id: 'transaction' });
      
      if (!selectedWallet || !selectedAccount || !publicKey) {
        throw new Error('Wallet not connected');
      }

      // Verify transaction is properly formatted
      if (!transaction.recentBlockhash) {
        throw new Error('Transaction missing recentBlockhash');
      }
      if (!transaction.feePayer) {
        throw new Error('Transaction missing feePayer');
      }

      let signature;
      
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
          console.error('❌ [TrendingCreatorCard] Mobile Phantom detected but flow was not used. This should not happen.');
          throw new Error('Mobile Phantom wallet detected. Please refresh the page and try again.');
        }
        throw new Error('Failed to sign or send transaction with the connected wallet.');
      }

      // Step 5: Wait for confirmation
      await connection.confirmTransaction(signature, 'confirmed');
      
      toast.success('Transaction confirmed! Processing subscription...', { id: 'transaction' });

      // Step 6: Call confirm-payment API after successful transaction
      // Structure matches backend ConfirmPaymentDto exactly
      // Coin is already determined at the beginning of this function
      // Just ensure it's valid for backend enum
      if (!['SOL', 'USDT', 'USDC'].includes(coin)) {
        console.warn(`Coin ${coin} not in backend enum, defaulting to SOL`);
        coin = 'SOL';
      }
      
      const confirmPaymentData = {
        creatorId: Number(creator.creatorId),
        tierId: Number(selectedTier.id),
        autoRenew: true,
        paymentMethod: 'solana', // Backend enum: 'evm' | 'solana'
        transactionHash: signature, // Single transaction hash containing all transfers
        payments: {
          creator: {
            id: paymentInfo.creator?.id || paymentInfo.creator?.creatorId || Number(creator.creatorId),
            walletAddress: solanaPaymentInfo.creator.walletAddress,
            amount: solanaPaymentInfo.creator.amountSol,
            coin: coin, // Backend enum: 'SOL' | 'USDT' | 'USDC'
          },
          admin: {
            id: paymentInfo.admin?.id || paymentInfo.admin?.adminId || null,
            walletAddress: solanaPaymentInfo.admin.walletAddress,
            amount: solanaPaymentInfo.admin.amountSol,
            coin: coin, // Backend enum: 'SOL' | 'USDT' | 'USDC'
          },
          ...(solanaPaymentInfo.agent && {
            agent: {
              id: paymentInfo.agent?.id || paymentInfo.agent?.agentId || null,
              walletAddress: solanaPaymentInfo.agent.walletAddress,
              amount: solanaPaymentInfo.agent.amountSol,
              coin: coin, // Backend enum: 'SOL' | 'USDT' | 'USDC'
            }
          })
        }
      };
      
      const result = await api.confirmPayment(confirmPaymentData);

      // Backend returns: { message, transactionId, subscriptionId? }
      // Message: "Subscription created successfully" or "Content purchased successfully"
      if (result.message && result.transactionId) {
        setIsSubscribed(true);
        setPaymentSuccess(true);
        
        // Show success toast
        toast.success(
          result.message || `🎉 Successfully subscribed to ${creator.name}!`,
          {
            duration: 3000,
            icon: '✅',
          }
        );
        
        // Create single floating heart animation
        setFloatingHearts([{
          id: Date.now(),
          x: 50,
        }]);
        
        // Remove heart after animation
        setTimeout(() => {
          setFloatingHearts([]);
        }, 2500);

        // Refresh APIs after successful subscription
        refreshAfterSubscription(creator.creatorId);

        // Call optional callback if provided
        if (onSubscriptionSuccess) {
          onSubscriptionSuccess({
            creatorId: creator.creatorId,
            subscriptionId: result.subscriptionId,
            tier: result.tier,
          });
        }

        // Close payment modal and redirect after delay
        setTimeout(() => {
          setShowPaymentModal(false);
          setPaymentSuccess(false);
          setIsRedirecting(true);
          // Navigate to dashboard subscriptions page
          router.push(`/fan/dashboard/subscriptions`);
        }, 2500);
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

  // Reset payment method to wallet when payment modal opens
  React.useEffect(() => {
    if (showPaymentModal) {
      setUserSelectedPaymentMethod('wallet');
    }
  }, [showPaymentModal]);

  // Cleanup intervals on unmount
  React.useEffect(() => {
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

  // Handle follow button click
  const handleFollowClick = async () => {
    if (!creator.creatorId) {
      toast.error('Creator ID is required to follow');
      return;
    }

    setIsFollowingLoading(true);

    try {
      if (isFollowing) {
        // Unfollow: DELETE /follow/:creatorId
        const result = await api.unfollowCreator(Number(creator.creatorId));
        
        // Check if result indicates an error (returned instead of thrown)
        if (result?.error) {
          toast.error(result.message || 'Failed to unfollow creator');
          return;
        }
        
        setIsFollowing(false);
        toast.success(`Unfollowed ${creator.name}`);
        
        // Call onFollowSuccess callback to refresh trending content and following list
        // Pass false to prevent redirect (stay on discover page for unfollow)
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
        
        setIsFollowing(true);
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
        setIsFollowing(true);
        toast.success(`Already following ${creator.name}`);
        // Navigate even if already following
        if (onFollowSuccess) {
          await onFollowSuccess(creator.creatorId);
        } else {
          router.push(`/fan/dashboard/subscriptions`);
        }
      } else if (status === 401 || status === 403) {
        // Auth error - don't trigger automatic logout, just show error
        toast.error('Please log in again to follow creators');
        // Don't navigate on auth errors
      } else if (status === 404) {
        // Not following when trying to unfollow - update state and refresh data
        if (isFollowing) {
          setIsFollowing(false);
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
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3, delay: index * 0.1 }}
      className={className}
    >
        <div
          role={creator.creatorId ? "button" : undefined}
          tabIndex={creator.creatorId ? 0 : -1}
          onClick={handleNavigateToProfile}
          onKeyDown={(event) => {
            if (!creator.creatorId) return;
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              handleNavigateToProfile();
            }
          }}
          className="group rounded-3xl overflow-hidden glass-strong hover:bg-white/15 hover-lift transition-all duration-500 hover:shadow-2xl hover:shadow-purple-500/30 relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300/60"
        >
        {/* Floating Heart Animation */}
        {floatingHearts.map((heart) => (
          <div
            key={heart.id}
            className="absolute pointer-events-none z-50"
            style={{
              left: `${heart.x}%`,
              bottom: '15%',
              transform: 'translateX(-50%)',
              animation: `floatHeart 2.5s ease-out forwards`,
            }}
          >
            <Heart className="h-6 w-6 text-pink-500 fill-pink-500 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]" />
          </div>
        ))}
        {/* Card Image Section - Reference style aspect ratio */}
        <div className="relative aspect-[8/9] w-half overflow-hidden bg-black/20">
          {(isVideo && thumbnailUrlFromMedia) || (!isVideo && bannerSrc) ? (
            <Image
              src={isVideo && thumbnailUrlFromMedia ? thumbnailUrlFromMedia : bannerSrc}
              alt={creator.name}
              fill
              className="object-cover object-center transition-transform duration-700 group-hover:scale-110"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
              style={{ objectPosition: 'center' }}
              unoptimized
            />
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
                    <div className="w-28 h-28 rounded-full bg-linear-to-br from-purple-400/15 via-pink-400/15 to-purple-400/15 blur-2xl" />
                  </div>
                  
                  {/* Lock icon with shadow and highlight for depth */}
                  <div className="relative flex items-center justify-center">
                    {/* Shadow layer for depth */}
                    <Lock 
                      className="absolute h-16 w-16 text-black/30 blur-sm" 
                      style={{ transform: 'translate(2px, 2px)' }} 
                    />
                    {/* Main lock icon - clear and prominent */}
                    <Lock 
                      className="relative h-16 w-16 text-white/85 drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]" 
                      strokeWidth={1.5} 
                    />
                    {/* Subtle highlight for dimension */}
                    <Lock 
                      className="absolute h-16 w-16 text-white/25" 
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
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-70 group-hover:opacity-90 transition-opacity duration-300" />
          
          {/* Live Badge */}
          {creator.isLive && (
            <div className="absolute top-4 left-4 bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-[0_0_20px_rgba(239,68,68,0.6)] animate-pulse">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
              LIVE
            </div>
          )}

          
          {/* Avatar and Name */}
          <div className="absolute bottom-2.5 left-2.5 sm:bottom-3 sm:left-3 md:bottom-4 md:left-4 flex items-center gap-1.5 sm:gap-2 md:gap-3 max-w-[calc(100%-1rem)] sm:max-w-[calc(100%-1.5rem)] md:max-w-none">
            <HeartAvatar
              size="md"
              src={avatarSrc}
              initials={avatarInitial}
              isLiked={isFollowing}
              onToggleLike={handleFollowClick}
              alt={creator.name}
            />
            
            {/* Name and username */}
            <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 sm:gap-1 md:gap-1.5">
                <h3 className="text-white font-bold text-[11px] sm:text-xs md:text-sm drop-shadow-2xl transition-all duration-300 group-hover:drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] truncate leading-tight">
                  {creator.name}
                </h3>
                <BadgeCheck className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 text-[#1D9BF0] flex-shrink-0 drop-shadow-lg" fill="#1D9BF0" stroke="white" strokeWidth={2.5} />
              </div>
              {/* Clickable Username Link */}
              {creator.creatorId ? (
                <Link
                  href={`/profile/${creator.creatorId}`}
                  className="text-white/80 text-[9px] sm:text-[10px] md:text-xs font-light drop-shadow-lg hover:text-purple-300 hover:underline decoration-purple-300/50 underline-offset-2 transition-colors duration-200 cursor-pointer inline-block truncate block leading-tight mt-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {creator.handle}
                </Link>
              ) : (
                <p className="text-white/90 text-[9px] sm:text-[10px] md:text-xs font-light drop-shadow-lg truncate leading-tight mt-0.5">{creator.handle}</p>
              )}
            </div>
          </div>
        </div>

        {/* Card Content Section - Reference design styling */}
        <div className="p-3 sm:p-4 md:p-5 space-y-2.5 sm:space-y-3 md:space-y-4">
          {/* Stats - Reference design layout */}
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-white/60 text-[10px] sm:text-xs md:text-sm leading-tight">{creator.subscribers} Subscribers</span>
            <span className="font-black text-base sm:text-lg md:text-2xl bg-gradient-to-r from-yellow-300 via-pink-300 to-purple-300 bg-clip-text text-transparent leading-tight">
                {false ? (
                <span className="text-white/40 text-xs sm:text-sm md:text-base">Loading...</span>
                ) : (
                  displayPrice
                )}
            </span>
          </div>

          {/* Action Buttons - Reference design with gradient buttons */}
          <div className="flex gap-1.5 sm:gap-2">
            {/* Follow Button: Reference style - icon only */}
            <Button 
              onClick={(event) => {
                event.stopPropagation();
                handleFollowClick();
              }}
              disabled={isFollowingLoading || !creator.creatorId}
              size="icon"
              className={`h-10 sm:h-11 md:h-10 w-10 sm:w-11 md:w-10 rounded-full transition-all duration-300 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed hover:cursor-pointer hover:scale-110 active:scale-95 ${
                isFollowing 
                  ? "bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-green-500/30"
                  : "bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-blue-500/30"
              }`}
            >
              {isFollowingLoading ? (
                <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4 md:h-4 animate-spin" />
              ) : isFollowing ? (
                <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4 md:h-4" strokeWidth={3} />
              ) : (
                <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-4 md:h-4" />
              )}
            </Button>
            {/* Subscribe Button: Interactive with gradient - Reference style */}
            <Button 
              onClick={handleSubscribeClick}
              disabled={isSubscribing || !creator.creatorId}
              className="flex-1 h-10 sm:h-11 md:h-10 hover:opacity-90 hover:scale-105 active:scale-95 text-white font-bold text-xs sm:text-sm md:text-base rounded-full transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed hover:cursor-pointer py-0"
              style={buttonGradientStyle}
            >
              {isSubscribing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2 animate-spin" />
                  <span className="hidden sm:inline">Processing...</span>
                  <span className="sm:hidden">...</span>
                </>
              ) : (
                isSubscribed ? "Subscribed" : "Subscribe"
              )}
            </Button>
          </div>
        </div>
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
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleSubscribe(tier.id);
                            }}
                            disabled={isProcessingPayment}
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
          className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-md w-full p-0 text-white sm:max-w-md [&>div]:!overflow-y-visible [&>div]:!max-h-none [&>div]:!min-h-0 relative overflow-hidden"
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
                    {(isVideo && thumbnailUrlFromMedia) || (!isVideo && bannerSrc) ? (
                      <>
                        <Image
                          src={isVideo && thumbnailUrlFromMedia ? thumbnailUrlFromMedia : bannerSrc}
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
                      {avatarSrc && (
                        <div className="relative w-8 h-8 rounded-full border-2 border-white overflow-hidden">
                          <Image
                            src={avatarSrc}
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
                        // Wallet Connected State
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
                                      const address = walletAddress;
                                      if (address) {
                                        navigator.clipboard.writeText(address);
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
                        // Wallet Not Connected State - Enhanced Beautiful Design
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
                            disabled={isProcessingPayment || !selectedPaymentMethod}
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
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Wallet Options Modal - Beautiful Design */}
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
    </motion.div>
  );
}


