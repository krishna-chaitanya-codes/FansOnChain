'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { API_ROUTES } from '@/lib/api/routes';
import { api } from '@/lib/api/services';

/**
 * Payment Verification Component
 * Verifies payment completion after QR code scanning using backend services
 * 
 * @param {Object} props
 * @param {string} props.signature - Transaction signature from wallet (required)
 * @param {number} props.creatorId - Creator ID (required)
 * @param {number} props.subscriptionTierId - Subscription tier ID (optional, for subscriptions)
 * @param {string} props.contentId - Content ID (optional, for PPV content)
 * @param {Function} props.onSuccess - Success callback with result { transactionId, subscriptionId?, message }
 * @param {Function} props.onError - Error callback
 * @param {boolean} props.autoVerify - Auto-verify on mount if signature is provided (default: true)
 * @param {number} props.pollInterval - Polling interval in ms if payment is pending (default: 3000)
 * @param {number} props.maxPollAttempts - Maximum polling attempts (default: 60)
 */
export default function PaymentVerification({
  signature,
  creatorId,
  subscriptionTierId,
  contentId,
  onSuccess,
  onError,
  autoVerify = true,
  pollInterval = 3000,
  maxPollAttempts = 60,
}) {
  const [verificationStatus, setVerificationStatus] = useState('idle'); // 'idle' | 'verifying' | 'polling' | 'completed' | 'failed'
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState(null);
  const [pollAttempts, setPollAttempts] = useState(0);

  /**
   * Verify and process payment using backend API
   * POST /transactions/solana/verify-and-process
   */
  const verifyAndProcessPayment = useCallback(async (txSignature) => {
    try {
     
      
      setVerificationStatus('verifying');
      setError(null);
      setPollAttempts(0);

      // Validate required parameters
      if (!txSignature) {
        throw new Error('Transaction signature is required');
      }

      if (!creatorId) {
        throw new Error('Creator ID is required');
      }

      // Validate that either subscriptionTierId or contentId is provided
      if (!subscriptionTierId && !contentId) {
        throw new Error('Either subscriptionTierId or contentId must be provided');
      }

      if (subscriptionTierId && contentId) {
        throw new Error('Cannot provide both subscriptionTierId and contentId');
      }

      // Prepare request body
      const requestBody = {
        signature: txSignature,
        creatorId: String(creatorId),
      };

      if (subscriptionTierId) {
        requestBody.subscriptionTierId = String(subscriptionTierId);
      }

      if (contentId) {
        requestBody.contentId = contentId;
      }

      // Call backend API using service method
      const result = await api.verifyAndProcessSolanaPayment(requestBody);

      // Check if verification was successful
      if (result.success && result.data) {
        setVerificationResult(result.data);
        setVerificationStatus('completed');
        
        if (onSuccess) {
          onSuccess(result.data);
        }

        return result.data;
      } else {
        throw new Error(result.message || 'Payment verification failed');
      }
    } catch (err) {
      const errorMessage = err.message || 'Failed to verify payment';
      setError(errorMessage);
      setVerificationStatus('failed');
      
      if (onError) {
        onError(err);
      } else {
        toast.error(errorMessage);
      }

      throw err;
    }
  }, [creatorId, subscriptionTierId, contentId, onSuccess, onError]);

  /**
   * Check transaction status using verify endpoint
   * GET /transactions/solana/verify?signature=xxx
   */
  const checkTransactionStatus = useCallback(async (txSignature) => {
    try {
      const status = await api.verifySolanaTransaction(txSignature);
      return status;
    } catch (err) {
     
      return null;
    }
  }, []);

  /**
   * Poll for payment completion
   * First checks transaction status, then verifies and processes
   */
  const pollForPaymentCompletion = useCallback(async (txSignature) => {
    if (pollAttempts >= maxPollAttempts) {
      setError('Payment verification timed out. Please try again or contact support.');
      setVerificationStatus('failed');
      if (onError) {
        onError(new Error('Payment verification timed out'));
      }
      return;
    }

    setVerificationStatus('polling');
    setPollAttempts(prev => prev + 1);

    try {
      // First check if transaction is confirmed on blockchain
      const txStatus = await checkTransactionStatus(txSignature);

      if (txStatus && txStatus.confirmed && !txStatus.err) {
        // Transaction is confirmed, now verify and process
        try {
          await verifyAndProcessPayment(txSignature);
        } catch (err) {
          // If verification fails, continue polling (might be processing)
          if (pollAttempts < maxPollAttempts - 1) {
            setTimeout(() => {
              pollForPaymentCompletion(txSignature);
            }, pollInterval);
          } else {
            throw err;
          }
        }
      } else if (txStatus && txStatus.err) {
        // Transaction failed on blockchain
        throw new Error('Transaction failed on blockchain');
      } else {
        // Transaction not confirmed yet, continue polling
        if (pollAttempts < maxPollAttempts) {
          setTimeout(() => {
            pollForPaymentCompletion(txSignature);
          }, pollInterval);
        } else {
          throw new Error('Transaction not confirmed after maximum polling attempts');
        }
      }
    } catch (err) {
      const errorMessage = err.message || 'Failed to verify payment';
      setError(errorMessage);
      setVerificationStatus('failed');
      
      if (onError) {
        onError(err);
      } else {
        toast.error(errorMessage);
      }
    }
  }, [pollAttempts, maxPollAttempts, pollInterval, checkTransactionStatus, verifyAndProcessPayment, onError]);

  /**
   * Start verification process
   */
  const startVerification = useCallback(async () => {
    if (!signature) {
      setError('Transaction signature is required');
      return;
    }

    // First check transaction status
    const txStatus = await checkTransactionStatus(signature);

    if (txStatus && txStatus.confirmed && !txStatus.err) {
      // Transaction is confirmed, verify and process immediately
      await verifyAndProcessPayment(signature);
    } else if (txStatus && txStatus.err) {
      // Transaction failed
      setError('Transaction failed on blockchain');
      setVerificationStatus('failed');
      if (onError) {
        onError(new Error('Transaction failed on blockchain'));
      }
    } else {
      // Transaction not confirmed yet, start polling
      await pollForPaymentCompletion(signature);
    }
  }, [signature, checkTransactionStatus, verifyAndProcessPayment, pollForPaymentCompletion, onError]);

  // Auto-verify on mount if autoVerify is true and signature is provided
  useEffect(() => {
    if (autoVerify && signature && verificationStatus === 'idle') {
      startVerification();
    }
  }, [autoVerify, signature, verificationStatus, startVerification]);

  // Manual retry function
  const handleRetry = useCallback(() => {
    setVerificationStatus('idle');
    setError(null);
    setVerificationResult(null);
    setPollAttempts(0);
    startVerification();
  }, [startVerification]);

  // Render status UI
  const renderStatus = () => {
    switch (verificationStatus) {
      case 'idle':
        return (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <AlertCircle className="h-12 w-12 text-gray-400" />
            <p className="text-gray-600 font-semibold">Ready to Verify</p>
            <p className="text-gray-500 text-sm text-center">
              Click verify to check payment status
            </p>
            <button
              onClick={startVerification}
              className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-lg transition-colors"
            >
              Verify Payment
            </button>
          </div>
        );

      case 'verifying':
        return (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader2 className="h-12 w-12 text-purple-500 animate-spin" />
            <p className="text-gray-700 font-semibold">Verifying Payment...</p>
            <p className="text-gray-500 text-sm text-center">
              Please wait while we verify your transaction on the blockchain.
            </p>
          </div>
        );

      case 'polling':
        return (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader2 className="h-12 w-12 text-blue-500 animate-spin" />
            <p className="text-gray-700 font-semibold">Waiting for Confirmation...</p>
            <p className="text-gray-500 text-sm text-center">
              Transaction is being processed on the blockchain.
              <br />
              Attempt {pollAttempts} of {maxPollAttempts}
            </p>
            <div className="w-full max-w-xs bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(pollAttempts / maxPollAttempts) * 100}%` }}
              />
            </div>
          </div>
        );

      case 'completed':
        return (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
            <p className="text-gray-700 font-semibold">Payment Verified!</p>
            <p className="text-gray-500 text-sm text-center">
              Your payment has been successfully processed.
            </p>
            {verificationResult && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 w-full max-w-md">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transaction ID:</span>
                    <span className="font-mono text-gray-800 text-xs">
                      {verificationResult.transactionId?.substring(0, 20)}...
                    </span>
                  </div>
                  {verificationResult.subscriptionId && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subscription ID:</span>
                      <span className="font-semibold text-gray-800">
                        {verificationResult.subscriptionId}
                      </span>
                    </div>
                  )}
                  {verificationResult.message && (
                    <p className="text-gray-700 mt-2">{verificationResult.message}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        );

      case 'failed':
        return (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <XCircle className="h-12 w-12 text-red-500" />
            <p className="text-gray-700 font-semibold">Verification Failed</p>
            <p className="text-gray-500 text-sm text-center">
              {error || 'Failed to verify payment. Please try again.'}
            </p>
            <button
              onClick={handleRetry}
              className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Verification
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="w-full">
      {renderStatus()}
    </div>
  );
}

