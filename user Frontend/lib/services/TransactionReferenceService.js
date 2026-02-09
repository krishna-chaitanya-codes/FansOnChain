/**
 * Transaction Reference Service
 * Finds Solana transactions by reference using Helius RPC
 */

import { Connection, PublicKey } from '@solana/web3.js';
import { findReference } from '@solana/pay';
import { getSolanaRpcUrl } from '@/lib/config/solana';
import { logger } from '@/lib/utils/logger';

/**
 * Find transaction by reference using getSignaturesForAddress (faster, finds transactions immediately)
 * This method finds transactions that involve the reference address
 * @param {string} reference - Base58 encoded reference (Solana PublicKey)
 * @param {Object} options - Options
 * @param {string} options.finality - Transaction finality ('confirmed' or 'finalized')
 * @returns {Promise<Object|null>} Transaction signature info or null if not found
 */
export const findTransactionByReferenceSignatures = async (reference, options = {}) => {
  try {
    const { finality = 'confirmed' } = options;

    if (!reference) {
      throw new Error('Reference is required');
    }



    // CRITICAL: Detect and reject hex references
    const isHex = /^[0-9a-f]+$/i.test(reference);
    if (isHex) {
     
      throw new Error(`Invalid reference format: Hex detected. Expected Base58. Reference: ${reference}`);
    }

    // Create connection using Helius RPC
    const rpcUrl = getSolanaRpcUrl();
    
    const connection = new Connection(rpcUrl, finality);

    // Convert reference to PublicKey
    let referencePublicKey;
    try {
      referencePublicKey = new PublicKey(reference);
    } catch (error) {
      throw new Error(`Invalid reference format: ${error.message}. Reference: ${reference}`);
    }

    // Get recent signatures for this reference address
    
    const startTime = Date.now();
    const signatures = await connection.getSignaturesForAddress(
      referencePublicKey,
      { limit: 10 }, // Get last 10 transactions involving this reference
    );
    const endTime = Date.now();
    const duration = endTime - startTime;

    if (signatures.length === 0) {
      return null; // Return null to indicate "not found yet"
    }

    // Get the most recent transaction (first in the array)
    const latestSignature = signatures[0];
    const txHash = latestSignature.signature;
    
    
    
    
    return {
      signature: txHash,
      slot: latestSignature.slot,
      confirmationStatus: latestSignature.confirmationStatus,
      blockTime: latestSignature.blockTime,
      err: latestSignature.err,
      reference: reference,
    };
  } catch (error) {
    // Check if this is a "not found yet" error (expected during polling)
    if (error.message && (
        error.message.includes('not found') || 
        error.message.includes('could not find')
    )) {
      return null;
    }

    
    throw error;
  }
};

/**
 * Find transaction by reference using Solana Pay findReference
 * @param {string} reference - Reference string from QR generation
 * @param {Object} options - Options
 * @param {string} options.finality - Transaction finality ('confirmed' or 'finalized')
 * @returns {Promise<Object|null>} Transaction signature info or null if not found
 */
export const findTransactionByReference = async (reference, options = {}) => {
  try {
    const { finality = 'confirmed' } = options;

    if (!reference) {
      throw new Error('Reference is required');
    }



    // Create connection using Helius RPC
    const rpcUrl = getSolanaRpcUrl();
    
    const connection = new Connection(rpcUrl, finality);

    // Convert reference string to PublicKey
    // Reference can be either:
    // 1. Base58-encoded PublicKey (standard Solana format)
    // 2. Hex string (needs to be converted to bytes first)
    let referencePublicKey;
    try {
      
      // Backend generates Base58 references using Keypair.generate().publicKey.toBase58()
      // So all references should be Base58 format (43-44 characters)
      // Try Base58 first, then fallback to hex only if Base58 fails
      
      // First, try to parse as Base58 (what backend should return)
      try {
        referencePublicKey = new PublicKey(reference);
      } catch (base58Error) {
        // Base58 parsing failed - check if it's hex
        const isHex = /^[0-9a-fA-F]+$/.test(reference);
        
        if (isHex) {
        
          
          // Only accept hex if it's exactly 64 characters (32 bytes = valid PublicKey)
          if (reference.length === 64) {
            const hexBytes = Buffer.from(reference, 'hex');
            referencePublicKey = new PublicKey(hexBytes);
          } else {
            // Invalid hex length - cannot be a valid PublicKey
            throw new Error(
              `Invalid reference format: Received hex string with ${reference.length} characters, but valid PublicKey requires ` +
              `64 hex chars (32 bytes) or 43-44 Base58 chars. Backend should return Base58. Reference: ${reference}`
            );
          }
        } else {
          // Not hex and not Base58 - invalid format
          console.error('❌ [Helius Polling] Reference is neither Base58 nor valid hex format');
          throw new Error(
            `Invalid reference format: Reference must be Base58 (43-44 chars) or hex (64 chars). ` +
            `Received: ${reference} (${reference.length} chars). Backend should return Base58. Error: ${base58Error.message}`
          );
        }
      }
    } catch (error) {
     
      throw new Error(`Invalid reference format: ${reference}. Error: ${error.message}`);
    }

    // Use Solana Pay findReference function
    const startTime = Date.now();
    const signatureInfo = await findReference(connection, referencePublicKey, {
      finality,
    });

    const endTime = Date.now();
    const duration = endTime - startTime;

    if (signatureInfo) {
      const txHash = signatureInfo.signature;
      
      
      
      
      return {
        signature: signatureInfo.signature,
        slot: signatureInfo.slot,
        reference: reference,
      };
    }

    return null;
  } catch (error) {
    // findReference throws an error if transaction not found
    if (error.message?.includes('not found') || error.message?.includes('No transaction')) {
      return null;
    }

    
    throw error;
  }
};

