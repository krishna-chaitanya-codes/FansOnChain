'use client';

import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import { saveWalletState, loadWalletState, clearWalletState } from '@/lib/utils/walletStorage';
import {
  useWallets
} from '@wallet-standard/react';
import { getWalletFeature } from '@wallet-standard/ui-features';
import { useWallet as useWalletAdapter } from '@solana/wallet-adapter-react';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';
import { StandardConnect } from '@wallet-standard/core';
import { getSolanaRpcUrl, SOLANA_NETWORK } from '@/lib/config/solana';
import { getSessionData } from '@/lib/utils/phantomEncryption';

// Create RPC connection using Helius RPC (configured in lib/config/solana.js)
// ⚠️ IMPORTANT: Uses Helius RPC for mainnet instead of public Solana RPC
// This ensures better reliability and performance
const RPC_ENDPOINT = getSolanaRpcUrl(); // Returns Helius RPC for mainnet
// Helius WebSocket endpoint (convert HTTP to WebSocket)
const WS_ENDPOINT = RPC_ENDPOINT.replace('https://', 'wss://').replace('http://', 'ws://');
const chain = `solana:${SOLANA_NETWORK === 'mainnet' ? 'mainnet-beta' : SOLANA_NETWORK}`;

const rpc = createSolanaRpc(RPC_ENDPOINT);
const ws = createSolanaRpcSubscriptions(WS_ENDPOINT);

const SolanaContext = createContext(undefined);

export function useSolana() {
  const context = useContext(SolanaContext);
  if (!context) {
    throw new Error('useSolana must be used within a SolanaProvider');
  }
  return context;
}

