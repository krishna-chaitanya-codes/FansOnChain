/**
 * ============================================
 * SOLANA NETWORK CONFIGURATION
 * ============================================
 * Configure Solana network and RPC endpoints
 * This affects all Solana wallet connections and transactions
 */

// ============================================
// NETWORK SELECTION
// ============================================
// ⚙️ CHANGE THIS FOR PRODUCTION:
// Set NEXT_PUBLIC_SOLANA_NETWORK in your .env.local or .env.production file
//
// Options:
//   - 'devnet'  : For testing (free, no real SOL needed)
//   - 'mainnet' : For production (real SOL, real transactions)
//
// Development Example:
//   NEXT_PUBLIC_SOLANA_NETWORK=devnet
//
// Production Example:
//   NEXT_PUBLIC_SOLANA_NETWORK=mainnet
//
// ⚠️ IMPORTANT:
// - Must start with NEXT_PUBLIC_ to be available in browser
// - Defaults to 'mainnet' if not set
// - Changing this affects all Solana functionality
const getEnvNetwork = () => {
  // Try to read from environment variable (works in both server and client)
  if (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SOLANA_NETWORK) {
    const envNetwork = process.env.NEXT_PUBLIC_SOLANA_NETWORK.toLowerCase();
    // Validate network value
    if (envNetwork === 'mainnet' || envNetwork === 'devnet') {
      return envNetwork;
    }
    console.warn(`⚠️ Invalid NEXT_PUBLIC_SOLANA_NETWORK="${process.env.NEXT_PUBLIC_SOLANA_NETWORK}", defaulting to mainnet`);
  }
  // ⚠️ PRODUCTION DEFAULT: Always use mainnet unless explicitly set to devnet
  // This ensures all Solana connections use mainnet (not devnet) in production
  return 'mainnet';
};

export const SOLANA_NETWORK = getEnvNetwork();

// Debug log to verify environment variable is being read
// if (typeof window !== 'undefined') {
//   console.log('🔧 Solana Network Config:', {
//     envVar: process.env?.NEXT_PUBLIC_SOLANA_NETWORK,
//     resolvedNetwork: SOLANA_NETWORK,
//     cluster: SOLANA_NETWORK === 'mainnet' ? 'mainnet-beta' : SOLANA_NETWORK,
//   });
// }

// ============================================
// NETWORK-SPECIFIC CONFIGURATIONS
// ============================================

/**
 * ============================================
 * SOLANA RPC URL CONFIGURATION
 * ============================================
 * RPC URLs for connecting to Solana networks
 * 
 * ⚙️ OPTIONAL: Override with custom RPC URL
 * Set NEXT_PUBLIC_SOLANA_RPC_URL in your .env.local or .env.production file
 * 
 * Default RPC URLs (used if NEXT_PUBLIC_SOLANA_RPC_URL is not set):
 * - Devnet:  Public Solana devnet RPC
 * - Mainnet: Helius RPC (better reliability than public RPC)
 * 
 * Custom RPC Example:
 *   NEXT_PUBLIC_SOLANA_RPC_URL=https://your-custom-rpc-url.com
 * 
 * ⚠️ NOTE: 
 * - If set, this URL will be used for BOTH devnet and mainnet
 * - Leave unset to use default URLs for each network
 * - Custom RPCs can provide better performance/reliability
 */
const DEFAULT_RPC_URLS = {
  devnet: 'https://api.devnet.solana.com',
  mainnet: 'https://april-ybrd7e-fast-mainnet.helius-rpc.com', // Using Helius RPC for better reliability
};

// Get custom RPC URL from environment variable if provided
const getCustomRpcUrl = () => {
  if (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SOLANA_RPC_URL) {
    return process.env.NEXT_PUBLIC_SOLANA_RPC_URL;
  }
  return null;
};

export const SOLANA_RPC_URLS = {
  devnet: getCustomRpcUrl() || DEFAULT_RPC_URLS.devnet,
  mainnet: getCustomRpcUrl() || DEFAULT_RPC_URLS.mainnet,
};

/**
 * SPL Token mint addresses for different networks
 */
export const SPL_TOKEN_MINTS = {
  devnet: {
    USDC: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
    USDT: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
  },
  mainnet: {
    USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    USDT: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
  },
};

/**
 * Get the current RPC URL based on SOLANA_NETWORK
 * 
 * ⚠️ IMPORTANT FOR PRODUCTION:
 * - Mainnet uses Helius RPC (https://april-ybrd7e-fast-mainnet.helius-rpc.com)
 * - This ensures recent blockhash retrieval uses Helius for better reliability
 * - All Solana connections (including blockhash) use this RPC URL
 * 
 * @returns {string} RPC URL (Helius for mainnet, public RPC for devnet)
 */
export const getSolanaRpcUrl = () => {
  // Ensure we're using mainnet in production
  const network = SOLANA_NETWORK;
  if (network !== 'mainnet' && network !== 'devnet') {
    console.warn(`⚠️ Invalid network "${network}", defaulting to mainnet`);
    return SOLANA_RPC_URLS.mainnet; // Default to mainnet for safety
  }
  return SOLANA_RPC_URLS[network];
};

/**
 * Get cluster name for clusterApiUrl()
 * clusterApiUrl() expects 'mainnet-beta' not 'mainnet'
 */
export const getSolanaCluster = () => {
  return SOLANA_NETWORK === 'mainnet' ? 'mainnet-beta' : SOLANA_NETWORK;
};

/**
 * Get SPL token mint address for current network
 */
export const getSplTokenMint = (tokenSymbol) => {
  return SPL_TOKEN_MINTS[SOLANA_NETWORK]?.[tokenSymbol] || null;
};

/**
 * Check if current network is mainnet
 */
export const isMainnet = () => {
  return SOLANA_NETWORK === 'mainnet';
};

/**
 * Check if current network is devnet
 */
export const isDevnet = () => {
  return SOLANA_NETWORK === 'devnet';
};