/**
 * Poll for transaction by reference
 * @param {string} reference - Reference string
 * @param {Object} options - Polling options
 * @param {number} options.interval - Polling interval in ms (default: 10000 = 10 seconds)
 * @param {number} options.maxAttempts - Maximum polling attempts (default: 60)
 * @param {string} options.finality - Transaction finality (default: 'confirmed')
 * @param {Function} options.onProgress - Progress callback
 * @returns {Promise<Object>} Transaction signature info
 */
export const pollTransactionByReference = async (reference, options = {}) => {
  const {
    interval = 10000, // 10 seconds
    maxAttempts = 60, // 10 minutes total (60 * 10 seconds)
    finality = 'confirmed',
    onProgress,
  } = options;



  let attempts = 0;
  const startTime = Date.now();

  while (attempts < maxAttempts) {
    try {
      attempts++;
      const attemptStartTime = Date.now();
      const elapsedTime = Math.floor((attemptStartTime - startTime) / 1000);

      if (onProgress) {
        onProgress({
          attempt: attempts,
          maxAttempts,
          status: 'polling',
          elapsedTime,
        });
      }


      // Try both methods: getSignaturesForAddress (faster) first, then findReference (more accurate)
      let signatureInfo = null;
      
      // Method 1: Try getSignaturesForAddress (finds transactions immediately)
      try {
        signatureInfo = await findTransactionByReferenceSignatures(reference, { finality });
        if (signatureInfo && signatureInfo.signature) {
          console.log('✅ [Helius Polling] Transaction found using getSignaturesForAddress method');
          console.log('📝 [Helius Polling] Transaction Hash:', signatureInfo.signature);
        }
      } catch (error) {
        // If it's a format error, don't try findReference (will also fail)
        if (error.message?.includes('Invalid reference format') || error.message?.includes('Hex detected')) {
          throw error; // Re-throw format errors immediately
        }
      }
      
      // Method 2: Fallback to findReference if getSignaturesForAddress didn't find it
      if (!signatureInfo || !signatureInfo.signature) {
        try {
          const findRefResult = await findTransactionByReference(reference, { finality });
          if (findRefResult && findRefResult.signature) {
            signatureInfo = findRefResult;
          }
        } catch (error) {
          // If it's a format error, throw it
          if (error.message?.includes('Invalid reference format') || error.message?.includes('Hex detected')) {
            throw error;
          }
          // For other errors, continue polling
        }
      }
      
      const attemptDuration = Date.now() - attemptStartTime;

      if (signatureInfo && signatureInfo.signature) {
        const totalDuration = Date.now() - startTime;
        const txHash = signatureInfo.signature;
        
        
        return signatureInfo;
      }

      // Transaction not found yet, wait before next attempt
      if (attempts < maxAttempts) {
        const waitTime = interval / 1000;
        
        await new Promise((resolve) => setTimeout(resolve, interval));
      }
    } catch (error) {
      const attemptDuration = Date.now() - Date.now();
      
      // Continue polling even if one attempt fails
      if (attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, interval));
      } else {
        throw error;
      }
    }
  }

  // Timeout - transaction not found within max attempts
  const totalDuration = Date.now() - startTime;
  
  throw new Error(
    `Transaction not found after ${attempts} attempts (${(attempts * interval) / 1000} seconds). Please check if the transaction was completed.`
  );
};

