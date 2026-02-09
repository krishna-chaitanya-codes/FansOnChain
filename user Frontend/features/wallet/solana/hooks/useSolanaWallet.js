'use client';

import { useWallet } from '@solana/wallet-adapter-react';

/**
 * Custom hook for Solana wallet functionality
 * Provides easy access to wallet state and methods
 * 
 * @returns {Object} Wallet state and methods
 */
export function useSolanaWallet() {
  const {
    publicKey,
    wallet,
    wallets,
    select,
    connecting,
    connected,
    disconnecting,
    disconnect,
    sendTransaction,
    signTransaction,
    signAllTransactions,
    signMessage,
  } = useWallet();

  return {
    // Wallet state
    publicKey,
    wallet,
    wallets,
    isConnected: connected,
    isConnecting: connecting,
    isDisconnecting: disconnecting,
    walletAddress: publicKey?.toBase58() || null,
    
    // Wallet methods
    selectWallet: select,
    disconnect,
    sendTransaction,
    signTransaction,
    signAllTransactions,
    signMessage,
  };
}

