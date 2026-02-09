/**
 * Example Component: Using Phantom Wallet Hook
 * Demonstrates how to use the usePhantomWallet hook for connecting and sending transactions
 */

'use client';

import { useState } from 'react';
import { usePhantomWallet } from '@/hooks/usePhantomWallet';
import { Wallet, Send, LogOut, Loader2 } from 'lucide-react';

export function PhantomWalletExample() {
  const {
    publicKey,
    isConnected,
    isConnecting,
    isMobile,
    connect,
    disconnect,
    signAndSendTransaction,
    createTransferTransaction,
  } = usePhantomWallet();

  const [recipientAddress, setRecipientAddress] = useState('');
  const [amount, setAmount] = useState('0.001');
  const [isSending, setIsSending] = useState(false);
  const [txSignature, setTxSignature] = useState(null);
  const [error, setError] = useState(null);

  const handleConnect = async () => {
    try {
      setError(null);
      await connect();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDisconnect = async () => {
    try {
      setError(null);
      await disconnect();
      setTxSignature(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSendTransaction = async () => {
    if (!recipientAddress || !amount) {
      setError('Please enter recipient address and amount');
      return;
    }

    try {
      setError(null);
      setIsSending(true);

      // Create transaction
      const transaction = await createTransferTransaction(
        recipientAddress,
        parseFloat(amount)
      );

      // Sign and send
      const signature = await signAndSendTransaction(transaction);
      
      setTxSignature(signature);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="max-w-md mx-auto p-6 bg-gradient-to-br from-[#1a0b2e] to-[#2d1b3d] rounded-2xl border border-purple-500/30 shadow-xl">
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
        <Wallet className="w-6 h-6" />
        Phantom Wallet
      </h2>

      {/* Connection Status */}
      {!isConnected ? (
        <div className="space-y-4">
          <p className="text-white/70">
            {isMobile ? 'Connect via Phantom mobile app' : 'Connect via Phantom extension'}
          </p>
          <button
            onClick={handleConnect}
            disabled={isConnecting}
            className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold py-3 px-6 rounded-xl hover:from-pink-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isConnecting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Connecting...</span>
              </>
            ) : (
              <>
                <Wallet className="w-5 h-5" />
                <span>Connect Wallet</span>
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Connected Info */}
          <div className="bg-white/5 rounded-lg p-4">
            <p className="text-white/70 text-sm mb-1">Connected Wallet:</p>
            <p className="text-white font-mono text-sm break-all">{publicKey}</p>
            <p className="text-white/50 text-xs mt-2">
              {isMobile ? 'Mobile (Deep Link)' : 'Desktop (Extension)'}
            </p>
          </div>

          {/* Transaction Form */}
          <div className="space-y-3">
            <div>
              <label className="text-white/70 text-sm mb-1 block">
                Recipient Address
              </label>
              <input
                type="text"
                value={recipientAddress}
                onChange={(e) => setRecipientAddress(e.target.value)}
                placeholder="Enter Solana address"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-white/50 focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="text-white/70 text-sm mb-1 block">
                Amount (SOL)
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                step="0.001"
                min="0"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white placeholder-white/50 focus:outline-none focus:border-purple-500"
              />
            </div>
            <button
              onClick={handleSendTransaction}
              disabled={isSending || !recipientAddress || !amount}
              className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold py-3 px-6 rounded-xl hover:from-pink-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  <span>Send Transaction</span>
                </>
              )}
            </button>
          </div>

          {/* Transaction Signature */}
          {txSignature && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
              <p className="text-green-400 text-sm mb-1">Transaction Sent!</p>
              <p className="text-white/70 font-mono text-xs break-all">
                {txSignature}
              </p>
            </div>
          )}

          {/* Disconnect Button */}
          <button
            onClick={handleDisconnect}
            className="w-full bg-white/5 border border-white/10 text-white font-semibold py-3 px-6 rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2"
          >
            <LogOut className="w-5 h-5" />
            <span>Disconnect</span>
          </button>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      )}
    </div>
  );
}

