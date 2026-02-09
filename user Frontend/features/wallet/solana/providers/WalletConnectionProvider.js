'use client';

import React, { useMemo } from 'react';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { PhantomWalletAdapter, SolflareWalletAdapter, TrustWalletAdapter } from '@solana/wallet-adapter-wallets';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import { getSolanaRpcUrl } from '@/lib/config/solana';

export default function WalletConnectionProvider({ children }) {
  // 1️⃣ Network
  const network = WalletAdapterNetwork.Mainnet;

  // 2️⃣ Solana RPC endpoint - Using Helius RPC (configured in lib/config/solana.js)
  // ⚠️ IMPORTANT: Uses Helius RPC for mainnet instead of public Solana RPC
  // This ensures better reliability and performance
  const endpoint = useMemo(() => getSolanaRpcUrl(), []);

  // 3️⃣ Wallets available in the Connect Modal
  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
      new TrustWalletAdapter(),
    ],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          {children}
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

