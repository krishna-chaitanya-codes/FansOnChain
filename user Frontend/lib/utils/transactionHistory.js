/**
 * Transaction History Utilities
 * NOTE: Transactions are now fetched from backend API via api.getTransactionHistory()
 * These functions are kept as no-ops for backward compatibility, especially for mobile deeplink code.
 */

/**
 * Get all transaction hashes from localStorage
 * @returns {Array} Empty array - transactions are now fetched from backend API
 * @deprecated Use api.getTransactionHistory() instead
 */
export const getTransactionHistory = () => {
  // Transactions are now fetched from backend API, not localStorage
  return [];
};

/**
 * Add a transaction hash to history
 * @param {string} hash - Transaction hash
 * @param {string} type - Transaction type ('subscription' | 'ppv')
 * @param {string} creatorId - Creator ID (optional)
 * @param {string} contentId - Content ID (optional, for PPV)
 * @deprecated Transactions are now stored on backend. This function is a no-op for backward compatibility.
 */
export const addTransactionToHistory = (hash, type = 'subscription', creatorId = null, contentId = null) => {
  // No-op: Transactions are now stored on backend via API
  // Kept for backward compatibility, especially for mobile deeplink code
  return;
};

/**
 * Clear all transaction history
 * @deprecated Transactions are now stored on backend. This function is a no-op.
 */
export const clearTransactionHistory = () => {
  // No-op: Transactions are now stored on backend, not localStorage
  return;
};

