'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { getSolanaQrTransaction, pollTransactionStatus, verifySolanaTransaction } from '@/lib/services/TransactionQrService';
import { api } from '@/lib/api/services';
import { getQrExpiryTime, isQrExpired, getRemainingTime } from '@/lib/utils/qrTransactionUtils';
import toast from 'react-hot-toast';
import { logger } from '@/lib/utils/logger';

/**
 * Hook for managing QR-based Solana transactions
 * Handles QR generation, transaction polling, and payment confirmation
 * 
 * @param {Object} options - Hook options
 * @param {Function} [options.onSuccess] - Success callback
 * @param {Function} [options.onError] - Error callback
 * @param {Function} [options.onProgress] - Progress callback
 * @returns {Object} Hook state and methods
 */
export const useQrTransaction = (options = {}) => {
  const { onSuccess, onError, onProgress } = options;

  const [qrData, setQrData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState(null);
  const [expiryTime, setExpiryTime] = useState(null);
  const [remainingTime, setRemainingTime] = useState(120); // 2 minutes in seconds

  const pollingIntervalRef = useRef(null);
  const expiryIntervalRef = useRef(null);

  /**
   * Generate QR transaction data
   * @param {Object} params - Transaction parameters
   * @param {string} params.creatorId - Creator ID
   * @param {string} [params.subscriptionTierId] - Subscription tier ID
   * @param {string} [params.contentId] - Content ID
   * @param {string} [params.coin] - Coin type (default: SOL)
   * @returns {Promise<Object>} QR transaction data
   */
  const generateQrTransaction = useCallback(async (params) => {
    setIsLoading(true);
    setTransactionStatus(null);
    setQrData(null);

    try {

      // Get QR transaction from backend
      const transactionData = await getSolanaQrTransaction(params);

      if (!transactionData?.qrUrl) {
        throw new Error('Failed to generate QR code. QR URL is missing.');
      }

      // Set expiry time (2 minutes)
      const expiry = getQrExpiryTime();
      setExpiryTime(expiry);
      setRemainingTime(120);

      // Store QR data
      const qrDataWithExpiry = {
        ...transactionData,
        expiryTime: expiry,
        params, // Store original params for later use
      };

      setQrData(qrDataWithExpiry);

      // Start expiry countdown
      startExpiryCountdown(expiry);

      return qrDataWithExpiry;
    } catch (error) {
      const errorMessage = error.message || 'Failed to generate QR code';
      
      if (onError) {
        onError(error);
      } else {
        toast.error(errorMessage);
      }
      
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [onError]);

  /**
   * Start polling for transaction confirmation
   * @param {string} signature - Transaction signature
   * @param {Object} confirmParams - Parameters for payment confirmation
   * @returns {Promise<Object>} Confirmed transaction status
   */
  const startPolling = useCallback(async (signature, confirmParams) => {
    if (!signature) {
      throw new Error('Transaction signature is required');
    }

    setIsPolling(true);
    setTransactionStatus({ signature, confirmed: false, status: 'pending' });

    try {

      // Poll transaction status
      const status = await pollTransactionStatus(signature, {
        maxAttempts: 60, // 2 minutes (60 * 2 seconds)
        interval: 2000, // Poll every 2 seconds
        onProgress: (currentStatus, attempt) => {
          setTransactionStatus(currentStatus);
          if (onProgress) {
            onProgress(currentStatus, attempt);
          }
        },
      });

      // Transaction confirmed
      if (status.confirmed && !status.err) {

        // Confirm payment with backend
        if (confirmParams) {
          try {
            const confirmResult = await api.confirmPayment({
              creatorId: confirmParams.creatorId,
              tierId: confirmParams.tierId,
              contentId: confirmParams.contentId,
              autoRenew: confirmParams.autoRenew ?? true,
              paymentMethod: 'solana',
              transactionHash: signature,
              payments: confirmParams.payments,
            });


            if (onSuccess) {
              onSuccess({ status, confirmResult });
            } else {
              toast.success('Payment confirmed successfully!');
            }

            return { status, confirmResult };
          } catch (confirmError) {
            // Transaction is confirmed on-chain, but backend confirmation failed
            // This is a critical error - user paid but subscription not activated
            toast.error('Transaction confirmed but payment confirmation failed. Please contact support.');
            throw confirmError;
          }
        }

        if (onSuccess) {
          onSuccess({ status });
        }

        return { status };
      }

      // Transaction failed
      if (status.err) {
        const errorMessage = 'Transaction failed on blockchain';
        
        if (onError) {
          onError(new Error(errorMessage));
        } else {
          toast.error(errorMessage);
        }
        
        throw new Error(errorMessage);
      }

      // Timeout
      throw new Error('Transaction confirmation timeout');
    } catch (error) {
      
      if (onError) {
        onError(error);
      } else {
        toast.error(error.message || 'Failed to confirm transaction');
      }
      
      throw error;
    } finally {
      setIsPolling(false);
      setTransactionStatus(null);
    }
  }, [onSuccess, onError, onProgress]);

  /**
   * Verify transaction status (single check, no polling)
   * @param {string} signature - Transaction signature
   * @returns {Promise<Object>} Transaction status
   */
  const verifyTransaction = useCallback(async (signature) => {
    try {
      const status = await verifySolanaTransaction(signature);
      setTransactionStatus(status);
      return status;
    } catch (error) {
      throw error;
    }
  }, []);

  /**
   * Start expiry countdown timer
   * @param {Date} expiry - Expiry date
   */
  const startExpiryCountdown = useCallback((expiry) => {
    // Clear existing interval
    if (expiryIntervalRef.current) {
      clearInterval(expiryIntervalRef.current);
    }

    // Update countdown every second
    expiryIntervalRef.current = setInterval(() => {
      const remaining = getRemainingTime(expiry);
      setRemainingTime(remaining);

      // Check if expired
      if (isQrExpired(expiry)) {
        clearInterval(expiryIntervalRef.current);
        expiryIntervalRef.current = null;
        setRemainingTime(0);
        
        // Clear QR data if expired
        if (qrData) {
          toast.error('QR code expired. Please generate a new one.');
          reset();
        }
      }
    }, 1000);
  }, [qrData]);

  /**
   * Reset hook state
   */
  const reset = useCallback(() => {
    // Clear intervals
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    if (expiryIntervalRef.current) {
      clearInterval(expiryIntervalRef.current);
      expiryIntervalRef.current = null;
    }

    // Reset state
    setQrData(null);
    setIsLoading(false);
    setIsPolling(false);
    setTransactionStatus(null);
    setExpiryTime(null);
    setRemainingTime(120);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      if (expiryIntervalRef.current) {
        clearInterval(expiryIntervalRef.current);
      }
    };
  }, []);

  return {
    // State
    qrData,
    isLoading,
    isPolling,
    transactionStatus,
    expiryTime,
    remainingTime,
    isExpired: expiryTime ? isQrExpired(expiryTime) : false,

    // Methods
    generateQrTransaction,
    startPolling,
    verifyTransaction,
    reset,
  };
};