export function SolanaProvider({ children }) {
  const allWallets = useWallets();
  const {
    wallet: adapterSelectedWallet,
    wallets: adapterWallets,
    select: adapterSelect,
    connect: adapterConnect,
    disconnect: adapterDisconnect,
    connected: adapterConnected,
    signTransaction: adapterSignTransaction,
  } = useWalletAdapter();

  // Filter for Solana wallets (wallet-standard) that can connect + sign (signTransaction OR signAndSendTransaction)
  const wallets = useMemo(() => {
    const filtered = allWallets.filter(
      (wallet) =>
        wallet.chains?.some((c) => c.startsWith('solana:')) &&
        wallet.features.includes(StandardConnect) &&
        (wallet.features.includes('solana:signTransaction') ||
          wallet.features.includes('solana:signAndSendTransaction'))
    );
    
    // Silent wallet detection - no logging
    
    return filtered;
  }, [allWallets]);

  // State management
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [isManualEntry, setIsManualEntry] = useState(false);

  // Load wallet state from localStorage and sessionStorage on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // First, check for Phantom mobile connection in sessionStorage
    const phantomSession = getSessionData();
    
    // IMPORTANT: Only treat Phantom sessions as "Phantom Mobile" when walletType is explicitly mobile.
    // Phantom desktop extension also stores phantom_session for its own flows; we must NOT override extension wallets.
    const isMobilePhantomSession = phantomSession?.walletType === 'mobile';

    if (isMobilePhantomSession && phantomSession?.publicKey && phantomSession?.connected) {
      // Set Phantom mobile wallet as connected
      const phantomAccount = {
        address: phantomSession.publicKey,
        publicKey: phantomSession.publicKey,
      };
      
      const phantomWallet = {
        name: 'Phantom Mobile',
        icon: null,
      };
      
      setSelectedAccount(phantomAccount);
      setSelectedWallet(phantomWallet);
      setIsManualEntry(false);
      
      // Save to localStorage for persistence
      saveWalletState({
        walletName: 'Phantom Mobile',
        accountAddress: phantomSession.publicKey,
        isManualEntry: false,
      });
      return; // Don't check localStorage if Phantom mobile is connected
    }

    // Fallback to localStorage for manual entry or other wallets
    const savedState = loadWalletState();
    if (savedState && savedState.isManualEntry && savedState.accountAddress) {
      setManualPublicKey(savedState.accountAddress);
    }
  }, []);

  // Restore previously selected *extension* wallet (e.g. Backpack) from localStorage once wallets are detected.
  // IMPORTANT: This does NOT affect Phantom Mobile session/deeplink flow (handled above via sessionStorage).
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // If Phantom Mobile session is active, never override it.
    const phantomSession = getSessionData();
    if (phantomSession?.walletType === 'mobile' && phantomSession?.publicKey && phantomSession?.connected) return;

    // Respect manual disconnect (prevents auto-reconnect loops).
    const walletDisconnected = sessionStorage.getItem('wallet_disconnected') === 'true';
    if (walletDisconnected) return;

    // If user is already connected (or has a manual entry), don't overwrite.
    if (selectedAccount || isManualEntry) return;

    const savedState = loadWalletState();
    if (!savedState || savedState.isManualEntry) return;

    const { walletName, accountAddress } = savedState;
    if (!walletName || !accountAddress) return;

    // Find the saved wallet among currently detected wallets
    const wallet = wallets.find((w) => w?.name === walletName);
    if (!wallet) return;

    // Find the matching authorized account on that wallet
    const account =
      wallet.accounts?.find((acc) => acc?.address === accountAddress) || null;

    // Only restore if the wallet has that account authorized (prevents showing stale Phantom address)
    if (!account) return;

    setSelectedWallet(wallet);
    setSelectedAccount(account);
    setIsManualEntry(false);
  }, [wallets, selectedAccount, isManualEntry]);

  // Keep selected wallet/account references in sync with the *current* detected wallet-standard instances.
  // Some wallets (e.g. Trust/Solflare) validate the account by identity and can throw "Invalid account"
  // if we pass a stale account object from a previous render/detection cycle.
  useEffect(() => {
    if (!selectedWallet || !selectedAccount) return;
    if (isManualEntry) return;
    if (selectedWallet?.name === 'Phantom Mobile') return;

    const currentWallet = wallets.find((w) => w?.name === selectedWallet?.name);
    if (!currentWallet) return;

    const currentAccount = currentWallet.accounts?.find(
      (acc) => acc?.address === selectedAccount?.address
    );
    if (!currentAccount) return;

    // Update references only if they changed (prevents loops)
    if (currentWallet !== selectedWallet) {
      setSelectedWallet(currentWallet);
    }
    if (currentAccount !== selectedAccount) {
      setSelectedAccount(currentAccount);
    }
  }, [wallets, selectedWallet, selectedAccount, isManualEntry]);

  // Check if connected (account must exist in the wallet's accounts OR is manual entry OR Phantom mobile)
  const isConnected = useMemo(() => {
    if (!selectedAccount) {
      // Also check sessionStorage for Phantom mobile connection
      if (typeof window !== 'undefined') {
        const phantomSession = getSessionData();
        const hasPhantomConnection =
          phantomSession?.walletType === 'mobile' &&
          phantomSession?.publicKey &&
          phantomSession?.connected;
        if (hasPhantomConnection) {
          return true;
        }
      }
      return false;
    }
    
    // If it's a manual entry, we're connected
    if (isManualEntry) {
      return true;
    }

    // If it's Phantom Mobile (from sessionStorage), we're connected
    if (selectedWallet?.name === 'Phantom Mobile') {
      return true;
    }

    if (!selectedWallet) {
      return false;
    }

    // Find the wallet and check if it still has this account
    const currentWallet = wallets.find((w) => w.name === selectedWallet.name);
    const hasAccount = !!(
      currentWallet &&
      currentWallet.accounts.some(
        (acc) => acc.address === selectedAccount.address
      )
    );

    return hasAccount;
  }, [selectedAccount, selectedWallet, wallets, isManualEntry]);

  const setWalletAndAccount = (wallet, account) => {
    setSelectedWallet(wallet);
    setSelectedAccount(account);
    setIsManualEntry(false);
    
    // Clear disconnect flag when connecting a wallet
    if (typeof window !== 'undefined' && wallet && account) {
      sessionStorage.removeItem('wallet_disconnected');
    }
    
    // Save wallet state to localStorage
    if (wallet && account) {
      saveWalletState({
        walletName: wallet.name,
        accountAddress: account.address,
        isManualEntry: false,
      });
    }

    // Best-effort: sync wallet-adapter selection/connect for desktop extension wallets.
    // This enables wallet-adapter signing (no window.* guessing) for wallets that have adapters (Phantom/Solflare/Trust/etc).
    if (typeof window !== 'undefined' && wallet && account) {
      (async () => {
        try {
          const desiredName = String(wallet.name || '').toLowerCase();
          if (!desiredName) return;

          const match = adapterWallets?.find(
            (w) => String(w?.adapter?.name || '').toLowerCase() === desiredName
          );
          if (!match) return; // No wallet-adapter for this wallet (e.g. Backpack) — wallet-standard signing will be used.

          // Select the adapter wallet
          adapterSelect(match.adapter.name);

          // Connect if needed (some wallets will be already authorized and won't prompt again)
          if (!adapterConnected || String(adapterSelectedWallet?.adapter?.name || '').toLowerCase() !== desiredName) {
            await adapterConnect();
          }
        } catch (e) {
          // Don't block wallet-standard connect UX if wallet-adapter connect fails.
          console.warn('[SolanaProvider] Wallet-adapter sync failed:', e?.message || e);
        }
      })();
    }
  };

  // Function to set manual public key entry
  const setManualPublicKey = (publicKey) => {
    if (!publicKey) {
      setSelectedAccount(null);
      setSelectedWallet(null);
      setIsManualEntry(false);
      clearWalletState();
      return;
    }

    // Create a mock account object for manual entry
    const manualAccount = {
      address: publicKey,
      publicKey: publicKey,
    };

    // Create a mock wallet object for manual entry
    const manualWallet = {
      name: 'Manual Entry',
      icon: null,
    };

    setSelectedAccount(manualAccount);
    setSelectedWallet(manualWallet);
    setIsManualEntry(true);
    
    // Save wallet state to localStorage
    saveWalletState({
      walletName: 'Manual Entry',
      accountAddress: publicKey,
      isManualEntry: true,
    });
  };

  // Function to disconnect wallet
  const disconnectWallet = () => {
    setSelectedWallet(null);
    setSelectedAccount(null);
    setIsManualEntry(false);
    clearWalletState();
    
    // Set disconnect flag to prevent auto-reconnection
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('wallet_disconnected', 'true');
    }

    // Best-effort: disconnect wallet-adapter session too
    try {
      adapterDisconnect();
    } catch (e) {
      // ignore
    }
  };

  // Desktop signer helper:
  // - Prefer wallet-adapter signTransaction when it matches the selected wallet (fixes Trust "invalid account")
  // - Fallback to wallet-standard signTransaction for wallets without adapters (e.g. Backpack)
  const desktopSignAndSendTransaction = async (transaction, connection) => {
    if (!transaction) throw new Error('Missing transaction');
    if (!connection) throw new Error('Missing connection');

    // 1) Wallet-adapter path (no account param; avoids Wallet Standard account validation issues in some wallets)
    const selectedName = String(selectedWallet?.name || '').toLowerCase();
    const adapterName = String(adapterSelectedWallet?.adapter?.name || '').toLowerCase();
    if (selectedName && adapterConnected && typeof adapterSignTransaction === 'function' && adapterName === selectedName) {
      const signedTx = await adapterSignTransaction(transaction);
      const sig = await connection.sendRawTransaction(signedTx.serialize(), {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
      });
      return sig;
    }

    // 2) Wallet-standard fallback (for wallets without a wallet-adapter)
    if (!selectedWallet || !selectedAccount) {
      throw new Error('Wallet not connected');
    }
    if (isManualEntry || selectedWallet?.name === 'Phantom Mobile') {
      throw new Error('Desktop signing is not available for this wallet type');
    }

    // Ensure we use fresh wallet/account identities from the current wallets list
    const freshWallet = wallets.find((w) => w?.name === selectedWallet?.name);
    if (!freshWallet) throw new Error(`Wallet ${selectedWallet?.name} not found`);
    const freshAccount = freshWallet.accounts?.find((acc) => acc?.address === selectedAccount?.address);
    if (!freshAccount) throw new Error(`Account ${selectedAccount?.address} not found in wallet ${freshWallet.name}`);

    const feature = getWalletFeature(freshWallet, 'solana:signTransaction');
    const signFn = feature?.signTransaction;
    if (typeof signFn !== 'function') {
      throw new Error('Connected wallet does not support transaction signing');
    }

    const serialized = transaction.serialize({ requireAllSignatures: false, verifySignatures: false });
    const outputs = await signFn({
      account: freshAccount,
      chain,
      transaction: serialized,
    });
    const signedBytes = outputs?.[0]?.signedTransaction;
    if (!signedBytes) throw new Error('No signed transaction returned from wallet');

    const sig = await connection.sendRawTransaction(signedBytes, {
      skipPreflight: false,
      preflightCommitment: 'confirmed',
    });
    return sig;
  };

  // Sync with Phantom mobile connection changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkPhantomConnection = () => {
      // Check if wallet was manually disconnected - if so, don't auto-reconnect
      const walletDisconnected = typeof window !== 'undefined' && sessionStorage.getItem('wallet_disconnected') === 'true';
      if (walletDisconnected) {
        // Wallet was manually disconnected, don't auto-reconnect
        return;
      }
      
      const phantomSession = getSessionData();
      
      // Check for state sync without logging (silent check)
      const isMobilePhantomSession = phantomSession?.walletType === 'mobile';
      if (isMobilePhantomSession && phantomSession?.publicKey && phantomSession?.connected && !walletDisconnected) {
        // Only update if not already set or if publicKey changed
        if (!selectedAccount || selectedAccount.address !== phantomSession.publicKey) {
          const phantomAccount = {
            address: phantomSession.publicKey,
            publicKey: phantomSession.publicKey,
          };
          const phantomWallet = {
            name: 'Phantom Mobile',
            icon: null,
          };
          
          setSelectedAccount(phantomAccount);
          setSelectedWallet(phantomWallet);
          setIsManualEntry(false);
        }
      } else if ((!phantomSession?.connected || phantomSession?.walletType !== 'mobile') && selectedWallet?.name === 'Phantom Mobile') {
        // Phantom disconnected - silently clear state
        disconnectWallet();
      }
    };

    // Check immediately
    checkPhantomConnection();

    // Listen to storage events (for cross-tab sync)
    const handleStorageChange = (e) => {
      if (e.key === 'phantom_session' || e.key === null) {
        checkPhantomConnection();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    
    // Also check periodically (for same-tab updates)
    // Reduced frequency from 1 second to 5 seconds to reduce console noise
    // Only checks when state might have changed, not continuously
    const interval = setInterval(checkPhantomConnection, 5000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [selectedAccount, selectedWallet]);

  // Get publicKey and walletAddress (for compatibility with payment components)
  const publicKey = useMemo(() => {
    if (selectedAccount?.publicKey) return selectedAccount.publicKey;
    if (typeof window !== 'undefined') {
      const phantomSession = getSessionData();
      if (phantomSession?.walletType === 'mobile') {
      return phantomSession?.publicKey || null;
      }
      return null;
    }
    return null;
  }, [selectedAccount]);

  const walletAddress = useMemo(() => {
    if (selectedAccount?.address) return selectedAccount.address;
    if (typeof window !== 'undefined') {
      const phantomSession = getSessionData();
      if (phantomSession?.walletType === 'mobile') {
      return phantomSession?.publicKey || null;
      }
      return null;
    }
    return null;
  }, [selectedAccount]);

  // Create context value
  const contextValue = useMemo(
    () => ({
      // Static RPC values
      rpc,
      ws,
      chain,
      // Dynamic wallet values
      wallets,
      selectedWallet,
      selectedAccount,
      isConnected,
      isManualEntry,
      setWalletAndAccount,
      setManualPublicKey,
      disconnectWallet,
      desktopSignAndSendTransaction,
      // Computed values for compatibility
      publicKey,
      walletAddress,
    }),
    [
      wallets,
      selectedWallet,
      selectedAccount,
      isConnected,
      isManualEntry,
      publicKey,
      walletAddress,
      desktopSignAndSendTransaction,
    ]
  );

  return (
    <SolanaContext.Provider value={contextValue}>
      {children}
    </SolanaContext.Provider>
  );
}