/**
 * Poll transaction status by reference using backend endpoint with scheduled polling
 * Polls at specific intervals: 10s, 20s, 30s, 50s, 70s, 90s, 120s
 * Also polls immediately if status is "not_found"
 * @param {string} reference - Base58 encoded reference from QR generation
 * @param {Object} options - Polling options
 * @param {Function} options.onProgress - Progress callback
 * @param {Object} options.cancellationRef - Ref object with { cancelled: boolean } to stop polling
 * @returns {Promise<Object>} Transaction status with signature
 */
export const pollTransactionStatusByReference = async (reference, options = {}) => {
  const {
    onProgress,
    cancellationRef = { cancelled: false },
    shouldContinuePolling = null, // Function to check if polling should continue (e.g., check payment method)
  } = options;

  // Dynamic import to avoid circular dependencies
  const { api } = await import('@/lib/api/services');

  // Scheduled polling intervals in seconds: 10s, 20s, 30s, 50s, 70s, 90s, 120s
  // Total 7 API calls maximum in 2 minutes
  const pollingIntervals = [10, 20, 30, 50, 70, 90, 120];
  const maxDuration = 120000; // 2 minutes in milliseconds

  const startTime = Date.now();
  let attempts = 0;
  const timeoutIds = [];

  // Helper function to check status
  const checkStatus = async () => {
    // Check cancellation flag
    if (cancellationRef.cancelled) {
      throw new Error('Polling cancelled');
    }

    // Check if polling should continue (e.g., verify payment method before each call)
    if (shouldContinuePolling && typeof shouldContinuePolling === 'function') {
      const shouldContinue = shouldContinuePolling();
      if (!shouldContinue) {
        cancellationRef.cancelled = true; // Set cancellation flag
        throw new Error('Polling cancelled');
      }
    }

    attempts++;
    const attemptStartTime = Date.now();
    const elapsedTime = Math.floor((attemptStartTime - startTime) / 1000);


    if (onProgress) {
      onProgress({
        attempt: attempts,
        maxAttempts: pollingIntervals.length,
        status: 'polling',
        elapsedTime,
      });
    }


    // Call backend status endpoint
    const statusResponse = await api.getSolanaTransactionStatus(reference);
    const attemptDuration = Date.now() - attemptStartTime;

    // Check if transaction is found and confirmed
    if (statusResponse.status === 'confirmed' || statusResponse.status === 'finalized') {
      const totalDuration = Date.now() - startTime;
      const txHash = statusResponse.signature;

      // Clear all timeouts
      timeoutIds.forEach(id => clearTimeout(id));

      if (onProgress) {
        onProgress({
          attempt: attempts,
          maxAttempts: pollingIntervals.length,
          elapsedTime,
          status: 'confirmed',
          signature: txHash,
        });
      }

      return {
        signature: txHash,
        slot: statusResponse.slot,
        confirmationStatus: statusResponse.status,
        blockTime: statusResponse.blockTime,
        err: statusResponse.err,
        reference: reference,
      };
    } else if (statusResponse.status === 'failed') {
      const totalDuration = Date.now() - startTime;

      // Clear all timeouts
      timeoutIds.forEach(id => clearTimeout(id));

      if (onProgress) {
        onProgress({
          attempt: attempts,
          maxAttempts: pollingIntervals.length,
          elapsedTime: Math.floor(totalDuration / 1000),
          status: 'failed',
          error: statusResponse.err,
        });
      }

      throw new Error(`Transaction failed on blockchain: ${JSON.stringify(statusResponse.err)}`);
    } else if (statusResponse.status === 'pending') {
      // Transaction found but pending - stop polling (status is not "not_found")
      // Return a special marker to stop polling
      return { stopPolling: true, status: 'pending', signature: statusResponse.signature };
    } else if (statusResponse.status === 'not_found') {
      // Transaction not found yet - continue to next scheduled interval
      return null; // Continue to scheduled polling
    }

    // Any other status - stop polling
    return { stopPolling: true, status: statusResponse.status };
  };

  // Create promise that resolves/rejects when transaction is found or timeout
  return new Promise(async (resolve, reject) => {
    let resolved = false;
    let shouldStopPolling = false; // Flag to stop polling if status is not "not_found"

    const resolveOnce = (value) => {
      if (!resolved) {
        resolved = true;
        shouldStopPolling = true;
        timeoutIds.forEach(id => clearTimeout(id));
        resolve(value);
      }
    };

    const rejectOnce = (error) => {
      if (!resolved) {
        resolved = true;
        shouldStopPolling = true;
        timeoutIds.forEach(id => clearTimeout(id));
        reject(error);
      }
    };

    // Check cancellation immediately before scheduling
    if (cancellationRef.cancelled) {
      rejectOnce(new Error('Polling cancelled'));
      return;
    }

    // Schedule polling at specific intervals: 10s, 20s, 30s, 50s, 70s, 90s, 120s
    // Total 7 API calls maximum in 2 minutes
    pollingIntervals.forEach((intervalSeconds, index) => {
      const timeoutId = setTimeout(async () => {
        
        // Check cancellation BEFORE making API call
        if (cancellationRef.cancelled) {
          // Clear all remaining timeouts
          timeoutIds.forEach(id => {
            if (id !== timeoutId) clearTimeout(id);
          });
          if (!resolved) {
            rejectOnce(new Error('Polling cancelled'));
          }
          return;
        }

        // Check if polling should continue (verify payment method before each call)
        if (shouldContinuePolling && typeof shouldContinuePolling === 'function') {
          const shouldContinue = shouldContinuePolling();
          if (!shouldContinue) {
            cancellationRef.cancelled = true; // Set cancellation flag
            // Clear all remaining timeouts
            timeoutIds.forEach(id => {
              if (id !== timeoutId) clearTimeout(id);
            });
            if (!resolved) {
              rejectOnce(new Error('Polling cancelled'));
            }
            return;
          }
        }
        
        if (resolved || shouldStopPolling) {
          return;
        }

        try {
          const result = await checkStatus();
          if (result) {
            if (result.stopPolling) {
              // Status is not "not_found" - stop polling
              shouldStopPolling = true;
              timeoutIds.forEach(id => clearTimeout(id));
              // If pending, we still want to return the signature if available
              if (result.signature) {
                resolveOnce({
                  signature: result.signature,
                  slot: null,
                  confirmationStatus: result.status,
                  reference: reference,
                });
              } else {
                rejectOnce(new Error('Transaction status is not "not_found" - stopping polling'));
              }
            } else {
              // Transaction confirmed or failed
              resolveOnce(result);
            }
          } else {
            console.log(`✅ [Backend Polling] Check #${index + 1} completed - status was "not_found", continuing to next interval`);
          }
          // If result is null, status was "not_found" - continue to next interval
        } catch (error) {
          console.error(`❌ [Backend Polling] Error in check #${index + 1}:`, error.message);
          if (error.message === 'Polling cancelled') {
            // Clear all remaining timeouts when cancelled
            timeoutIds.forEach(id => {
              if (id !== timeoutId) clearTimeout(id);
            });
            rejectOnce(error);
          } else if (error.message?.includes('Transaction failed')) {
            rejectOnce(error);
          }
          // Continue polling for other errors
        }
      }, intervalSeconds * 1000);
      timeoutIds.push(timeoutId);
    });

    // Set up a periodic check to detect cancellation between scheduled intervals
    // This ensures immediate cancellation when user switches payment method or closes modal
    const cancellationCheckInterval = setInterval(() => {
      // Check cancellation flag
      if (cancellationRef.cancelled && !resolved) {
        clearInterval(cancellationCheckInterval);
        timeoutIds.forEach(id => clearTimeout(id));
        rejectOnce(new Error('Polling cancelled'));
        return;
      }

      // Check if polling should continue (verify payment method and modal state)
      if (shouldContinuePolling && typeof shouldContinuePolling === 'function') {
        const shouldContinue = shouldContinuePolling();
        if (!shouldContinue && !resolved) {
          cancellationRef.cancelled = true; // Set cancellation flag
          clearInterval(cancellationCheckInterval);
          timeoutIds.forEach(id => clearTimeout(id));
          rejectOnce(new Error('Polling cancelled'));
          return;
        }
      }

      if (resolved) {
        clearInterval(cancellationCheckInterval);
      }
    }, 1000); // Check every second

    // Set overall timeout
    const overallTimeoutId = setTimeout(() => {
      if (!resolved) {
        const totalDuration = Date.now() - startTime;
        rejectOnce(new Error('Transaction not found after 2 minutes'));
      }
    }, maxDuration);
    timeoutIds.push(overallTimeoutId);
  });
};

