'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'react-qr-code';
import { 
  X, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  ExternalLink,
  Clock
} from 'lucide-react';
import toast from 'react-hot-toast';
import PaymentVerification from './PaymentVerification';
import { api } from '@/lib/api/services';
import { getSolanaQrTransaction } from '@/lib/services/TransactionQrService';
import { pollTransactionByReference } from '@/lib/services/TransactionReferenceService';

/**
 * Complete Subscription Payment Flow Component
 * 
 * Handles the full flow:
 * 1. Generate QR code from backend
 * 2. Display QR code for user to scan
 * 3. Listen for deep link callback from Phantom
 * 4. Verify and process payment on backend
 * 
 * @param {Object} props
 * @param {boolean} props.open - Modal open state
 * @param {Function} props.onOpenChange - Modal open state change handler
 * @param {number} props.creatorId - Creator ID (required)
 * @param {number} props.subscriptionTierId - Subscription tier ID (for subscriptions)
 * @param {string} props.contentId - Content ID (for PPV content)
 * @param {string} props.coin - Coin type (default: 'SOL')
 * @param {Function} props.onSuccess - Success callback with result
 * @param {Function} props.onError - Error callback
 * @param {string} props.title - Modal title
 */
export default function SubscriptionPaymentFlow({
  open,
  onOpenChange,
  creatorId,
  subscriptionTierId,
  contentId,
  coin = 'SOL',
  onSuccess,
  onError,
  title = 'Complete Payment',
}) {
  const [step, setStep] = useState('qr'); // 'qr' | 'polling' | 'verifying' | 'completed' | 'failed'
  const [qrData, setQrData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [transactionSignature, setTransactionSignature] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [expiryTime, setExpiryTime] = useState(null);
  const [remainingTime, setRemainingTime] = useState(300); // 5 minutes default
  const [reference, setReference] = useState(null); // Reference from QR generation
  const [pollingStatus, setPollingStatus] = useState(null); // { attempt, maxAttempts, status }
  const [pollingInterval, setPollingInterval] = useState(null); // Store interval ID

  // Deep link scheme - adjust based on your app
  const DEEP_LINK_SCHEME = typeof window !== 'undefined' 
    ? window.location.protocol === 'https:' 
      ? 'https' 
      : 'http'
    : 'https';

  /**
   * Get frontend URL for deep links
   * Prioritizes ngrok URL from environment variable, then current URL
   */
  const getFrontendUrl = useCallback(() => {
    // Check for ngrok URL in environment variable (recommended)
    const ngrokUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || process.env.NEXT_PUBLIC_FRONTEND_URL;
    
    if (ngrokUrl) {
      // Remove trailing slash if present
      return ngrokUrl.replace(/\/$/, '');
    }

    // Fallback to current URL
    const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const isLocalhost = currentUrl.includes('localhost') || currentUrl.includes('127.0.0.1');
    
    if (isLocalhost) {
      console.warn('⚠️ [QR Generation] Using localhost - deep links will NOT work with mobile!');
      console.warn('⚠️ [QR Generation] Set NEXT_PUBLIC_FRONTEND_URL in .env.local');
      console.warn('⚠️ [QR Generation] Example: NEXT_PUBLIC_FRONTEND_URL=https://abc123.ngrok.io');
    }
    
    return currentUrl;
  }, []);

  /**
   * Step 1: Generate QR code from backend
   */
  const generateQRCode = useCallback(async () => {
    if (!creatorId) {
      toast.error('Creator ID is required');
      return;
    }

    if (!subscriptionTierId && !contentId) {
      toast.error('Either subscription tier ID or content ID is required');
      return;
    }

    setIsLoading(true);
    setStep('qr');

    try {
      // Get payment info first
      const paymentInfoResponse = await api.getPaymentInfo({
        creatorId: String(creatorId),
        subscriptionTierId: subscriptionTierId ? String(subscriptionTierId) : undefined,
        contentId: contentId,
        coin: coin,
      });

      setPaymentInfo(paymentInfoResponse);

      // Generate QR code using TransactionQrService
      const qrResponse = await getSolanaQrTransaction({
        creatorId: String(creatorId),
        subscriptionTierId: subscriptionTierId ? String(subscriptionTierId) : undefined,
        contentId: contentId,
        coin: coin,
      });

      // Get frontend URL (prioritizes ngrok if configured)
      const frontendUrl = getFrontendUrl();
      const isLocalhost = frontendUrl.includes('localhost') || frontendUrl.includes('127.0.0.1');
      const isNgrok = frontendUrl.includes('ngrok.io') || frontendUrl.includes('ngrok-free.app');
      
      // Log ngrok setup status
     
      
      if (isNgrok) {
        console.log('✅ [QR Generation] Using ngrok - mobile deep links will work!');
      } else if (isLocalhost) {
        console.warn('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.warn('⚠️ [QR Generation] LOCALHOST DETECTED - Mobile deep links will NOT work!');
        console.warn('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.warn('📝 [QR Generation] To use ngrok:');
        console.warn('   1. Install: npm install -g ngrok (or download from ngrok.com)');
        console.warn('   2. Run: ngrok http 3000');
        console.warn('   3. Copy the ngrok URL (e.g., https://abc123.ngrok.io)');
        console.warn('   4. Add to .env.local: NEXT_PUBLIC_FRONTEND_URL=https://abc123.ngrok.io');
        console.warn('   5. Restart your dev server');
        console.warn('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      }
      
      // Build callback URL using frontend URL
      const callbackPath = `/payment/callback?creatorId=${creatorId}&${subscriptionTierId ? `tierId=${subscriptionTierId}` : `contentId=${contentId}`}`;
      const callbackUrl = `${frontendUrl}${callbackPath}`;
      const transactionUrlWithCallback = `${qrResponse.transactionUrl}&callback=${encodeURIComponent(callbackUrl)}`;
      const updatedQrUrl = `solana:${encodeURIComponent(transactionUrlWithCallback)}`;

    

      // Store reference for polling
      if (qrResponse.reference) {
        setReference(qrResponse.reference);
      }

      setQrData({
        ...qrResponse,
        qrUrl: updatedQrUrl,
        transactionUrl: transactionUrlWithCallback,
      });

      // Set expiry time (5 minutes from now)
      const expiry = Date.now() + 5 * 60 * 1000;
      setExpiryTime(expiry);
      setRemainingTime(300);

      toast.success('QR code generated! Scan with Phantom wallet.');
    } catch (error) {
      console.error('Failed to generate QR code:', error);
      toast.error(error.message || 'Failed to generate QR code');
      if (onError) {
        onError(error);
      }
    } finally {
      setIsLoading(false);
    }
  }, [creatorId, subscriptionTierId, contentId, coin, onError, DEEP_LINK_SCHEME]);

  /**
   * Listen for deep link callback from Phantom
   * 
   * Phantom mobile app sends transaction hash via:
   * 1. Deep link URL params: yourapp://transaction?signature=xxx or ?transactionHash=xxx
   * 2. Window postMessage (for web apps)
   */
  useEffect(() => {
    if (!open || step !== 'qr') return;

    // Check URL params for transaction signature (Phantom callback)
    const checkUrlParams = () => {
      if (typeof window === 'undefined') return;

      // ============================================
      // LOG COMPLETE DEEP LINK INFORMATION FROM PHANTOM
      // ============================================
     
      const urlParams = new URLSearchParams(window.location.search);
      const allParams = Object.fromEntries(urlParams.entries());
      
      // Check for transaction hash in various parameter names
      const signature = urlParams.get('signature');
      const transactionHash = urlParams.get('transactionHash');
      const txHash = urlParams.get('txHash');
      const txhash = urlParams.get('txhash');
      const sig = urlParams.get('sig');
      
    
      // Try to get signature from various possible param names
      const finalSignature = signature || transactionHash || txHash || txhash || sig;

      // ============================================
      // VALIDATE DEEP LINK FORMAT
      // ============================================
      if (finalSignature) {
        // Validate format
        const isValidBase58 = /^[1-9A-HJ-NP-Za-km-z]+$/.test(finalSignature);
        const isValidLength = finalSignature.length >= 64 && finalSignature.length <= 128;
        
      
        
        

        if (finalSignature !== transactionSignature) {
          setTransactionSignature(finalSignature);
          setStep('verifying');

          // Clean URL params
          const newUrl = window.location.pathname;
          window.history.replaceState({}, '', newUrl);
        } else {
          console.log('⚠️ [Phantom Deep Link] Signature already processed:', finalSignature.substring(0, 20) + '...');
        }
      } else {
        console.log('⏳ [Phantom Deep Link] No transaction hash found in URL parameters');
        console.log('📋 [Phantom Deep Link] Available parameters:', Object.keys(allParams).length > 0 ? allParams : 'none');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      }
    };

    // Check immediately
    checkUrlParams();

    // Check periodically (every 2 seconds)
    const interval = setInterval(() => {
      checkUrlParams();
    }, 2000);

    // Also listen for popup/postMessage (for web apps)
    const handleMessage = (event) => {
    
      // Handle different message formats from Phantom
      if (event.data?.type === 'SOLANA_TRANSACTION_SIGNED') {
        const { signature, transactionHash, txHash } = event.data;
        const finalSignature = signature || transactionHash || txHash;
        
        if (finalSignature && finalSignature !== transactionSignature) {
         
          setTransactionSignature(finalSignature);
          setStep('verifying');
        }
      } else if (event.data?.signature || event.data?.transactionHash || event.data?.txHash) {
        // Handle direct signature in message data
        const finalSignature = event.data.signature || event.data.transactionHash || event.data.txHash;
        
        if (finalSignature && finalSignature !== transactionSignature) {
         
          setTransactionSignature(finalSignature);
          setStep('verifying');
        }
      }
    };

    window.addEventListener('message', handleMessage);

    return () => {
      clearInterval(interval);
      window.removeEventListener('message', handleMessage);
    };
  }, [open, step, transactionSignature]);

  /**
   * Update remaining time countdown
   */
  useEffect(() => {
    if (!expiryTime || step !== 'qr') return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((expiryTime - Date.now()) / 1000));
      setRemainingTime(remaining);

      if (remaining === 0) {
        toast.error('QR code expired. Please generate a new one.');
        setQrData(null);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiryTime, step]);

  /**
   * Generate QR code when modal opens
   */
  useEffect(() => {
    if (open && !qrData && !isLoading) {
      generateQRCode();
    }
  }, [open, qrData, isLoading, generateQRCode]);

  /**
   * Start polling for transaction by reference when QR is generated
   * Polling starts immediately when QR code is ready
   */
  useEffect(() => {
    if (!open || !reference || !qrData) return;

    // Start polling immediately when QR code is generated
   
    const startPolling = async () => {
      try {
        // Update step to polling (but keep QR visible)
        setPollingStatus({ attempt: 0, maxAttempts: 60, status: 'polling' });

        const signatureInfo = await pollTransactionByReference(reference, {
          interval: 10000, // Poll every 10 seconds
          maxAttempts: 60, // 10 minutes total (60 * 10 seconds)
          finality: 'confirmed',
          onProgress: (progress) => {
            setPollingStatus(progress);
          },
        });

        if (signatureInfo && signatureInfo.signature) {
         
          // Set transaction signature and move to verification step
          setTransactionSignature(signatureInfo.signature);
          setStep('verifying');
        }
      } catch (error) {
        console.error('❌ [Reference Polling] Polling failed:', error);
        // Don't set to failed yet - user might still complete transaction via deep link
        // Just log the error
        toast.error('Transaction polling timeout. Please check your wallet.');
      }
    };

    // Start polling immediately
    startPolling();

    // No cleanup needed - polling will complete or timeout on its own
  }, [open, reference, qrData]);

  /**
   * Reset when modal closes
   */
  useEffect(() => {
    if (!open) {
      setStep('qr');
      setQrData(null);
      setTransactionSignature(null);
      setPaymentInfo(null);
      setExpiryTime(null);
      setRemainingTime(300);
      setReference(null);
      setPollingStatus(null);
      if (pollingInterval) {
        clearInterval(pollingInterval);
        setPollingInterval(null);
      }
    }
  }, [open, pollingInterval]);

  /**
   * Handle payment verification success
   */
  const handleVerificationSuccess = useCallback((result) => {
    setStep('completed');
    toast.success(result.message || 'Payment completed successfully!');
    
    if (onSuccess) {
      onSuccess(result);
    }

    // Close modal after 2 seconds
    setTimeout(() => {
      onOpenChange(false);
    }, 2000);
  }, [onSuccess, onOpenChange]);

  /**
   * Handle payment verification error
   */
  const handleVerificationError = useCallback((error) => {
    setStep('failed');
    toast.error(error.message || 'Failed to verify payment');
    
    if (onError) {
      onError(error);
    }
  }, [onError]);

  /**
   * Format remaining time
   */
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-md bg-gradient-to-br from-purple-900/90 via-purple-800/90 to-pink-900/90 rounded-2xl shadow-2xl border border-purple-500/30 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-purple-500/30">
            <h2 className="text-xl font-bold text-white">{title}</h2>
            <button
              onClick={() => onOpenChange(false)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              disabled={step === 'verifying'}
            >
              <X className="h-5 w-5 text-white/70" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Step 1: QR Code Display */}
            {step === 'qr' && (
              <>
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <Loader2 className="h-12 w-12 text-purple-300 animate-spin" />
                    <p className="text-white/70 text-sm">Generating QR code...</p>
                  </div>
                ) : qrData?.qrUrl ? (
                  <>
                    {/* Payment Info */}
                    {paymentInfo && (
                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-white/70 text-sm">Amount</span>
                            <span className="text-white font-semibold">
                              {paymentInfo.amount?.toFixed(8)} {coin}
                            </span>
                          </div>
                          {paymentInfo.totalPriceUsd && (
                            <div className="flex justify-between items-center">
                              <span className="text-white/70 text-sm">USD Value</span>
                              <span className="text-white/90 text-sm">
                                ${paymentInfo.totalPriceUsd.toFixed(2)}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* QR Code */}
                    <div className="flex flex-col items-center space-y-4">
                      <p className="text-white/70 text-sm font-semibold">Scan with Phantom Wallet</p>
                      <div className="bg-white p-4 rounded-xl shadow-lg">
                        <QRCode
                          value={qrData.qrUrl}
                          size={256}
                          level="H"
                        />
                      </div>

                      {/* Expiry Timer */}
                      {remainingTime > 0 && (
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="h-4 w-4 text-yellow-400" />
                          <span className="text-white/70">
                            Expires in: <span className="font-semibold text-yellow-400">{formatTime(remainingTime)}</span>
                          </span>
                        </div>
                      )}

                      {/* Instructions */}
                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <p className="text-white/70 text-xs text-center leading-relaxed">
                          Scan this QR code with your Phantom wallet mobile app to complete the payment.
                          After signing, you'll be redirected back to this app.
                        </p>
                      </div>

                      {/* Polling Status (shown while QR is displayed) */}
                      {pollingStatus && (
                        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 w-full">
                          <div className="flex items-center gap-3 mb-3">
                            <Loader2 className="h-5 w-5 text-blue-400 animate-spin" />
                            <p className="text-white font-semibold text-sm">Checking Blockchain...</p>
                          </div>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between items-center">
                              <span className="text-white/70">Polling Attempt:</span>
                              <span className="text-white font-semibold">
                                {pollingStatus.attempt} / {pollingStatus.maxAttempts}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-white/70">Status:</span>
                              <span className="text-blue-400 font-semibold">
                                {pollingStatus.status === 'polling' ? 'Searching on-chain...' : pollingStatus.status}
                              </span>
                            </div>
                            {pollingStatus.elapsedTime && (
                              <div className="flex justify-between items-center">
                                <span className="text-white/70">Elapsed Time:</span>
                                <span className="text-white font-semibold">
                                  {Math.floor(pollingStatus.elapsedTime / 60)}:{(pollingStatus.elapsedTime % 60).toString().padStart(2, '0')}
                                </span>
                              </div>
                            )}
                            <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
                              <div
                                className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${(pollingStatus.attempt / pollingStatus.maxAttempts) * 100}%` }}
                              />
                            </div>
                            <p className="text-white/50 text-xs text-center mt-2">
                              Polling Helius RPC every 10 seconds to find your transaction...
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Regenerate Button */}
                      <button
                        onClick={generateQRCode}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        Regenerate QR Code
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <AlertCircle className="h-12 w-12 text-yellow-400" />
                    <p className="text-white font-semibold">Failed to Generate QR Code</p>
                    <button
                      onClick={generateQRCode}
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-lg transition-colors"
                    >
                      Try Again
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Step 2: Polling for Transaction by Reference */}
            {step === 'polling' && (
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <Loader2 className="h-12 w-12 text-blue-500 animate-spin" />
                <p className="text-white font-semibold">Checking Blockchain for Transaction...</p>
                <p className="text-white/70 text-sm text-center">
                  Polling every 10 seconds using reference to find your transaction on-chain.
                </p>
                {pollingStatus && (
                  <div className="bg-white/5 rounded-lg p-4 border border-white/10 w-full max-w-md">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-white/70">Reference:</span>
                        <span className="text-white font-mono text-xs">
                          {reference?.substring(0, 20)}...
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-white/70">Polling Attempt:</span>
                        <span className="text-white font-semibold">
                          {pollingStatus.attempt} / {pollingStatus.maxAttempts}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-white/70">Status:</span>
                        <span className="text-blue-400 font-semibold">
                          {pollingStatus.status === 'polling' ? 'Searching...' : pollingStatus.status}
                        </span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${(pollingStatus.attempt / pollingStatus.maxAttempts) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
                <p className="text-white/50 text-xs text-center">
                  Please complete the transaction in your Phantom wallet.
                </p>
              </div>
            )}

            {/* Step 3: Verifying Payment */}
            {step === 'verifying' && transactionSignature && (
              <>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 font-semibold">✅ Transaction Found!</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Transaction Hash:</span>
                      <span className="font-mono text-gray-800 text-xs break-all">
                        {transactionSignature.substring(0, 20)}...
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Reference:</span>
                      <span className="font-mono text-gray-800 text-xs">
                        {reference?.substring(0, 20)}...
                      </span>
                    </div>
                  </div>
                </div>
                <PaymentVerification
                  signature={transactionSignature}
                  creatorId={creatorId}
                  subscriptionTierId={subscriptionTierId}
                  contentId={contentId}
                  onSuccess={handleVerificationSuccess}
                  onError={handleVerificationError}
                  autoVerify={true}
                  pollInterval={3000}
                  maxPollAttempts={60}
                />
              </>
            )}

            {/* Step 3: Completed */}
            {step === 'completed' && (
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <CheckCircle2 className="h-12 w-12 text-green-400" />
                <p className="text-white font-semibold">Payment Completed!</p>
                <p className="text-white/70 text-sm text-center">
                  Your payment has been successfully processed.
                </p>
              </div>
            )}

            {/* Step 4: Failed */}
            {step === 'failed' && (
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <XCircle className="h-12 w-12 text-red-400" />
                <p className="text-white font-semibold">Payment Failed</p>
                <p className="text-white/70 text-sm text-center">
                  The payment could not be completed. Please try again.
                </p>
                <button
                  onClick={() => {
                    setStep('qr');
                    setTransactionSignature(null);
                    generateQRCode();
                  }}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-lg transition-colors"
                >
                  Try Again
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

