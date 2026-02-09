"use client";

/**
 * SubscriptionPaymentModal - Reusable Payment Modal Component
 * 
 * This component provides a complete payment flow for subscriptions with:
 * - Token selection (SOL, USDT, USDC, etc.)
 * - Payment method selection (QR Code / Wallet)
 * - QR Code generation and display
 * - Wallet payment processing
 * - Payment status tracking
 * - Transaction polling
 * 
 * Can be used in:
 * - TrendingCreatorCard
 * - CreatorsViewAll
 * - Any other component that needs subscription payment functionality
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Loader2,
  AlertCircle,
  Shield,
  CreditCard,
  Wallet,
  Copy,
  ExternalLink,
  QrCode,
  Clock,
  CheckCircle2,
  X,
  LogOut,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'react-hot-toast';
import QRCode from 'react-qr-code';
import Image from 'next/image';
import { api } from '@/lib/api/services';
import { SOLANA_NETWORK } from '@/lib/config/solana';
import { pollTransactionStatusByReference } from '@/lib/services/TransactionReferenceService';
import { useSolana } from '@/features/wallet/solana/providers/SolanaProvider';
import { useConnect } from '@wallet-standard/react';
import { usePhantomWallet } from '@/hooks/usePhantomWallet';
import { isMobileOrTablet } from '@/lib/utils/deviceDetection';
import { getSessionData, clearSessionData } from '@/lib/utils/phantomEncryption';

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
      className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-purple-400/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
    >
      <div className="flex items-center gap-3">
        {wallet.icon && (
          <div className="w-10 h-10 rounded-full overflow-hidden bg-white/10 p-1 border border-white/10 group-hover:border-purple-400/40 transition-colors">
            <img src={wallet.icon} alt={wallet.name} className="w-full h-full rounded-full" />
          </div>
        )}
        <span className="text-sm font-semibold text-white">{wallet.name}</span>
      </div>
      {isConnecting && (
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 border-2 border-purple-400/30 border-t-purple-400 rounded-full animate-spin" />
          <span className="text-xs text-purple-300">Connecting...</span>
        </div>
      )}
    </motion.button>
  );
}

export function SubscriptionPaymentModal({
  open,
  onOpenChange,
  creator,
  selectedTier,
  onSubscriptionSuccess,
  onClose,
  onWalletConnect,
  onPaymentConfirm,
  showPaymentConfirmation = false,
  isProcessingPayment: externalIsProcessingPayment = false,
}) {
  const router = useRouter();
  const { publicKey, walletAddress, isConnected: isSolanaConnected } = useSolana();
  const { wallets, setWalletAndAccount: setWalletAndAccountFromHook } = useConnect();
  const { 
    isConnected: isPhantomConnected, 
    connect: connectPhantom, 
    isConnecting: isPhantomConnecting,
    publicKey: phantomPublicKey 
  } = usePhantomWallet();
  
  // Use external processing state if provided, otherwise use internal
  const isProcessingPayment = externalIsProcessingPayment || false;
  
  // Payment state
  const [selectedToken, setSelectedToken] = useState('SOL');
  const [backendTokens, setBackendTokens] = useState([]);
  const [isLoadingTokens, setIsLoadingTokens] = useState(false);
  const [userSelectedPaymentMethod, setUserSelectedPaymentMethod] = useState(null); // 'wallet' | 'qr'
  const [showWalletOptions, setShowWalletOptions] = useState(false);
  
  // QR Code state
  const [isLoadingQR, setIsLoadingQR] = useState(false);
  const [qrPaymentData, setQrPaymentData] = useState(null);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [qrExpiryTime, setQrExpiryTime] = useState(null);
  const [qrRemainingTime, setQrRemainingTime] = useState(120);
  const [transactionReference, setTransactionReference] = useState(null);
  const [pollingStatus, setPollingStatus] = useState(null);
  const qrExpiryIntervalRef = useRef(null);
  const referencePollingRef = useRef(null);
  
  // Payment status
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [paymentStatusMessage, setPaymentStatusMessage] = useState('');
  const [transactionHash, setTransactionHash] = useState(null);
  const [paymentError, setPaymentError] = useState(null);
  
  // Wallet state
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState(null);
  
  // Check if wallet is connected (either via SolanaProvider or Phantom mobile)
  const isSolanaWalletConnected = Boolean(
    (isSolanaConnected && walletAddress && walletAddress.length >= 32 && walletAddress.length <= 44) ||
    (isPhantomConnected && phantomPublicKey)
  );
  
  // Use Phantom publicKey if available, otherwise use SolanaProvider's
  const effectivePublicKey = phantomPublicKey || publicKey;
  const effectiveWalletAddress = phantomPublicKey || walletAddress;
  
  // Comprehensive debug logging - FORCE LOG ON EVERY RENDER
  useEffect(() => {
    // Always log - this ensures we see logs even if dependencies don't change
    const logData = {
      timestamp: new Date().toISOString(),
      isSolanaConnected,
      isPhantomConnected,
      walletAddress,
      phantomPublicKey,
      effectiveWalletAddress,
      isSolanaWalletConnected,
      userSelectedPaymentMethod,
      hasSelectedTier: !!selectedTier,
      selectedTierId: selectedTier?.id,
      showWalletOptions,
      open: open,
    };
    
   
    
    // ✅✅✅ WALLET CONNECTION CHECK ✅✅✅
    if (isSolanaWalletConnected && effectiveWalletAddress) {
     
      
      // Check sessionStorage for session/signature
      if (typeof window !== 'undefined') {
        try {
          const phantomSession = sessionStorage.getItem('phantom_session');
          if (phantomSession) {
            const parsed = JSON.parse(phantomSession);
          }
        } catch (e) {
          console.warn('[SubscriptionPaymentModal] Failed to read sessionStorage:', e);
        }
      }
    } else {
      console.log('❌❌❌ [SubscriptionPaymentModal] ❌❌❌ WALLET IS NOT CONNECTED ❌❌❌');
      console.log('❌ [SubscriptionPaymentModal] isSolanaConnected:', isSolanaConnected);
      console.log('❌ [SubscriptionPaymentModal] isPhantomConnected:', isPhantomConnected);
      console.log('❌ [SubscriptionPaymentModal] walletAddress:', walletAddress);
      console.log('❌ [SubscriptionPaymentModal] phantomPublicKey:', phantomPublicKey);
      console.log('❌ [SubscriptionPaymentModal] effectiveWalletAddress:', effectiveWalletAddress);
    }
    
    // Log specific conditions for payment button visibility
    const paymentButtonConditions = {
      userSelectedPaymentMethod: userSelectedPaymentMethod === 'wallet',
      hasSelectedTier: !!selectedTier,
      isSolanaWalletConnected,
      hasEffectiveWalletAddress: !!effectiveWalletAddress,
      allConditionsMet: userSelectedPaymentMethod === 'wallet' && !!selectedTier && isSolanaWalletConnected && !!effectiveWalletAddress,
    };
    
    
    // Log what should be displayed
    if (!isSolanaWalletConnected || !effectiveWalletAddress) {
      console.log('⚠️ [SubscriptionPaymentModal] Wallet NOT connected - showing "Connect Wallet" button');
    } else if (paymentButtonConditions.allConditionsMet) {
      console.log('✅✅✅ [SubscriptionPaymentModal] ✅✅✅ PAYMENT BUTTON SHOULD BE VISIBLE ✅✅✅');
      console.log('✅ [SubscriptionPaymentModal] All conditions met - Payment button SHOULD be visible');
      console.log('✅ [SubscriptionPaymentModal] Connected wallet:', effectiveWalletAddress);
    } else {
      console.log('❌ [SubscriptionPaymentModal] Payment button conditions NOT met:', {
        missing: Object.entries(paymentButtonConditions)
          .filter(([key, value]) => key !== 'allConditionsMet' && !value)
          .map(([key]) => key),
      });
    }
  }, [isSolanaConnected, isPhantomConnected, walletAddress, phantomPublicKey, effectiveWalletAddress, isSolanaWalletConnected, userSelectedPaymentMethod, selectedTier, showWalletOptions, open]);
  
  // ADDITIONAL: Log when modal opens/closes
  useEffect(() => {
    if (open) {
      // Force check wallet connection when modal opens
      if (typeof window !== 'undefined') {
        const phantomSession = sessionStorage.getItem('phantom_session');
        if (phantomSession) {
          try {
            const parsed = JSON.parse(phantomSession);
            
          } catch (e) {
            console.warn('[SubscriptionPaymentModal] Failed to parse sessionStorage:', e);
          }
        }
      }
    }
  }, [open]);
  
  const publicKeyObj = effectivePublicKey;

  // Fetch active tokens from backend - FILTERED to only SOL, USDC, USDT
  useEffect(() => {
    const fetchActiveTokens = async () => {
      setIsLoadingTokens(true);
      try {
        const tokens = await api.getActiveTokens();
        
        // ✅ FILTER: Only allow SOL, USDC, and USDT tokens
        const allowedTokens = ['SOL', 'USDC', 'USDT'];
        const filteredTokens = tokens.filter(token => 
          allowedTokens.includes(token.symbol.toUpperCase())
        );
        
        
        
        const mappedTokens = filteredTokens.map(token => ({
          symbol: token.symbol,
          name: token.name,
          iconUrl: token.iconUrl,
          icon: token.icon || '💎',
          isNative: token.symbol === 'SOL',
        }));
        
        setBackendTokens(mappedTokens);
        
        if (mappedTokens.length > 0 && !selectedToken) {
          // Default to SOL, then USDT, then USDC, then first available
          const defaultToken = mappedTokens.find(t => t.symbol === 'SOL') || 
                              mappedTokens.find(t => t.symbol === 'USDT') ||
                              mappedTokens.find(t => t.symbol === 'USDC') ||
                              mappedTokens[0];
          setSelectedToken(defaultToken.symbol);
        }
      } catch (error) {
        // Fallback to hardcoded tokens if API fails
        const fallbackTokens = [
          { symbol: 'SOL', name: 'Solana', icon: '🟣', isNative: true },
          { symbol: 'USDC', name: 'USD Coin', icon: '💵', isNative: false },
          { symbol: 'USDT', name: 'Tether', icon: '💲', isNative: false },
        ];
        setBackendTokens(fallbackTokens);
        if (!selectedToken) {
          setSelectedToken('SOL');
        }
      } finally {
        setIsLoadingTokens(false);
      }
    };
    
    if (open) {
      fetchActiveTokens();
    }
  }, [open, selectedToken]);

  // Set default payment method when modal opens
  useEffect(() => {
    if (open && selectedTier) {
      // Don't set default - let user choose
      setQrPaymentData(null);
      setQrCodeData(null);
      setPaymentStatus(null);
      setPaymentStatusMessage('');
      setTransactionHash(null);
      setPaymentError(null);
    }
  }, [open, selectedTier]);

  // Wallet connection handlers
  const setWalletAndAccount = (wallet, account) => {
    setSelectedWallet(wallet);
    setSelectedAccount(account);
    if (setWalletAndAccountFromHook) {
      setWalletAndAccountFromHook(wallet, account);
    }
  };

  // Handle wallet connection button click
  const handleWalletConnection = async () => {
   
    
    // On mobile, use Phantom wallet directly
    if (typeof window !== 'undefined' && isMobileOrTablet()) {
      if (isPhantomConnected) {
        return;
      }
      
      try {
        await connectPhantom();
        
        if (onWalletConnect) {
          onWalletConnect();
        }
      } catch (error) {
        toast.error(`Failed to connect wallet: ${error.message}`);
      }
      return;
    }
    
    // Desktop: show wallet options
    if (onWalletConnect) {
      onWalletConnect();
    } else {
      setShowWalletOptions(true);
    }
  };

  // ✅ HANDLE CHANGE BUTTON - PROPERLY DISCONNECT AND RECONNECT
  const handleChangeWallet = async () => {
    try {
      // Disconnect current wallet
      if (typeof window !== 'undefined' && isMobileOrTablet()) {
        // Mobile: disconnect Phantom
        if (isPhantomConnected) {
          await disconnectPhantom();
          
          // Also clear sessionStorage
          const { clearSessionData } = await import('@/lib/utils/phantomEncryption');
          clearSessionData();
          sessionStorage.removeItem('phantom_public_key');
          sessionStorage.removeItem('phantom_session');
          
        }
        
        // Wait a moment for state to update
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Reconnect
        await connectPhantom();
      } else {
        // Desktop: disconnect and show options
        if (isSolanaConnected) {
          await disconnectWallet();
        }
        
        // Wait a moment for state to update
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Show wallet selection
        setShowWalletOptions(true);
      }
    } catch (error) {
      console.error('❌ Failed to change wallet:', error);
      toast.error(`Failed to change wallet: ${error.message}`);
    }
  };

  // Generate QR Code Payment
  const handleGenerateQRPayment = useCallback(async () => {
    if (!creator?.creatorId || !selectedTier) {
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
      const coin = selectedToken ? String(selectedToken).toUpperCase() : 'SOL';
      
      const paymentInfoRequest = {
        creatorId: String(creator.creatorId),
        subscriptionTierId: String(selectedTier.id),
        coin: coin,
      };
      
      const paymentInfo = await api.getPaymentInfo(paymentInfoRequest);
      await new Promise(resolve => setTimeout(resolve, 500));

      const { getSolanaQrTransaction } = await import('@/lib/services/TransactionQrService');
      const qrTransactionResponse = await getSolanaQrTransaction({
        creatorId: String(creator.creatorId),
        subscriptionTierId: String(selectedTier.id),
        coin: coin,
      });

      if (!qrTransactionResponse?.qrUrl) {
        throw new Error('Failed to generate QR code. QR URL is missing from backend response.');
      }

      const expiry = new Date();
      expiry.setMinutes(expiry.getMinutes() + 2);
      setQrExpiryTime(expiry);
      setQrRemainingTime(120);

      setQrPaymentData({
        ...paymentInfo,
        qrUrl: qrTransactionResponse.qrUrl,
        transaction: qrTransactionResponse.transaction,
        message: qrTransactionResponse.message,
        label: qrTransactionResponse.label,
        icon: qrTransactionResponse.icon,
      });

      setQrCodeData(qrTransactionResponse);

      if (qrTransactionResponse.reference) {
        setTransactionReference(qrTransactionResponse.reference);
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

      toast.success('QR code generated successfully!');
    } catch (error) {
      console.error('QR generation error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to generate QR code';
      toast.error(errorMessage);
      setPaymentError(errorMessage);
    } finally {
      setIsLoadingQR(false);
    }
  }, [creator, selectedTier, selectedToken]);

  // Poll for transaction by reference
  const pollingCancellationRef = useRef({ cancelled: false });
  // Use refs to access current state values in polling callbacks (avoid stale closures)
  const openRef = useRef(open);
  const userSelectedPaymentMethodRef = useRef(userSelectedPaymentMethod);

  // Update refs when state changes (for polling callbacks to avoid stale closures)
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    userSelectedPaymentMethodRef.current = userSelectedPaymentMethod;
  }, [userSelectedPaymentMethod]);

  useEffect(() => {
    // Always cancel polling first (when modal closes, payment method changes, etc.)
    pollingCancellationRef.current.cancelled = true;

    // Only start/resume polling if ALL conditions are met:
    // 1. Modal is open
    // 2. Transaction reference exists
    // 3. QR code data exists
    // 4. User has selected QR payment method (not wallet)
    if (!open) {
      // Modal is closed - stop polling
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    if (userSelectedPaymentMethod !== 'qr') {
      // User switched to wallet payment - stop polling
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    if (!transactionReference || !qrCodeData) {
      // QR code not generated yet - don't start polling
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    // All conditions met - reset cancellation flag and start polling
    pollingCancellationRef.current.cancelled = false;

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
            if (!openRef.current) {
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
          setTransactionHash(txHash);
          setPaymentStatus('processing');
          setPaymentStatusMessage('Verifying transaction on backend...');

          const requestPayload = {
            signature: txHash,
            creatorId: String(creator.creatorId),
            subscriptionTierId: String(selectedTier.id),
            coin: selectedToken ? String(selectedToken).toUpperCase() : 'SOL',
          };

          const result = await api.verifyAndProcessSolanaPayment(requestPayload);

          if (result.success && result.data) {
            // Set transaction hash FIRST before setting success status
            setTransactionHash(txHash);
            
            // Save transaction hash to history
            
            setPaymentStatus('success');
            setPaymentStatusMessage(result.data.message || 'Payment verified and processed successfully!');
            
            toast.success(result.data.message || 'Payment completed successfully!', {
              duration: 5000,
            });

            if (onSubscriptionSuccess) {
              onSubscriptionSuccess({
                creatorId: creator.creatorId,
                transactionId: result.data.transactionId,
                transactionHash: txHash,
                subscriptionId: result.data.subscriptionId,
              });
            }

            setTimeout(() => {
              if (onClose) onClose();
              else if (onOpenChange) onOpenChange(false);
            }, 3000);
          } else {
            throw new Error(result.message || 'Verification failed');
          }
        }
      } catch (error) {
        // Don't show error if polling was cancelled (user closed modal or switched payment method)
        if (error.message?.includes('Polling cancelled') || error.message?.includes('cancelled')) {
          console.log('🛑 [SubscriptionPaymentModal] Polling cancelled by user');
          return;
        }
        
        console.error('Polling failed:', error);
        if (error.message?.includes('timeout')) {
          toast.error('Transaction polling timeout. Please check your wallet.');
        }
        setPaymentStatus('failed');
        setPaymentError(error.message || 'Payment verification failed');
      }
    };

    startPolling();

    return () => {
      pollingCancellationRef.current.cancelled = true;
      if (qrExpiryIntervalRef.current) {
        clearInterval(qrExpiryIntervalRef.current);
      }
    };
  }, [open, transactionReference, qrCodeData, userSelectedPaymentMethod, creator, selectedTier, selectedToken, onSubscriptionSuccess, onClose, onOpenChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (qrExpiryIntervalRef.current) {
        clearInterval(qrExpiryIntervalRef.current);
      }
    };
  }, []);

  // Format price helper
  const formatPrice = (tier) => {
    if (!tier) return '$0.00';
    return tier.price ? `$${parseFloat(tier.price).toFixed(2)}` : 'Free';
  };

  // Format billing cycle helper
  const formatBillingCycle = (cycle) => {
    if (!cycle) return 'Monthly';
    return cycle.charAt(0).toUpperCase() + cycle.slice(1);
  };

  if (!creator || !selectedTier) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-2xl w-full p-0 text-white sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <div className="relative">
            {/* Header */}
            <DialogHeader className="relative p-6 border-b border-purple-500/20 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {creator.avatarSrc && (
                    <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-purple-400/50">
                      <Image
                        src={creator.avatarSrc}
                        alt={creator.name}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  )}
                  <div>
                    <DialogTitle className="text-xl font-bold text-white">
                      Subscribe to {creator.name}
                    </DialogTitle>
                    {selectedTier.name && (
                      <p className="text-sm text-[#D8B4FE] mt-1">{selectedTier.name}</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => onOpenChange(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5 text-white/70" />
                </button>
              </div>
            </DialogHeader>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Payment Summary */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative overflow-hidden rounded-xl bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 border border-purple-500/20 backdrop-blur-xl p-6 shadow-lg shadow-purple-500/10"
              >
                <div className="relative flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-[#D8B4FE] text-xs font-medium mb-2 uppercase tracking-wider">Total Amount</p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-4xl font-bold bg-gradient-to-r from-white via-purple-100 to-pink-100 bg-clip-text text-transparent">
                        {formatPrice(selectedTier)}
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

              {/* Payment Method Icons */}
              {/* <div className="flex items-center justify-center gap-3 pt-2">
                <div className="flex items-center gap-2 text-[#D8B4FE] text-xs">
                  <div className="w-8 h-5 bg-white/10 rounded border border-white/10 flex items-center justify-center">
                    <CreditCard className="h-3 w-3" />
                  </div>
                  <span>Card</span>
                </div>
                <div className="w-px h-4 bg-white/20" />
                <div className="flex items-center gap-2 text-[#D8B4FE] text-xs">
                  <div className="w-8 h-5 bg-white/10 rounded border border-white/10 flex items-center justify-center">
                    <Shield className="h-3 w-3" />
                  </div>
                  <span>Secure</span>
                </div>
              </div> */}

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
                        setUserSelectedPaymentMethod('qr');
                        setQrPaymentData(null);
                        setQrCodeData(null);
                      }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition-all ${
                        userSelectedPaymentMethod === 'qr'
                          ? 'bg-purple-500/20 border-purple-400/50 text-white'
                          : 'bg-white/5 border-white/10 text-[#D8B4FE] hover:bg-white/10'
                      }`}
                    >
                      <QrCode className="h-4 w-4" />
                      <span className="font-medium text-sm">QR Code</span>
                    </motion.button>
                    <motion.button
                      onClick={() => {
                        setUserSelectedPaymentMethod('wallet');
                        setQrPaymentData(null);
                        setQrCodeData(null);
                      }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition-all ${
                        userSelectedPaymentMethod === 'wallet'
                          ? 'bg-purple-500/20 border-purple-400/50 text-white'
                          : 'bg-white/5 border-white/10 text-[#D8B4FE] hover:bg-white/10'
                      }`}
                    >
                      <Wallet className="h-4 w-4" />
                      <span className="font-medium text-sm">Wallet</span>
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
                    <SelectTrigger className="w-full bg-white/5 backdrop-blur-sm border border-white/10 text-white hover:bg-white/10 focus:ring-purple-500/50 focus:border-purple-400 h-11 [&>svg]:text-[#D8B4FE]">
                      <SelectValue>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{selectedToken}</span>
                          <span className="text-[#D8B4FE] text-xs">
                            ({selectedToken === 'SOL' ? 'Native' : 'SPL Token'})
                          </span>
                        </div>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-white/5 backdrop-blur-xl border border-white/10 text-white shadow-lg">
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
                            className="focus:bg-white/10 focus:text-white cursor-pointer hover:bg-white/10 text-white"
                          >
                            <div className="flex items-center gap-2">
                              {token.iconUrl ? (
                                <img src={token.iconUrl} alt={token.symbol} className="w-4 h-4 rounded-full" />
                              ) : (
                                <span>{token.icon}</span>
                              )}
                              <span className="font-semibold">{token.symbol}</span>
                              <span className="text-[#D8B4FE] text-xs">
                                ({token.isNative ? 'Native' : 'SPL Token'})
                              </span>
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
                  {!qrPaymentData && (
                    <motion.button
                      onClick={handleGenerateQRPayment}
                      disabled={isLoadingQR || !selectedToken}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 hover:from-purple-600 hover:via-pink-600 hover:to-purple-600 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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
                          />
                        </div>
                        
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

              {/* Wallet Connection Status - Show when wallet method is selected */}
              {userSelectedPaymentMethod === 'wallet' && selectedTier && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative"
                >
                  {isSolanaWalletConnected && effectiveWalletAddress ? (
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
                                {effectiveWalletAddress ? `${effectiveWalletAddress?.slice(0, 4)}...${effectiveWalletAddress?.slice(-4)}` : 'Not connected'}
                              </p>
                              <button
                                onClick={() => {
                                  if (effectiveWalletAddress) {
                                    navigator.clipboard.writeText(effectiveWalletAddress);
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
                          onClick={handleChangeWallet}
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
              {userSelectedPaymentMethod === 'wallet' && selectedTier && isSolanaWalletConnected && effectiveWalletAddress && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  {!showPaymentConfirmation ? (
                    <Button
                      onClick={() => {
                        if (onPaymentConfirm) {
                          onPaymentConfirm();
                        }
                      }}
                      disabled={isProcessingPayment}
                      className="w-full font-semibold py-6 text-base rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 flex items-center justify-center gap-2"
                    >
                      <span>Continue to Payment</span>
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  ) : (
                    <div className="space-y-3">
                      <Button
                        onClick={() => {
                          if (onPaymentConfirm) {
                            onPaymentConfirm();
                          }
                        }}
                        disabled={isProcessingPayment}
                        className="w-full font-semibold py-6 text-base rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 bg-white/10 hover:bg-white/15 border border-white/10 backdrop-blur-sm text-white flex items-center justify-center gap-2"
                      >
                        {isProcessingPayment ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin" />
                            <span>Processing Payment...</span>
                          </>
                        ) : (
                          <>
                            <span>Pay {selectedTier && formatPrice(selectedTier)}</span>
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Payment Status Display for Wallet Payments */}
              {userSelectedPaymentMethod === 'wallet' && paymentStatus && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-xl p-4 border ${
                    paymentStatus === 'success' 
                      ? 'bg-green-500/10 border-green-500/30' 
                      : paymentStatus === 'failed'
                      ? 'bg-red-500/10 border-red-500/30'
                      : paymentStatus === 'processing'
                      ? 'bg-blue-500/10 border-blue-500/30'
                      : 'bg-yellow-500/10 border-yellow-500/30'
                  }`}
                >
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
                </motion.div>
              )}

            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Wallet Options Modal */}
      <Dialog open={showWalletOptions} onOpenChange={setShowWalletOptions}>
        <DialogContent 
          showCloseButton={false}
          className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-md w-full p-0 text-white sm:max-w-md"
        >
          <div className="relative z-10">
            <DialogHeader className="relative p-6 border-b border-purple-500/20 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/20">
                    <Wallet className="h-5 w-5 text-purple-300" />
                  </div>
                  <DialogTitle className="text-lg font-bold text-[#E0D4FF]">
                    Connect Wallet
                  </DialogTitle>
                </div>
                <button
                  onClick={() => setShowWalletOptions(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5 text-white/70" />
                </button>
              </div>
            </DialogHeader>

            <div className="p-6 space-y-4">
              {wallets && wallets.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[#D8B4FE] text-xs font-semibold uppercase tracking-wider mb-3">Solana Wallets</p>
                  {wallets.map((wallet) => (
                    <SolanaWalletButton
                      key={wallet.name}
                      wallet={wallet}
                      setWalletAndAccount={setWalletAndAccount}
                      onConnect={() => {
                        toast.success(`Connected to ${wallet.name}`);
                        setShowWalletOptions(false);
                      }}
                    />
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-white/10">
                <p className="text-[#D8B4FE] text-xs text-center">
                  Select a wallet to connect and start subscribing
                </p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

