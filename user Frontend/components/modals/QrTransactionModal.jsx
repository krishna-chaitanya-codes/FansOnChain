'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'react-qr-code';
import { 
  X, 
  Copy, 
  Check, 
  Loader2, 
  ExternalLink, 
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { useQrTransaction } from '@/hooks/useQrTransaction';
import { 
  extractSolanaPayUrl, 
  openPhantomWallet, 
  copyQrUrlToClipboard,
  formatRemainingTime,
  formatTransactionAmount,
  isPhantomInstalled
} from '@/lib/utils/qrTransactionUtils';
import toast from 'react-hot-toast';
import { logger } from '@/lib/utils/logger';

/**
 * QR Transaction Modal Component
 * Displays QR code for Solana Pay transactions with Phantom wallet integration
 * 
 * @param {Object} props
 * @param {boolean} props.open - Modal open state
 * @param {Function} props.onOpenChange - Modal open state change handler
 * @param {Object} props.transactionParams - Transaction parameters { creatorId, subscriptionTierId?, contentId?, coin? }
 * @param {Object} props.paymentInfo - Payment information from backend (optional, for display)
 * @param {Object} props.confirmParams - Parameters for payment confirmation { creatorId, tierId?, contentId?, payments }
 * @param {Function} props.onSuccess - Success callback
 * @param {Function} props.onError - Error callback
 * @param {string} props.title - Modal title (default: "Scan QR Code to Pay")
 */
export default function QrTransactionModal({
  open,
  onOpenChange,
  transactionParams,
  paymentInfo,
  confirmParams,
  onSuccess,
  onError,
  title = "Scan QR Code to Pay",
}) {
  const [copied, setCopied] = useState(false);
  const [isOpeningPhantom, setIsOpeningPhantom] = useState(false);
  const [transactionSignature, setTransactionSignature] = useState(null);

  const {
    qrData,
    isLoading,
    isPolling,
    transactionStatus,
    remainingTime,
    isExpired,
    generateQrTransaction,
    startPolling,
    reset,
  } = useQrTransaction({
    onSuccess: (result) => {
      if (onSuccess) {
        onSuccess(result);
      }
      // Close modal after short delay
      setTimeout(() => {
        onOpenChange(false);
      }, 2000);
    },
    onError: (error) => {
      if (onError) {
        onError(error);
      }
    },
  });

  // Generate QR code when modal opens
  useEffect(() => {
    if (open && transactionParams && !qrData && !isLoading) {
      generateQrTransaction(transactionParams).catch((error) => {
        logger.error('Failed to generate QR:', error);
      });
    }
  }, [open, transactionParams, qrData, isLoading, generateQrTransaction]);

  // Reset when modal closes
  useEffect(() => {
    if (!open) {
      reset();
      setCopied(false);
      setTransactionSignature(null);
      setIsOpeningPhantom(false);
    }
  }, [open, reset]);

  // Listen for transaction signature from URL params (Phantom callback)
  useEffect(() => {
    if (open && !transactionSignature && !isPolling) {
      const checkUrlParams = () => {
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search);
          const signature = urlParams.get('signature') || urlParams.get('transactionHash');
          
          if (signature && confirmParams) {
            setTransactionSignature(signature);
            
            // Start polling for confirmation
            startPolling(signature, confirmParams).catch((error) => {
              logger.error('Failed to poll transaction:', error);
            });
          }
        }
      };

      // Check immediately
      checkUrlParams();

      // Check periodically (in case user navigates back)
      const interval = setInterval(checkUrlParams, 2000);
      return () => clearInterval(interval);
    }
  }, [open, transactionSignature, isPolling, confirmParams, startPolling]);

  // Handle copy QR URL
  const handleCopyQrUrl = useCallback(async () => {
    if (!qrData?.qrUrl) return;

    const success = await copyQrUrlToClipboard(qrData.qrUrl);
    if (success) {
      setCopied(true);
      toast.success('QR code URL copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Failed to copy to clipboard');
    }
  }, [qrData]);

  // Handle open Phantom wallet
  const handleOpenPhantom = useCallback(async () => {
    if (!qrData?.qrUrl) return;

    setIsOpeningPhantom(true);
    try {
      const success = await openPhantomWallet(qrData.qrUrl);
      if (!success) {
        // Fallback: copy to clipboard
        await handleCopyQrUrl();
        toast('QR code copied! Open Phantom wallet and paste the URL.', {
          icon: '📋',
          duration: 5000,
        });
      }
    } catch (error) {
      toast.error('Failed to open Phantom wallet');
    } finally {
      setIsOpeningPhantom(false);
    }
  }, [qrData, handleCopyQrUrl]);

  // Extract plain URL for display
  const plainUrl = qrData?.qrUrl ? extractSolanaPayUrl(qrData.qrUrl) : null;

  // Calculate amounts for display
  const totalAmount = paymentInfo?.amount || qrData?.params?.amount || 0;
  const coin = paymentInfo?.coin?.toUpperCase() || qrData?.params?.coin?.toUpperCase() || 'SOL';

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
              disabled={isPolling}
            >
              <X className="h-5 w-5 text-white/70" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Loading State */}
            {isLoading && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="h-12 w-12 text-purple-300 animate-spin" />
                <p className="text-white/70 text-sm">Generating QR code...</p>
              </div>
            )}

            {/* QR Code Display */}
            {!isLoading && qrData?.qrUrl && !isExpired && (
              <>
                {/* Transaction Details */}
                {paymentInfo && (
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-white/70 text-sm">Amount</span>
                        <span className="text-white font-semibold">
                          {formatTransactionAmount(totalAmount, coin)} {coin}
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
                  <div className="bg-white p-4 rounded-xl shadow-lg">
                    <QRCode
                      value={qrData.qrUrl}
                      size={256}
                      level="H"
                    />
                  </div>

                  {/* Expiry Timer */}
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-yellow-400" />
                    <span className="text-white/70">
                      Expires in: <span className="font-semibold text-yellow-400">{formatRemainingTime(remainingTime)}</span>
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col gap-3 w-full">
                    {/* Open Phantom Button */}
                    <motion.button
                      onClick={handleOpenPhantom}
                      disabled={isOpeningPhantom || isPolling}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isOpeningPhantom ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Opening Phantom...</span>
                        </>
                      ) : (
                        <>
                          <ExternalLink className="h-4 w-4" />
                          <span>{isPhantomInstalled() ? 'Open Phantom Wallet' : 'Open in Phantom App'}</span>
                        </>
                      )}
                    </motion.button>

                    {/* Copy URL Button */}
                    <motion.button
                      onClick={handleCopyQrUrl}
                      disabled={copied || isPolling}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed border border-white/20"
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Copy QR URL</span>
                        </>
                      )}
                    </motion.button>
                  </div>

                  {/* Instructions */}
                  <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                    <p className="text-white/70 text-xs text-center leading-relaxed">
                      Scan this QR code with your Phantom wallet mobile app, or click "Open Phantom Wallet" to pay directly.
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* Expired State */}
            {isExpired && (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <AlertCircle className="h-12 w-12 text-yellow-400" />
                <p className="text-white font-semibold">QR Code Expired</p>
                <p className="text-white/70 text-sm text-center">
                  This QR code has expired. Please generate a new one.
                </p>
                <motion.button
                  onClick={() => generateQrTransaction(transactionParams)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-lg transition-colors"
                >
                  Generate New QR Code
                </motion.button>
              </div>
            )}

            {/* Polling State */}
            {isPolling && (
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <Loader2 className="h-10 w-10 text-purple-300 animate-spin" />
                <p className="text-white font-semibold">Confirming Transaction...</p>
                <p className="text-white/70 text-sm text-center">
                  Please wait while we verify your transaction on the blockchain.
                </p>
                {transactionStatus && (
                  <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                    <p className="text-white/70 text-xs">
                      Status: <span className="font-semibold text-white">{transactionStatus.status || 'pending'}</span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Transaction Status */}
            {transactionStatus?.confirmed && !isPolling && (
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <CheckCircle2 className="h-12 w-12 text-green-400" />
                <p className="text-white font-semibold">Transaction Confirmed!</p>
                <p className="text-white/70 text-sm text-center">
                  Your payment has been successfully processed.
                </p>
              </div>
            )}

            {transactionStatus?.err && !isPolling && (
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <XCircle className="h-12 w-12 text-red-400" />
                <p className="text-white font-semibold">Transaction Failed</p>
                <p className="text-white/70 text-sm text-center">
                  The transaction could not be completed. Please try again.
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

