'use client';

import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useSolanaWallet } from '@/features/wallet/solana/hooks/useSolanaWallet';

/**
 * Solana Wallet Connect Button Component
 * Uses the WalletMultiButton with custom styling to match your theme
 */
export default function SolanaWalletButton() {
  const { isConnected, walletAddress, wallet } = useSolanaWallet();

  return (
    <div className="flex flex-col items-center gap-4">
      {/* WalletMultiButton with custom styling */}
      <div className="wallet-adapter-button-wrapper">
        <WalletMultiButton className="wallet-adapter-button" />
      </div>

      {/* Display connected wallet info */}
      {isConnected && walletAddress && (
        <div className="space-y-2 text-center">
          <p className="text-sm text-purple-200">
            Connected: {wallet?.adapter?.name || 'Wallet'}
          </p>
          <p className="text-xs text-purple-300 font-mono break-all">
            {walletAddress}
          </p>
        </div>
      )}
    </div>
  );
}

