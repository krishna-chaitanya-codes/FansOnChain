/**
 * QR Transaction Utilities
 * Helper functions for QR code generation and Phantom wallet integration
 */

/**
 * Extract URL from Solana Pay QR format
 * Solana Pay format: solana:https://...
 * @param {string} qrUrl - Solana Pay QR URL
 * @returns {string} Plain HTTPS URL
 */
export const extractSolanaPayUrl = (qrUrl) => {
  if (!qrUrl) return null;

  // Remove 'solana:' prefix if present
  if (qrUrl.startsWith('solana:')) {
    return decodeURIComponent(qrUrl.substring(7));
  }

  return qrUrl;
};

/**
 * Generate Phantom wallet deep link
 * @param {string} qrUrl - Solana Pay QR URL
 * @returns {string} Phantom deep link URL
 */
export const generatePhantomDeepLink = (qrUrl) => {
  if (!qrUrl) return null;

  // Phantom supports solana: protocol directly
  // Format: phantom://v1/open?url=<encoded-url>
  const encodedUrl = encodeURIComponent(qrUrl);
  return `phantom://v1/open?url=${encodedUrl}`;
};

/**
 * Check if Phantom wallet is installed (desktop)
 * @returns {boolean} True if Phantom extension is detected
 */
export const isPhantomInstalled = () => {
  if (typeof window === 'undefined') return false;
  return typeof window.solana !== 'undefined' && window.solana?.isPhantom;
};

/**
 * Open Phantom wallet with transaction
 * @param {string} qrUrl - Solana Pay QR URL
 * @returns {Promise<boolean>} True if opened successfully
 */
export const openPhantomWallet = async (qrUrl) => {
  if (!qrUrl) {
    throw new Error('QR URL is required');
  }

  // Check if Phantom extension is available (desktop)
  if (isPhantomInstalled()) {
    try {
      // Extract plain URL from Solana Pay format
      const plainUrl = extractSolanaPayUrl(qrUrl);

      // Phantom extension can handle the URL directly
      // We'll use window.open for mobile or fallback
      if (plainUrl) {
        // For desktop, try to use Phantom extension API
        if (window.solana && window.solana.connect) {
          // Note: Phantom extension handles solana: URLs automatically
          // We can also try opening the URL directly
          window.location.href = qrUrl;
          return true;
        }
      }
    } catch (error) {
      console.error('Failed to open Phantom extension:', error);
    }
  }

  // Fallback: Open deep link (works for mobile Phantom app)
  try {
    const deepLink = generatePhantomDeepLink(qrUrl);
    if (deepLink) {
      window.location.href = deepLink;
      return true;
    }
  } catch (error) {
    console.error('Failed to open Phantom deep link:', error);
  }

  // Final fallback: Copy to clipboard and show instructions
  return false;
};

/**
 * Copy QR URL to clipboard
 * @param {string} qrUrl - QR URL to copy
 * @returns {Promise<boolean>} True if copied successfully
 */
export const copyQrUrlToClipboard = async (qrUrl) => {
  if (!qrUrl) return false;

  try {
    await navigator.clipboard.writeText(qrUrl);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
};

/**
 * Format transaction amount for display
 * @param {number} amount - Transaction amount
 * @param {string} coin - Coin symbol (SOL, USDT, USDC)
 * @returns {string} Formatted amount string
 */
export const formatTransactionAmount = (amount, coin = 'SOL') => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return '0.00';
  }

  // Format to 8 decimal places for SOL, 6 for tokens
  const decimals = coin === 'SOL' ? 8 : 6;
  return amount.toFixed(decimals);
};

/**
 * Calculate QR code expiry time (2 minutes from now)
 * @returns {Date} Expiry date
 */
export const getQrExpiryTime = () => {
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + 2);
  return expiry;
};

/**
 * Check if QR code has expired
 * @param {Date} expiryTime - Expiry date
 * @returns {boolean} True if expired
 */
export const isQrExpired = (expiryTime) => {
  if (!expiryTime) return false;
  return new Date() > new Date(expiryTime);
};

/**
 * Get remaining time until expiry
 * @param {Date} expiryTime - Expiry date
 * @returns {number} Remaining seconds
 */
export const getRemainingTime = (expiryTime) => {
  if (!expiryTime) return 0;
  const now = new Date();
  const expiry = new Date(expiryTime);
  const diff = Math.max(0, Math.floor((expiry - now) / 1000));
  return diff;
};

/**
 * Format remaining time as MM:SS
 * @param {number} seconds - Remaining seconds
 * @returns {string} Formatted time string (MM:SS)
 */
export const formatRemainingTime = (seconds) => {
  if (seconds <= 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

