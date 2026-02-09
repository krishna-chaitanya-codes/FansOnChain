/**
 * Transaction QR Service
 * Handles QR code transaction generation and verification with backend
 */

import { API_ROUTES, BASE_API_URL } from '../api/routes';
import { logger } from '../utils/logger';

/**
 * Retry function with exponential backoff
 * @param {Function} fn - Function to retry
 * @param {number} maxRetries - Maximum number of retries
 * @param {number} initialDelay - Initial delay in milliseconds
 * @returns {Promise<any>} Result of the function
 */
const retryWithBackoff = async (fn, maxRetries = 3, initialDelay = 1000) => {
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry on client errors (4xx) except 429
      if (error.message?.includes('429') || error.message?.includes('503') || error.message?.includes('Service unavailable')) {
        if (attempt < maxRetries) {
          const delay = initialDelay * Math.pow(2, attempt);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
      }
      
      // Don't retry on other errors
      throw error;
    }
  }
  
  throw lastError;
};

/**
 * Get Solana Pay QR transaction URL using the new generate-qr endpoint
 * @param {Object} params - Transaction parameters
 * @param {string} params.creatorId - Creator ID
 * @param {string} [params.subscriptionTierId] - Subscription tier ID (for subscriptions)
 * @param {string} [params.contentId] - Content ID (for PPV content)
 * @param {string} [params.coin] - Coin type (SOL, USDT, USDC) - defaults to SOL
 * @param {string} [params.amount] - Optional amount (will be calculated if not provided)
 * @returns {Promise<Object>} Response with qrUrl, reference, transactionUrl
 */
export const getSolanaQrTransaction = async (params) => {
  try {
    
    const { creatorId, subscriptionTierId, contentId, coin = 'USDT', amount } = params;

    if (!creatorId) {
      throw new Error('Creator ID is required');
    }

    if (!subscriptionTierId && !contentId) {
      throw new Error('Either subscriptionTierId or contentId must be provided');
    }

    if (subscriptionTierId && contentId) {
      throw new Error('Cannot provide both subscriptionTierId and contentId');
    }

    // Build request body for POST /transactions/generate-qr
    const requestBody = {
      creatorId: String(creatorId),
      coin: coin.toUpperCase(),
    };

    if (subscriptionTierId) {
      requestBody.subscriptionTierId = String(subscriptionTierId);
    }

    if (contentId) {
      requestBody.contentId = String(contentId);
    }

    if (amount) {
      requestBody.amount = String(amount);
    }

    // Retry with exponential backoff for rate limit errors
    return await retryWithBackoff(async () => {
      // This is a public endpoint (no auth required) - Solana Pay spec
      // Use fetch directly since it's a public endpoint and doesn't need auth headers
      const response = await fetch(API_ROUTES.TRANSACTIONS.GENERATE_QR, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        // Handle specific error cases with user-friendly messages
        if (response.status === 429) {
          const errorMessage = errorData.message || 'Rate limit exceeded. The price service is temporarily unavailable. Please wait a moment and try again.';
          throw new Error(errorMessage);
        }
        
        if (response.status === 500) {
          const errorMessage = errorData.message || 'Server error. Please try again later.';
          throw new Error(errorMessage);
        }
        
        if (response.status === 503) {
          const errorMessage = errorData.message || 'Service temporarily unavailable. The price service is rate-limited. Please wait a moment and try again.';
          throw new Error(errorMessage);
        }
        
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
    
      // Log the QR code URL that will be encoded in the QR code
      if (data?.qrUrl) {
        // Decode the URL to show the actual URL (not URL-encoded)
        const decodedUrl = decodeURIComponent(data.qrUrl.replace('solana:', ''));
       
      }

      // Return data in format compatible with existing code
      // Map the new response format to match what components expect
      return {
        qrUrl: data.qrUrl,
        reference: data.reference,
        transactionUrl: data.transactionUrl,
        // For backward compatibility, also include these fields
        transaction: null, // Not provided by new endpoint
        message: `Payment QR code generated for ${coin.toUpperCase()}`,
        label: 'Commission Split Payment',
        icon: null, // Not provided by new endpoint
      };
    }, 3, 2000); // 3 retries with 2 second initial delay
  } catch (error) {
    
    // Provide user-friendly error messages
    let errorMessage = error.message || 'Failed to generate QR transaction';
    
    if (errorMessage.includes('429') || errorMessage.includes('Rate limit')) {
      errorMessage = 'The price service is temporarily rate-limited. Please wait 30 seconds and try again.';
    } else if (errorMessage.includes('503') || errorMessage.includes('Service unavailable')) {
      errorMessage = 'The price service is temporarily unavailable. Please wait a moment and try again.';
    } else if (errorMessage.includes('500') || errorMessage.includes('Server error')) {
      errorMessage = 'Server error occurred. Please try again in a few moments.';
    }

    throw new Error(errorMessage);
  }
};

/**
 * Verify Solana transaction status
 * @param {string} signature - Transaction signature (hash)
 * @returns {Promise<Object>} Transaction status { signature, confirmed, status, slot, err }
 */
export const verifySolanaTransaction = async (signature) => {
  try {
    if (!signature) {
      throw new Error('Transaction signature is required');
    }

    const url = `${API_ROUTES.TRANSACTIONS.SOLANA_VERIFY}?signature=${encodeURIComponent(signature)}`;


    // This is a public endpoint (no auth required)
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    

    return data;
  } catch (error) {
    const errorMessage =
      error.response?.data?.message ||
      error.apiError?.message ||
      error.message ||
      'Failed to verify transaction';

    throw new Error(errorMessage);
  }
};

/**
 * Get detailed Solana transaction information
 * @param {string} signature - Transaction signature (hash)
 * @returns {Promise<Object>} Transaction details
 */
export const getSolanaTransactionDetails = async (signature) => {
  try {
    if (!signature) {
      throw new Error('Transaction signature is required');
    }

    const url = `${API_ROUTES.TRANSACTIONS.SOLANA_TRANSACTION}?signature=${encodeURIComponent(signature)}`;


    // This is a public endpoint (no auth required)
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    return data;
  } catch (error) {
    const errorMessage =
      error.response?.data?.message ||
      error.apiError?.message ||
      error.message ||
      'Failed to fetch transaction details';

    throw new Error(errorMessage);
  }
};

/**
 * Poll transaction status until confirmed or timeout
 * @param {string} signature - Transaction signature
 * @param {Object} options - Polling options
 * @param {number} [options.maxAttempts=60] - Maximum polling attempts
 * @param {number} [options.interval=2000] - Polling interval in milliseconds
 * @param {Function} [options.onProgress] - Progress callback
 * @returns {Promise<Object>} Final transaction status
 */
export const pollTransactionStatus = async (signature, options = {}) => {
  const { maxAttempts = 60, interval = 2000, onProgress } = options;

  let attempts = 0;

  while (attempts < maxAttempts) {
    try {
      const statusResponse = await verifySolanaTransaction(signature);
      const status = statusResponse?.data || statusResponse;

      if (onProgress) {
        onProgress(status, attempts);
      }

      // Transaction is confirmed or finalized
      if (status.confirmed) {
        return status;
      }

      // Transaction failed
      if (status.err) {
        return status;
      }

      // Wait before next attempt
      await new Promise((resolve) => setTimeout(resolve, interval));
      attempts++;
    } catch (error) {
      // Continue polling even if one request fails
      await new Promise((resolve) => setTimeout(resolve, interval));
      attempts++;
    }
  }

  // Timeout - transaction not confirmed within max attempts
  throw new Error('Transaction confirmation timeout. Please check your wallet.');
};

