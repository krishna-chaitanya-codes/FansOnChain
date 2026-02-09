"use client";

/**
 * PPVPaymentModal - Payment Modal Component for Pay Per View Content
 * 
 * This component provides a complete payment flow for PPV content with:
 * - Token selection (SOL, USDT, USDC, etc.)
 * - Payment method selection (QR Code / Wallet)
 * - QR Code generation and display
 * - Wallet payment processing
 * - Payment status tracking
 * - Transaction polling
 * 
 * Uses contentId instead of subscriptionTierId for payment info API calls
 */

import React, { useState, useEffect, useRef, useCallback, Component } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Loader2,
  AlertCircle,
  Shield,
  CreditCard,
  Wallet,
  Copy,
  ExternalLink,
  QrCode,
  Clock,
  CheckCircle2,
  X,
  LogOut,
  ArrowRight,
  Lock,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'react-hot-toast';
import QRCode from 'react-qr-code';
import Image from 'next/image';
import { api } from '@/lib/api/services';
import { SOLANA_NETWORK, getSolanaRpcUrl, getSplTokenMint } from '@/lib/config/solana';
import { pollTransactionStatusByReference } from '@/lib/services/TransactionReferenceService';
import { useSolana } from '@/features/wallet/solana/providers/SolanaProvider';
import { useConnect, useWallets } from '@wallet-standard/react';
import { getWalletFeature } from '@wallet-standard/ui-features';
import { usePhantomWallet } from '@/hooks/usePhantomWallet';
import { isMobileOrTablet } from '@/lib/utils/deviceDetection';
import { PublicKey, Connection, LAMPORTS_PER_SOL, Transaction, SystemProgram } from '@solana/web3.js';
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, createAssociatedTokenAccountInstruction, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import bs58 from 'bs58';

// Error Boundary for Wallet Button
class WalletButtonErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log error but don't crash the app
    console.warn('Wallet button error (wallet may be unregistered):', error);
  }

  render() {
    if (this.state.hasError) {
      // Don't render anything if wallet is invalid
      return null;
    }

    return this.props.children;
  }
}

// Solana Wallet Button Component
// Note: If wallet handle is invalid, useConnect will throw an error
// This is expected behavior when wallets are unregistered
function SolanaWalletButton({ wallet, setWalletAndAccount, onConnect }) {
  // Check if wallet is valid
  if (!wallet || !wallet.name) {
    return null;
  }

  // useConnect(wallet) returns [isConnecting, connect] when called with a wallet
  // If wallet handle is invalid/unregistered, this hook will throw an error
  const [isConnecting, connect] = useConnect(wallet);
  
  const handleConnect = async () => {
    if (isConnecting) return;
    try {
      const accounts = await connect();
      if (accounts && accounts.length > 0) {
        setWalletAndAccount(wallet, accounts[0]);
        if (onConnect) onConnect();
      }
    } catch (err) {
      console.error(`Failed to connect ${wallet.name}:`, err);
      toast.error(`Failed to connect ${wallet.name}`);
    }
  };

  return (
    <motion.button
      onClick={handleConnect}
      disabled={isConnecting}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-purple-400/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
    >
      <div className="flex items-center gap-3">
        {wallet.icon && (
          <div className="w-10 h-10 rounded-full overflow-hidden bg-white/10 p-1 border border-white/10 group-hover:border-purple-400/40 transition-colors">
            <img src={wallet.icon} alt={wallet.name} className="w-full h-full rounded-full" />
          </div>
        )}
        <span className="text-sm font-semibold text-white">{wallet.name}</span>
      </div>
      {isConnecting && (
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 border-2 border-purple-400/30 border-t-purple-400 rounded-full animate-spin" />
          <span className="text-xs text-purple-300">Connecting...</span>
        </div>
      )}
    </motion.button>
  );
}

export function PPVPaymentModal({
  open,
  onOpenChange,
  creator,
  content,
  contentId,
  priceInUsd,
  onPurchaseSuccess,
  onClose,
  onWalletConnect,
  onPaymentConfirm,
  onPaymentError,
  onPaymentCancel,
  showPaymentConfirmation = false,
  isProcessingPayment: externalIsProcessingPayment = false,
}) {
  const router = useRouter();
  const { 
    selectedAccount,
    selectedWallet: contextSelectedWallet,
    isConnected: isSolanaConnected, 
    setWalletAndAccount: setWalletAndAccountFromContext,
    desktopSignAndSendTransaction,
  } = useSolana();
  
  // ✅ CRITICAL: Use usePhantomWallet for mobile Phantom transactions
  const {
    isConnected: isPhantomMobileConnected,
    publicKey: phantomMobilePublicKey,
    signAndSendTransaction: signAndSendTransactionPhantomMobile,
  } = usePhantomWallet();
  
  // Derive wallet address and publicKey from selectedAccount
  const walletAddress = selectedAccount?.address || null;
  const publicKeyRaw = selectedAccount?.publicKey || null;
  // Convert publicKey to PublicKey instance if it's a string
  const publicKey = React.useMemo(() => {
    if (!publicKeyRaw) return null;
    if (publicKeyRaw instanceof PublicKey) return publicKeyRaw;
    try {
      return new PublicKey(publicKeyRaw);
    } catch {
      return null;
    }
  }, [publicKeyRaw]);
  
  // Get all available wallets directly from useWallets (safer than useConnect)
  // This avoids the error when useConnect() tries to access invalid wallet handles
  const allWallets = useWallets();
  
  // Filter for Solana wallets only that support signAndSendTransaction
  // This matches the filtering done in SolanaProvider
  const validWallets = React.useMemo(() => {
    if (!allWallets || allWallets.length === 0) return [];
    
    return allWallets.filter((wallet) => {
      if (!wallet || !wallet.name) return false;
      // Check if wallet supports Solana and required features
      return (
        wallet.chains?.some((c) => c.startsWith('solana:')) &&
        wallet.features?.includes('standard:connect') &&
        wallet.features?.includes('solana:signAndSendTransaction')
      );
    });
  }, [allWallets]);
  
  // Use external processing state if provided, otherwise use internal
  const isProcessingPayment = externalIsProcessingPayment || false;
  
  // Payment state
  const [selectedToken, setSelectedToken] = useState('USDT');
  const [backendTokens, setBackendTokens] = useState([]);
  const [isLoadingTokens, setIsLoadingTokens] = useState(false);
  const [userSelectedPaymentMethod, setUserSelectedPaymentMethod] = useState('wallet'); // 'wallet' | 'qr' - default to wallet
  const [showWalletOptions, setShowWalletOptions] = useState(false);
  const [tokenAmount, setTokenAmount] = useState(null); // Amount in selected token (USDT/USDC/SOL)
  
  // QR Code state
  const [isLoadingQR, setIsLoadingQR] = useState(false);
  const [qrPaymentData, setQrPaymentData] = useState(null);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [qrExpiryTime, setQrExpiryTime] = useState(null);
  const [qrRemainingTime, setQrRemainingTime] = useState(120);
  const [transactionReference, setTransactionReference] = useState(null);
  const [pollingStatus, setPollingStatus] = useState(null);
  const qrExpiryIntervalRef = useRef(null);
  const referencePollingRef = useRef(null);
  const processedTxHashesForReference = useRef(new Map()); // Track processed tx hashes per reference code
  const pollingCancellationRef = useRef({ cancelled: false }); // Ref to cancel polling
  // Use refs to access current state values in polling callbacks (avoid stale closures)
  const openRef = useRef(open);
  const userSelectedPaymentMethodRef = useRef(userSelectedPaymentMethod);
  
  // Payment status
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [paymentStatusMessage, setPaymentStatusMessage] = useState('');
  const [transactionHash, setTransactionHash] = useState(null);
  const [paymentError, setPaymentError] = useState(null);
  
  // Wallet state
  const [selectedWallet, setSelectedWallet] = useState(null);
  
  // Internal payment confirmation state (if not provided externally)
  const [internalShowPaymentConfirmation, setInternalShowPaymentConfirmation] = useState(false);
  const [internalIsProcessingPayment, setInternalIsProcessingPayment] = useState(false);
  
  // Use external state if provided, otherwise use internal
  const actualShowPaymentConfirmation = showPaymentConfirmation !== undefined ? showPaymentConfirmation : internalShowPaymentConfirmation;
  const actualIsProcessingPayment = externalIsProcessingPayment !== undefined ? externalIsProcessingPayment : internalIsProcessingPayment;
  
  // Check if wallet is connected
  const isSolanaWalletConnected = Boolean(
    isSolanaConnected &&
    selectedAccount &&
    walletAddress &&
    walletAddress.length >= 32 &&
    walletAddress.length <= 44
  );
  
  const publicKeyObj = publicKey;
  
  // Solana connection
  const connection = React.useMemo(() => {
    return new Connection(getSolanaRpcUrl(), {
      commitment: 'confirmed',
      confirmTransactionInitialTimeout: 60000,
    });
  }, []);

  // Get creator info from content or props
  // Get creator info from content or props - use new profile image endpoint
  const creatorId = creator?.creatorId || content?.creator?.id || content?.creator?.creatorId || null;
  const creatorInfo = creator || (content?.creator ? {
    creatorId: creatorId,
    name: content.creator.name || content.creator.fullName,
    avatarSrc: creatorId ? api.getProfileImageUrl(creatorId) : null,
  } : null);

  // Fetch active tokens from backend
  useEffect(() => {
    const fetchActiveTokens = async () => {
      setIsLoadingTokens(true);
      try {
        const tokens = await api.getActiveTokens();
        const mappedTokens = tokens.map(token => ({
          symbol: token.symbol,
          name: token.name,
          iconUrl: token.iconUrl,
          icon: token.icon || '💎',
          isNative: token.symbol === 'SOL',
        }));
        setBackendTokens(mappedTokens);
        if (mappedTokens.length > 0 && selectedToken === 'USDT') {
          // If USDT is not available, try to find it or fallback to SOL
          const usdtToken = mappedTokens.find(t => t.symbol === 'USDT');
          if (!usdtToken) {
            const solToken = mappedTokens.find(t => t.symbol === 'SOL');
            if (solToken) {
              setSelectedToken('SOL');
            } else if (mappedTokens.length > 0) {
              setSelectedToken(mappedTokens[0].symbol);
            }
          }
        } else if (mappedTokens.length > 0 && !selectedToken) {
          const defaultToken = mappedTokens.find(t => t.symbol === 'USDT') || mappedTokens.find(t => t.symbol === 'SOL') || mappedTokens[0];
          setSelectedToken(defaultToken.symbol);
        }
      } catch (error) {
        console.error('Failed to fetch tokens:', error);
        setBackendTokens([]);
      } finally {
        setIsLoadingTokens(false);
      }
    };
    
    if (open) {
      fetchActiveTokens();
    }
  }, [open, selectedToken]);

  // Set default payment method when modal opens
  useEffect(() => {
    if (open && contentId) {
      // Set wallet as default payment method
      setUserSelectedPaymentMethod('wallet');
      setQrPaymentData(null);
      setQrCodeData(null);
      setPaymentStatus(null);
      setPaymentStatusMessage('');
      setTransactionHash(null);
      setPaymentError(null);
      setTokenAmount(null); // Reset token amount
    }
  }, [open, contentId]);

  // Fetch payment info when token changes to get amount in selected token
  useEffect(() => {
    const fetchTokenAmount = async () => {
      if (!open || !contentId || !creatorInfo?.creatorId || !selectedToken) return;
      
      try {
        const paymentInfo = await api.getPaymentInfo({
          creatorId: String(creatorInfo.creatorId),
          contentId: String(contentId),
          coin: selectedToken,
        });
        
        // Calculate total amount from payment info
        const creatorAmount = paymentInfo.creator?.amountSol || paymentInfo.creator?.amount || 0;
        const adminAmount = paymentInfo.admin?.amountSol || paymentInfo.admin?.amount || 0;
        const agentAmount = paymentInfo.agent?.amountSol || paymentInfo.agent?.amount || 0;
        const totalAmount = creatorAmount + adminAmount + agentAmount;
        
        setTokenAmount(totalAmount);
      } catch (error) {
        console.error('Failed to fetch token amount:', error);
        // Fallback to USD price if API fails
        setTokenAmount(priceInUsd ? parseFloat(priceInUsd) : null);
      }
    };
    
    fetchTokenAmount();
  }, [open, contentId, creatorInfo?.creatorId, selectedToken]);

  // Wallet connection handlers
  const setWalletAndAccount = (wallet, account) => {
    setSelectedWallet(wallet);
    // Use SolanaProvider's setWalletAndAccount method from context
    if (setWalletAndAccountFromContext) {
      setWalletAndAccountFromContext(wallet, account);
    }
  };

  // Handle wallet connection button click
  const handleWalletConnection = () => {
    if (onWalletConnect) {
      onWalletConnect();
    } else {
      setShowWalletOptions(true);
    }
  };

  // Handle Solana payment for PPV - Same flow as SubscriptionPaymentModal
  // Accepts optional callback to reset processing state immediately when Phantom responds
  const handleSolanaPayment = async (paymentInfo, onPhantomResponse) => {
    // Ensure publicKey is a valid PublicKey instance
    if (!publicKey || !(publicKey instanceof PublicKey)) {
      throw new Error('Invalid public key');
    }
    
    const currentWallet = contextSelectedWallet || selectedWallet;
    const currentAccount = selectedAccount;
    
    if (!currentWallet || !currentAccount) {
      throw new Error('Wallet not connected');
    }
    
    // Determine coin type FIRST (SOL, USDT, USDC) - needed for amount extraction
    let coin = selectedToken || 
               paymentInfo.coin || 
               paymentInfo.currency || 
               paymentInfo.token || 
               'SOL';
    
    coin = String(coin).toUpperCase();
    if (coin === 'WSOL') {
      coin = 'SOL';
    }
    
    // Ensure coin is valid
    if (!['SOL', 'USDT', 'USDC'].includes(coin)) {
      coin = 'SOL';
    }
    
    const isSPLToken = coin === 'USDT' || coin === 'USDC';
    
    // Extract Solana-specific addresses and amounts from API response
    const solanaPaymentInfo = {
      creator: {
        walletAddress: paymentInfo.creator?.walletAddressSol || 
                      paymentInfo.creator?.solanaAddress || 
                      paymentInfo.creator?.walletAddress,
        amountSol: paymentInfo.creator?.amountSol || paymentInfo.creator?.amount || 0,
      },
      admin: {
        walletAddress: paymentInfo.admin?.walletAddressSol || 
                      paymentInfo.admin?.solanaAddress || 
                      paymentInfo.admin?.walletAddress,
        amountSol: paymentInfo.admin?.amountSol || paymentInfo.admin?.amount || 0,
      },
      agent: paymentInfo.agent ? {
        walletAddress: paymentInfo.agent?.walletAddressSol || 
                      paymentInfo.agent?.solanaAddress || 
                      paymentInfo.agent?.walletAddress,
        amountSol: paymentInfo.agent?.amountSol || paymentInfo.agent?.amount || 0,
      } : null,
    };

    const mintAddress = isSPLToken ? getSplTokenMint(coin) : null;
    const mintPubkey = mintAddress ? new PublicKey(mintAddress) : null;
    
    // Helper function to validate and create PublicKey from wallet address
    const createValidPublicKey = (address, addressType) => {
      if (!address) {
        const error = `${addressType} wallet address is missing from API response`;
        console.error(error);
        throw new Error(error);
      }
      
      // **CRITICAL: Trim whitespace from address** (most common issue!)
      const trimmedAddress = String(address).trim();
      
      if (!trimmedAddress) {
        const error = `${addressType} wallet address is empty after trimming`;
        console.error(error);
        throw new Error(error);
      }
      
      // Validate address format (basic check - should be base58 string)
      if (trimmedAddress.length < 32 || trimmedAddress.length > 44) {
        const error = `${addressType} wallet address has invalid length: ${trimmedAddress.length} characters (expected 32-44). Address: "${trimmedAddress}"`;
        console.error(error);
        throw new Error(error);
      }
      
      try {
        const pubkey = new PublicKey(trimmedAddress);
        return pubkey;
      } catch (error) {
        console.error(`Failed to parse ${addressType} wallet:`, trimmedAddress);
        console.error(`Error details:`, error.message);
        const errorMsg = error.message?.includes('Invalid public key') || error.message?.includes('Non-base58')
          ? `${addressType} wallet address contains invalid base58 characters: "${trimmedAddress.substring(0, 20)}..." (Full address: "${trimmedAddress}")`
          : `Failed to parse ${addressType} wallet address "${trimmedAddress}": ${error.message}`;
        throw new Error(errorMsg);
      }
    };
    
    // Check SOL balance (needed for transaction fees, even for SPL tokens)
    let balance;
    try {
      balance = await connection.getBalance(publicKey);
    } catch (e) {
      console.error('Failed to get balance:', e);
      throw new Error(`Failed to check wallet balance: ${e.message}`);
    }
    
    // For SPL tokens, we only need SOL for transaction fees (~0.000005 SOL)
    // For SOL payments, we need SOL for both payment and fees
    const estimatedFee = 5000; // ~0.000005 SOL for transaction fee
    const minRequiredSOL = estimatedFee;
    const balanceInSol = balance / LAMPORTS_PER_SOL;
    
    // Balance Check
    if (isSPLToken) {
      // For SPL tokens, only check SOL balance for fees
      if (balance < minRequiredSOL) {
        const errorMsg = `Insufficient SOL for transaction fees. You have ${balanceInSol.toFixed(6)} SOL but need at least ${(minRequiredSOL / LAMPORTS_PER_SOL).toFixed(6)} SOL for fees`;
        console.error('Balance check failed:', errorMsg);
        throw new Error(errorMsg);
      }
    } else {
      // SOL payments
      const creatorAmountLamports = Math.floor((solanaPaymentInfo.creator?.amountSol || 0) * LAMPORTS_PER_SOL);
      const adminAmountLamports = Math.floor((solanaPaymentInfo.admin?.amountSol || 0) * LAMPORTS_PER_SOL);
      const agentAmountLamports = solanaPaymentInfo.agent?.walletAddress 
        ? Math.floor((solanaPaymentInfo.agent?.amountSol || 0) * LAMPORTS_PER_SOL)
        : 0;
      const totalTransferAmount = creatorAmountLamports + adminAmountLamports + agentAmountLamports;
      const totalRequired = totalTransferAmount + estimatedFee;
      
      if (balance < totalRequired) {
        const errorMsg = `Insufficient balance. You have ${balanceInSol.toFixed(6)} SOL but need ${(totalRequired / LAMPORTS_PER_SOL).toFixed(6)} SOL (including transaction fee)`;
        console.error('Balance check failed:', errorMsg);
        throw new Error(errorMsg);
      }
    }
    
    // Create PublicKeys
    const creatorPubkey = createValidPublicKey(solanaPaymentInfo.creator.walletAddress, 'Creator');
    const adminPubkey = createValidPublicKey(solanaPaymentInfo.admin.walletAddress, 'Admin');
    const agentPubkey = solanaPaymentInfo.agent?.walletAddress 
      ? createValidPublicKey(solanaPaymentInfo.agent.walletAddress, 'Agent')
      : null;
    
    // **CRITICAL: Check if recipient accounts exist on current network**
    const checkAccount = async (pubkey, name, address) => {
      try {
        const accountInfo = await connection.getAccountInfo(pubkey);
        
        if (!accountInfo) {
          console.warn(`⚠️ ${name} account does NOT exist on ${SOLANA_NETWORK}:`, address);
          return false;
        }
        
        return true;
      } catch (error) {
        console.error(`✗ Error checking ${name} account:`, error);
        return false;
      }
    };
    
    // Check all recipient accounts (only for SOL, not needed for SPL tokens)
    if (!isSPLToken) {
      const creatorExists = await checkAccount(creatorPubkey, 'Creator', solanaPaymentInfo.creator.walletAddress);
      const adminExists = await checkAccount(adminPubkey, 'Admin', solanaPaymentInfo.admin.walletAddress);
      const agentExists = solanaPaymentInfo.agent?.walletAddress && agentPubkey
        ? await checkAccount(agentPubkey, 'Agent', solanaPaymentInfo.agent.walletAddress)
        : true;
      
      // If any required account doesn't exist, throw error
      if (!creatorExists || !adminExists || (!agentExists && solanaPaymentInfo.agent?.walletAddress)) {
        const missingAccounts = [];
        if (!creatorExists) missingAccounts.push(`Creator: ${solanaPaymentInfo.creator.walletAddress}`);
        if (!adminExists) missingAccounts.push(`Admin: ${solanaPaymentInfo.admin.walletAddress}`);
        if (!agentExists && solanaPaymentInfo.agent?.walletAddress) missingAccounts.push(`Agent: ${solanaPaymentInfo.agent.walletAddress}`);
        
        const errorMsg = 
          `One or more recipient accounts do not exist on ${SOLANA_NETWORK}:\n\n` +
          `${missingAccounts.join('\n')}\n\n` +
          `Please contact support to initialize these accounts.`;
        
        console.error('Account check failed:', errorMsg);
        throw new Error(errorMsg);
      }
    }
    
    // Helper function to get or create associated token account
    const getOrCreateATA = async (ownerPubkey, mintPubkey, payerPubkey) => {
      const ata = await getAssociatedTokenAddress(mintPubkey, ownerPubkey, false);
      
      try {
        // Check if ATA exists
        await getAccount(connection, ata);
        return { ata, needsCreation: false };
      } catch (error) {
        // ATA doesn't exist, need to create it
        const createATAInstruction = createAssociatedTokenAccountInstruction(
          payerPubkey, // payer
          ata, // ata
          ownerPubkey, // owner
          mintPubkey // mint
        );
        return { ata, needsCreation: true, createInstruction: createATAInstruction };
      }
    };
    
    // Now create the transaction
    const transaction = new Transaction();
    
    // For USDT/USDC, we MUST have a valid mint address
    if (isSPLToken && !mintPubkey) {
      throw new Error(`Invalid mint address for ${coin}. Cannot create ${coin} transfer transaction.`);
    }
    
    if (isSPLToken && mintPubkey) {
      // SPL Token Transfer Logic
      // Get sender's token account
      const senderATA = await getAssociatedTokenAddress(mintPubkey, publicKey, false);
      
      // Check sender's token balance (generalized for all Solana wallets)
      try {
        let senderBalance = 0;
        let decimals = 6; // USDC/USDT typically have 6 decimals
        
        try {
          const senderTokenAccount = await getAccount(connection, senderATA);
          senderBalance = Number(senderTokenAccount.amount);
          decimals = 6;
        } catch (accountError) {
          // Token account doesn't exist = balance is 0 (works for all wallets)
          // This is normal for users who haven't received tokens yet
          if (accountError.message?.includes('InvalidAccount') || accountError.message?.includes('could not find account')) {
            senderBalance = 0;
          } else {
            // Re-throw unexpected errors
            throw accountError;
          }
        }
        
        // Convert amounts to token units (with decimals)
        const creatorAmountTokens = Math.floor(solanaPaymentInfo.creator.amountSol * Math.pow(10, decimals));
        const adminAmountTokens = Math.floor(solanaPaymentInfo.admin.amountSol * Math.pow(10, decimals));
        const agentAmountTokens = solanaPaymentInfo.agent?.walletAddress 
          ? Math.floor(solanaPaymentInfo.agent.amountSol * Math.pow(10, decimals))
          : 0;
        
        const totalRequiredTokens = creatorAmountTokens + adminAmountTokens + agentAmountTokens;
        
        if (senderBalance < totalRequiredTokens) {
          throw new Error(`Insufficient ${coin} balance. You have ${(senderBalance / Math.pow(10, decimals)).toFixed(6)} ${coin} but need ${(totalRequiredTokens / Math.pow(10, decimals)).toFixed(6)} ${coin}`);
        }
      } catch (error) {
        if (error.message?.includes('Insufficient')) {
          throw error;
        }
        throw new Error(`Failed to check ${coin} balance: ${error.message}`);
      }
      
      // Get or create ATAs for recipients
      const creatorATAInfo = await getOrCreateATA(creatorPubkey, mintPubkey, publicKey);
      const adminATAInfo = await getOrCreateATA(adminPubkey, mintPubkey, publicKey);
      const agentATAInfo = solanaPaymentInfo.agent?.walletAddress && agentPubkey
        ? await getOrCreateATA(agentPubkey, mintPubkey, publicKey)
        : null;
      
      // Add ATA creation instructions if needed
      if (creatorATAInfo.needsCreation) {
        transaction.add(creatorATAInfo.createInstruction);
      }
      if (adminATAInfo.needsCreation) {
        transaction.add(adminATAInfo.createInstruction);
      }
      if (agentATAInfo?.needsCreation) {
        transaction.add(agentATAInfo.createInstruction);
      }
      
      // Get decimals (USDC/USDT typically have 6 decimals)
      const decimals = 6;
      const creatorAmountTokens = BigInt(Math.floor(solanaPaymentInfo.creator.amountSol * Math.pow(10, decimals)));
      const adminAmountTokens = BigInt(Math.floor(solanaPaymentInfo.admin.amountSol * Math.pow(10, decimals)));
      const agentAmountTokens = solanaPaymentInfo.agent?.walletAddress 
        ? BigInt(Math.floor(solanaPaymentInfo.agent.amountSol * Math.pow(10, decimals)))
        : BigInt(0);
      
      // Create transfer instructions
      const creatorTransferInstruction = createTransferInstruction(
        senderATA,
        creatorATAInfo.ata,
        publicKey,
        creatorAmountTokens,
        [],
        TOKEN_PROGRAM_ID
      );
      transaction.add(creatorTransferInstruction);
      
      const adminTransferInstruction = createTransferInstruction(
        senderATA,
        adminATAInfo.ata,
        publicKey,
        adminAmountTokens,
        [],
        TOKEN_PROGRAM_ID
      );
      transaction.add(adminTransferInstruction);
      
      if (solanaPaymentInfo.agent?.walletAddress && agentPubkey && agentATAInfo) {
        const agentTransferInstruction = createTransferInstruction(
          senderATA,
          agentATAInfo.ata,
          publicKey,
          agentAmountTokens,
          [],
          TOKEN_PROGRAM_ID
        );
        transaction.add(agentTransferInstruction);
      }
    } else {
      // SOL transfers
      for (const [recipientType, recipientPubkey, amount] of [
        ['creator', creatorPubkey, solanaPaymentInfo.creator.amountSol],
        ['admin', adminPubkey, solanaPaymentInfo.admin.amountSol],
        ...(agentPubkey ? [['agent', agentPubkey, solanaPaymentInfo.agent.amountSol]] : []),
      ]) {
        if (amount > 0) {
          const lamports = Math.floor(amount * LAMPORTS_PER_SOL);
          transaction.add(
            SystemProgram.transfer({
              fromPubkey: publicKey,
              toPubkey: recipientPubkey,
              lamports: lamports,
            })
          );
        }
      }
    }

    // Get recent blockhash from Helius RPC and set fee payer
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = publicKey;

    // Sign and send transaction
    const walletName = currentWallet?.name || 'wallet';
    
    // ✅ CRITICAL: Detect if this is a mobile Phantom wallet
    const isMobile = typeof window !== 'undefined' && isMobileOrTablet();
    const isPhantomWallet = currentWallet?.name?.toLowerCase().includes('phantom') || 
                            walletName?.toLowerCase().includes('phantom');
    
    // ✅ Strategy 0: For mobile Phantom wallets, use usePhantomWallet hook (handles signTransaction correctly)
    // This prevents the "Phantom Mobile does not support signAndSendTransaction" error
    if (isMobile && (isPhantomWallet || isPhantomMobileConnected) && signAndSendTransactionPhantomMobile) {
      toast.loading(`Please approve the transaction in Phantom...`, { id: 'transaction' });
      
      // ✅ Store payment params in BOTH sessionStorage AND localStorage before redirecting
      // sessionStorage can be cleared on mobile redirects, so localStorage is backup
      // These will be retrieved in the callback page to verify payment
      if (typeof window !== 'undefined' && creatorInfo?.creatorId && contentId) {
        const paymentParams = {
          creatorId: String(creatorInfo.creatorId),
          contentId: String(contentId),
          coin: selectedToken || 'SOL',
          timestamp: Date.now(), // Add timestamp for debugging
        };
        const paymentParamsJson = JSON.stringify(paymentParams);
        
        // Store in both sessionStorage and localStorage
        try {
          sessionStorage.setItem('phantom_ppv_payment_params', paymentParamsJson);
        } catch (e) {
          console.warn('⚠️ [PPVPaymentModal] Failed to store in sessionStorage:', e);
        }
        
        try {
          localStorage.setItem('phantom_ppv_payment_params', paymentParamsJson);
        } catch (e) {
          console.warn('⚠️ [PPVPaymentModal] Failed to store in localStorage:', e);
        }
      } else {
        console.error('❌ [PPVPaymentModal] Cannot store payment params - missing creatorId or contentId', {
          hasCreatorInfo: !!creatorInfo,
          creatorId: creatorInfo?.creatorId,
          contentId: contentId,
        });
      }
      
      // This will redirect to Phantom - user approves, callback sends tx via RPC, stores signature in sessionStorage
      // After redirect back, the signature will be in sessionStorage as 'phantom_last_signature'
      // Note: This is an async redirect flow - the function redirects immediately
      await signAndSendTransactionPhantomMobile(transaction);
      
      // This line won't execute because redirect happens, but included for type safety
      return { signature: null, message: 'Transaction initiated - redirecting to Phantom' };
    }
    
    toast.loading(`Please approve the transaction in your ${walletName}...`, { id: 'transaction' });
    
    // Verify transaction is properly formatted
    if (!transaction.recentBlockhash) {
      throw new Error('Transaction missing recentBlockhash');
    }
    if (!transaction.feePayer) {
      throw new Error('Transaction missing feePayer');
    }

    let signature;
    
    // ===============================
    // DESKTOP / NON-MOBILE WALLETS
    // (Trust Wallet, Solflare, Backpack, Phantom Desktop)
    // ===============================
    if (!signature) {
      try {
        signature = await desktopSignAndSendTransaction(transaction, connection);
        
        // Wallet responded successfully - reset actualIsProcessingPayment immediately
        if (onPhantomResponse) {
          onPhantomResponse();
        }
      } catch (error) {
        console.error("❌ Desktop wallet signing failed:", error);
        // Wallet responded with error - reset actualIsProcessingPayment immediately
        if (onPhantomResponse) {
          onPhantomResponse();
        }
        throw error;
      }
    }
    
    // If still no signature, throw error
    if (!signature) {
      throw new Error('Failed to sign or send transaction with the connected wallet.');
    }

    // Wait for confirmation
    await connection.confirmTransaction(signature, 'confirmed');
    
    toast.success('Transaction confirmed! Processing payment...', { id: 'transaction' });
    
    return {
      signature,
      message: 'Payment completed successfully!',
    };
  };

  // Handle wallet payment confirmation - Two-step flow
  const handleWalletPayment = async () => {
    // Step 1: Show payment confirmation (first click on "Continue to Payment")
    if (!actualShowPaymentConfirmation) {
      if (showPaymentConfirmation === undefined) {
        // Use internal state
        setInternalShowPaymentConfirmation(true);
      } else {
        // External state is managed - notify parent to show confirmation
        if (onPaymentConfirm) {
          onPaymentConfirm();
        }
      }
      return;
    }
    
    // Step 2: Process payment (second click on "Pay")
    if (!creatorInfo?.creatorId || !contentId) {
      toast.error('Creator ID and Content ID are required');
      return;
    }

    if (!isSolanaWalletConnected || !publicKey) {
      toast.error('Please connect your Solana wallet first');
      return;
    }

    // Set processing state IMMEDIATELY to disable button and show loading
    // This prevents multiple clicks and shows loading state right away
    // Set it synchronously before any async operations
    // Always set internal state as backup, even if using external state
    setInternalIsProcessingPayment(true);
    
    // If using external state, also notify parent to set processing state
    if (showPaymentConfirmation !== undefined && onPaymentConfirm) {
      // Parent should set isProcessingPayment immediately
      onPaymentConfirm();
    }
    
    setPaymentError(null);
    setPaymentStatus(null);
    setPaymentStatusMessage('');

    try {
      // Step 1: Get payment information from API
      const paymentInfo = await api.getPaymentInfo({
        creatorId: String(creatorInfo.creatorId),
        contentId: String(contentId), // Use contentId for PPV
        coin: selectedToken || 'SOL',
      });

      // Step 2: Process payment using wallet
      // The button should be disabled ONLY during the time from "transaction sent to phantom" 
      // to "response received from phantom" (whether success or error)
      let result;
      
      // Callback to reset processing state immediately when Phantom responds
      const resetProcessingState = () => {
        // Reset actualIsProcessingPayment immediately when Phantom responds
        setInternalIsProcessingPayment(false);
      };
      
      try {
        result = await handleSolanaPayment(paymentInfo, resetProcessingState);
        
        // Additional safety: Reset state if callback didn't fire (shouldn't happen, but safety net)
        setInternalIsProcessingPayment(false);
      } catch (walletError) {
        // Reset actualIsProcessingPayment immediately when any error occurs
        // This includes balance check errors, Phantom errors, etc.
        setInternalIsProcessingPayment(false);
        
        // If using external state, notify parent to reset processing state
        if (showPaymentConfirmation !== undefined && onPaymentError) {
          onPaymentError();
        }
        
        // Re-throw to be caught by outer catch block for error handling and display
        throw walletError;
      }
      
      if (result && result.signature) {
        // Step 3: Verify and process payment on backend
        const verifyResult = await api.verifyAndProcessSolanaPayment({
          signature: result.signature,
          creatorId: String(creatorInfo.creatorId),
          contentId: String(contentId), // Use contentId for PPV
          coin: selectedToken || 'SOL',
        });

        if (verifyResult.success) {
          // Set transaction hash FIRST before setting success status
          setTransactionHash(result.signature);
          
          // Save transaction hash to history
          
          setPaymentStatus('success');
          setPaymentStatusMessage(verifyResult.data?.message || 'Payment completed successfully!');
          
          toast.success('Payment completed successfully!', {
            duration: 5000,
          });

          if (onPurchaseSuccess) {
            onPurchaseSuccess({
              creatorId: creatorInfo.creatorId,
              contentId: contentId,
              transactionId: verifyResult.data?.transactionId,
              transactionHash: result.signature,
            });
          }

          // Close modal after a short delay
          setTimeout(() => {
            if (showPaymentConfirmation === undefined) {
              setInternalShowPaymentConfirmation(false);
            }
            if (onClose) onClose();
            else if (onOpenChange) onOpenChange(false);
          }, 2500);
        } else {
          throw new Error(verifyResult.message || 'Payment verification failed');
        }
      }
    } catch (error) {
      toast.dismiss('transaction');
      
      // IMPORTANT: Reset processing state immediately when error occurs
      // This enables the button as soon as Phantom responds with an error
      setInternalIsProcessingPayment(false);
      
      // If using external state, notify parent to reset processing state
      if (showPaymentConfirmation !== undefined && onPaymentError) {
        onPaymentError();
      }
      
      // Handle different error types - Same as SubscriptionPaymentModal
      if (error.name === 'WalletConnectionError' || error.message?.includes('User rejected') || error.message?.includes('rejected')) {
        toast.error('Transaction cancelled by user');
        setPaymentError('Transaction was cancelled');
        setPaymentStatus('failed');
      } else if (error.message?.includes('recipient accounts do not exist') || error.message?.includes('account does NOT exist')) {
        const errorMessage = error.message || 'Recipient accounts need to be initialized.';
        setPaymentError(errorMessage);
        setPaymentStatus('failed');
        toast.error('Recipient accounts need initialization. Check console for details.');
        console.error('Account existence check failed:', error);
      } else if (error.message?.includes('insufficient funds') || error.message?.includes('Insufficient balance') || error.message?.includes('Insufficient')) {
        // Extract the error message
        const errorMsg = error.message || 'You do not have enough funds to complete this transaction';
        
        setPaymentError(errorMsg);
        setPaymentStatus('failed');
        toast.error('Insufficient balance');
      } else if (error.message?.includes('Non-base58') || error.message?.includes('invalid characters') || error.message?.includes('Invalid public key') || error.message?.includes('wallet address')) {
        const errorMessage = error.message || 'Invalid wallet address format. Please contact support.';
        setPaymentError(errorMessage);
        setPaymentStatus('failed');
        toast.error('Invalid wallet address format. Please check backend API response.');
        console.error('Wallet address validation error:', error);
      } else {
        // Handle error message - could be string, array, or object
        let errorMessage = 'Payment failed. Please try again.';
        
        if (error.response?.data?.message) {
          const message = error.response.data.message;
          // Handle array of error messages (validation errors)
          if (Array.isArray(message)) {
            errorMessage = message.join(', ');
          } else if (typeof message === 'string') {
            errorMessage = message;
          } else {
            errorMessage = JSON.stringify(message);
          }
        } else if (error.response?.data?.error) {
          errorMessage = String(error.response.data.error);
        } else if (error.message) {
          errorMessage = String(error.message);
        }
        
        setPaymentError(errorMessage);
        setPaymentStatus('failed');
        
        // Log full error for debugging
        console.error('Payment API error:', {
          status: error.response?.status,
          data: error.response?.data,
          message: errorMessage
        });
        
        toast.error(errorMessage);
      }
    } finally {
      // Always reset processing state in finally block (same as TrendingCreatorCard)
      // This ensures the button is enabled regardless of success or failure
      if (showPaymentConfirmation === undefined) {
        setInternalIsProcessingPayment(false);
      }
      // Always reset internal state as backup (works for both internal and external state)
      setInternalIsProcessingPayment(false);
    }
  };

  // Generate QR Code Payment
  const handleGenerateQRPayment = useCallback(async () => {
    if (!creatorInfo?.creatorId || !contentId) {
      toast.error('Creator ID and Content ID are required');
      return;
    }

    if (!selectedToken) {
      toast.error('Please select a payment token first');
      return;
    }

    setIsLoadingQR(true);
    setQrPaymentData(null);
    setQrCodeData(null);

    try {
      const coin = selectedToken ? String(selectedToken).toUpperCase() : 'SOL';
      
      const paymentInfoRequest = {
        creatorId: String(creatorInfo.creatorId),
        contentId: String(contentId), // Use contentId instead of subscriptionTierId
        coin: coin,
      };
      
      const paymentInfo = await api.getPaymentInfo(paymentInfoRequest);
      await new Promise(resolve => setTimeout(resolve, 500));

      const { getSolanaQrTransaction } = await import('@/lib/services/TransactionQrService');
      const qrTransactionResponse = await getSolanaQrTransaction({
        creatorId: String(creatorInfo.creatorId),
        contentId: String(contentId), // Use contentId instead of subscriptionTierId
        coin: coin,
      });

      if (!qrTransactionResponse?.qrUrl) {
        throw new Error('Failed to generate QR code. QR URL is missing from backend response.');
      }

      const expiry = new Date();
      expiry.setMinutes(expiry.getMinutes() + 2);
      setQrExpiryTime(expiry);
      setQrRemainingTime(120);

      setQrPaymentData({
        ...paymentInfo,
        qrUrl: qrTransactionResponse.qrUrl,
        transaction: qrTransactionResponse.transaction,
        message: qrTransactionResponse.message,
        label: qrTransactionResponse.label,
        icon: qrTransactionResponse.icon,
      });

      setQrCodeData(qrTransactionResponse);

      if (qrTransactionResponse.reference) {
        setTransactionReference(qrTransactionResponse.reference);
      }

      // Start expiry countdown
      if (qrExpiryIntervalRef.current) {
        clearInterval(qrExpiryIntervalRef.current);
      }
      qrExpiryIntervalRef.current = setInterval(() => {
        const now = new Date();
        const remaining = Math.max(0, Math.floor((expiry - now) / 1000));
        setQrRemainingTime(remaining);
        
        if (remaining === 0) {
          if (qrExpiryIntervalRef.current) {
            clearInterval(qrExpiryIntervalRef.current);
            qrExpiryIntervalRef.current = null;
          }
          toast.error('QR code expired. Please generate a new one.');
          setQrCodeData(null);
          setQrPaymentData(null);
        }
      }, 1000);

      toast.success('QR code generated successfully!');
    } catch (error) {
      console.error('QR generation error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to generate QR code';
      toast.error(errorMessage);
      setPaymentError(errorMessage);
    } finally {
      setIsLoadingQR(false);
    }
  }, [creatorInfo, contentId, selectedToken]);

  // Update refs when state changes (for polling callbacks to avoid stale closures)
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    userSelectedPaymentMethodRef.current = userSelectedPaymentMethod;
  }, [userSelectedPaymentMethod]);

  // Poll for transaction by reference
  useEffect(() => {
    // Always cancel polling first (when modal closes, payment method changes, etc.)
    pollingCancellationRef.current.cancelled = true;

    // Only start/resume polling if ALL conditions are met:
    // 1. Modal is open
    // 2. Transaction reference exists
    // 3. QR code data exists
    // 4. User has selected QR payment method (not wallet)
    if (!open) {
      // Modal is closed - stop polling
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    if (userSelectedPaymentMethod !== 'qr') {
      // User switched to wallet payment - stop polling
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    if (!transactionReference || !qrCodeData) {
      // QR code not generated yet - don't start polling
      pollingCancellationRef.current.cancelled = true;
      return;
    }

    // All conditions met - reset cancellation flag and start polling
    pollingCancellationRef.current.cancelled = false;
    
    // Don't start polling if we already have a successful transaction for this reference
    const processedHashes = processedTxHashesForReference.current.get(transactionReference);
    if (processedHashes && processedHashes.success) {
      // Already processed successfully for this reference, don't poll again
      return;
    }

    const startPolling = async () => {
      try {
        // Only set pending status if we haven't already processed a transaction for this reference
        if (!processedHashes || !processedHashes.success) {
          setPollingStatus({ attempt: 0, maxAttempts: 7, status: 'polling' });
          setPaymentStatus('pending');
          setPaymentStatusMessage('Waiting for transaction... Scan QR code with Phantom wallet.');
        }

        const signatureInfo = await pollTransactionStatusByReference(transactionReference, {
          onProgress: (progress) => {
            // Only update progress if we haven't already processed successfully
            if (!processedHashes || !processedHashes.success) {
              setPollingStatus(progress);
            }
          },
          cancellationRef: pollingCancellationRef.current,
          // Add check function to verify payment method before each API call
          // Use refs to get current values (avoid stale closures)
          shouldContinuePolling: () => {
            // Check if modal is still open (use ref to get current value)
            if (!openRef.current) {
              pollingCancellationRef.current.cancelled = true;
              return false;
            }
            // Check if user is still on QR Code payment method (use ref to get current value)
            if (userSelectedPaymentMethodRef.current !== 'qr') {
              pollingCancellationRef.current.cancelled = true;
              return false;
            }
            return true;
          },
        });

        if (signatureInfo && signatureInfo.signature) {
          const txHash = signatureInfo.signature;
          
          // Check if this transaction hash has already been processed for this reference
          const referenceHashes = processedTxHashesForReference.current.get(transactionReference) || { hashes: new Set(), success: false };
          if (referenceHashes.hashes.has(txHash)) {
            return;
          }
          
          // Mark this hash as processed for this reference
          referenceHashes.hashes.add(txHash);
          processedTxHashesForReference.current.set(transactionReference, referenceHashes);
          
          setTransactionHash(txHash);
          setPaymentStatus('processing');
          setPaymentStatusMessage('Verifying transaction on backend...');

          const requestPayload = {
            signature: txHash,
            creatorId: String(creatorInfo.creatorId),
            contentId: String(contentId), // Use contentId instead of subscriptionTierId
            coin: selectedToken ? String(selectedToken).toUpperCase() : 'SOL',
          };

          const result = await api.verifyAndProcessSolanaPayment(requestPayload);

          if (result.success && result.data) {
            // Mark this reference as successfully processed
            const updatedHashes = processedTxHashesForReference.current.get(transactionReference) || { hashes: new Set(), success: false };
            updatedHashes.success = true;
            updatedHashes.hashes.add(txHash);
            processedTxHashesForReference.current.set(transactionReference, updatedHashes);
            
            // Set transaction hash FIRST before setting success status
            setTransactionHash(txHash);
            
            // Save transaction hash to history
            
            setPaymentStatus('success');
            setPaymentStatusMessage(result.data.message || 'Payment verified and processed successfully!');
            
            toast.success('Successfully purchased!', {
              duration: 5000,
              id: `ppv-payment-success-${transactionReference}-${txHash}`, // Unique ID per reference and hash
            });

            if (onPurchaseSuccess) {
              onPurchaseSuccess({
                creatorId: creatorInfo.creatorId,
                contentId: contentId,
                transactionId: result.data.transactionId,
                transactionHash: txHash,
              });
            }

            setTimeout(() => {
              if (onClose) onClose();
              else if (onOpenChange) onOpenChange(false);
            }, 3000);
          } else {
            // Remove hash from processed set on failure so it can be retried
            const failedHashes = processedTxHashesForReference.current.get(transactionReference);
            if (failedHashes) {
              failedHashes.hashes.delete(txHash);
            }
            throw new Error(result.message || 'Verification failed');
          }
        }
      } catch (error) {
        // Don't show error if polling was cancelled (user closed modal or switched payment method)
        if (error.message?.includes('Polling cancelled') || error.message?.includes('cancelled')) {
          return;
        }
        
        console.error('Polling failed:', error);
        if (error.message?.includes('timeout')) {
          toast.error('Transaction polling timeout. Please check your wallet.');
        }
        setPaymentStatus('failed');
        setPaymentError(error.message || 'Payment verification failed');
      }
    };

    startPolling();

    return () => {
      // Cancel polling when component unmounts or dependencies change (including payment method change)
      pollingCancellationRef.current.cancelled = true;
      if (qrExpiryIntervalRef.current) {
        clearInterval(qrExpiryIntervalRef.current);
      }
    };
  }, [open, transactionReference, qrCodeData, userSelectedPaymentMethod, creatorInfo, contentId, selectedToken, onPurchaseSuccess, onClose, onOpenChange]);

  // Reset processing state when payment status becomes success or failed
  useEffect(() => {
    if (paymentStatus === 'success' || paymentStatus === 'failed') {
      // Reset internal processing state
      if (showPaymentConfirmation === undefined) {
        setInternalIsProcessingPayment(false);
      }
      // Note: If using external state, parent component should handle resetting isProcessingPayment
      // But we can't directly reset external state here
    }
  }, [paymentStatus, showPaymentConfirmation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (qrExpiryIntervalRef.current) {
        clearInterval(qrExpiryIntervalRef.current);
      }
    };
  }, []);

  // Format USD price for display in "Total Amount" section
  const formatUsdPrice = () => {
    if (priceInUsd) {
      return `$${parseFloat(priceInUsd).toFixed(2)}`;
    }
    return '$0.00';
  };

  // Format price helper - Display amount in selected token (USDT/USDC/SOL) for Pay button
  const formatPrice = () => {
    if (tokenAmount !== null && tokenAmount !== undefined) {
      // Display amount in selected token with appropriate decimals
      const decimals = selectedToken === 'SOL' ? 6 : 2; // SOL uses 6 decimals, USDT/USDC use 2
      return `${parseFloat(tokenAmount).toFixed(decimals)} ${selectedToken}`;
    }
    // Fallback to USD if token amount not available yet
    if (priceInUsd) {
      return `${parseFloat(priceInUsd).toFixed(2)} USD`;
    }
    return '0.00';
  };

  if (!creatorInfo || !contentId) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-2xl w-full p-0 text-white sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <div className="relative">
            {/* Header */}
            <DialogHeader className="relative p-6 border-b border-purple-500/20 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5">
              <div className="flex items-center gap-3">
                {creatorInfo.avatarSrc && (
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-purple-400/50">
                    <Image
                      src={creatorInfo.avatarSrc}
                      alt={creatorInfo.name}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                )}
                <div>
                  <DialogTitle className="text-xl font-bold text-white">
                    Unlock Content
                  </DialogTitle>
                  <p className="text-sm text-[#D8B4FE] mt-1">Pay Per View</p>
                </div>
              </div>
            </DialogHeader>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Payment Summary */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative overflow-hidden rounded-xl bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 border border-purple-500/20 backdrop-blur-xl p-6 shadow-lg shadow-purple-500/10"
              >
                <div className="relative flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-[#D8B4FE] text-xs font-medium mb-2 uppercase tracking-wider">Total Amount</p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-4xl font-bold bg-gradient-to-r from-white via-purple-100 to-pink-100 bg-clip-text text-transparent">
                        {formatUsdPrice()}
                      </p>
                    </div>
                    <p className="text-[#D8B4FE] text-xs mt-2 font-medium">
                      One-time purchase
                    </p>
                  </div>
                  <div className="text-right ml-4">
                    <p className="text-[#D8B4FE] text-xs font-medium mb-2 uppercase tracking-wider">Payment Type</p>
                    <div className="flex items-center justify-end gap-2 bg-white/5 rounded-lg px-3 py-2 border border-white/10">
                      <Lock className="h-4 w-4 text-purple-400" />
                      <span className="text-[#E0D4FF] text-xs font-medium">PPV</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Security Badge */}
              <div className="flex items-center justify-center gap-2 text-[#D8B4FE] text-xs">
                <Shield className="h-4 w-4" />
                <span>Safe & Secure Payment</span>
              </div>

              {/* Error Display - Above Payment Method */}
              {paymentError && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white/5 backdrop-blur-sm border border-red-500/30 rounded-lg p-4"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 shrink-0" />
                    <div className="space-y-2 flex-1">
                      <p className="text-[#E0D4FF] font-medium text-sm">Payment Failed</p>
                      <div className="text-[#F0E6FF] text-xs whitespace-pre-line">
                        {String(paymentError || '').split('\n').map((line, index) => {
                          const urlMatch = line.match(/(https?:\/\/[^\s]+)/);
                          if (urlMatch) {
                            const url = urlMatch[1];
                            const parts = line.split(url);
                            return (
                              <p key={index}>
                                {parts[0]}
                                <a 
                                  href={url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-400 hover:text-blue-300 underline ml-1"
                                >
                                  {url}
                                </a>
                                {parts[1]}
                              </p>
                            );
                          }
                          return <p key={index}>{line}</p>;
                        })}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Payment Method Icons */}
              {/* <div className="flex items-center justify-center gap-3 pt-2">
                <div className="flex items-center gap-2 text-[#D8B4FE] text-xs">
                  <div className="w-8 h-5 bg-white/10 rounded border border-white/10 flex items-center justify-center">
                    <CreditCard className="h-3 w-3" />
                  </div>
                  <span>Card</span>
                </div>
                <div className="w-px h-4 bg-white/20" />
                <div className="flex items-center gap-2 text-[#D8B4FE] text-xs">
                  <div className="w-8 h-5 bg-white/10 rounded border border-white/10 flex items-center justify-center">
                    <Shield className="h-3 w-3" />
                  </div>
                  <span>Secure</span>
                </div>
              </div> */}

              {/* Confirmation Step - Show when payment confirmation is displayed */}
              {actualShowPaymentConfirmation && !actualIsProcessingPayment && !paymentError && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4"
                >
                  <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-blue-400 mt-0.5 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-[#E0D4FF] font-medium text-sm">Confirm Purchase</p>
                        <p className="text-[#F0E6FF] text-xs">
                          You are about to purchase content from {creatorInfo?.name || 'this creator'} for {formatPrice()}. 
                          This is a one-time purchase to unlock the content.
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Payment Method Selection - FIRST */}
              {contentId && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  <label className="text-[#E0D4FF] text-sm font-medium">Payment Method</label>
                  <div className="flex gap-3">
                    <motion.button
                      onClick={() => {
                        setUserSelectedPaymentMethod('wallet');
                        setQrPaymentData(null);
                        setQrCodeData(null);
                      }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition-all ${
                        userSelectedPaymentMethod === 'wallet'
                          ? 'bg-purple-500/20 border-purple-400/50 text-white'
                          : 'bg-white/5 border-white/10 text-[#D8B4FE] hover:bg-white/10'
                      }`}
                    >
                      <Wallet className="h-4 w-4" />
                      <span className="font-medium text-sm">Wallet</span>
                    </motion.button>
                    <motion.button
                      onClick={() => {
                        setUserSelectedPaymentMethod('qr');
                        setQrPaymentData(null);
                        setQrCodeData(null);
                      }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition-all ${
                        userSelectedPaymentMethod === 'qr'
                          ? 'bg-purple-500/20 border-purple-400/50 text-white'
                          : 'bg-white/5 border-white/10 text-[#D8B4FE] hover:bg-white/10'
                      }`}
                    >
                      <QrCode className="h-4 w-4" />
                      <span className="font-medium text-sm">QR Code</span>
                    </motion.button>
                  </div>
                </motion.div>
              )}

              {/* Token Selection - Available for both QR Code and Wallet payment methods */}
              {contentId && userSelectedPaymentMethod && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-[#D8B4FE]" />
                    <label className="text-[#E0D4FF] text-sm font-medium">Select Payment Token</label>
                  </div>
                  <Select value={selectedToken} onValueChange={setSelectedToken} disabled={isLoadingTokens}>
                    <SelectTrigger className="w-full bg-white/5 backdrop-blur-sm border border-white/10 text-white hover:bg-white/10 focus:ring-purple-500/50 focus:border-purple-400 h-11 [&>svg]:text-[#D8B4FE]">
                      <SelectValue>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{selectedToken}</span>
                          {/* <span className="text-[#D8B4FE] text-xs">
                            ({selectedToken === 'SOL' ? 'Native' : 'SPL Token'})
                          </span> */}
                        </div>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-white/5 backdrop-blur-xl border border-white/10 text-white shadow-lg">
                      {isLoadingTokens ? (
                        <SelectItem value="loading" disabled className="text-white/50">
                          <div className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Loading tokens...</span>
                          </div>
                        </SelectItem>
                      ) : backendTokens.length > 0 ? (
                        backendTokens.map((token) => (
                          <SelectItem 
                            key={token.symbol}
                            value={token.symbol} 
                            className="focus:bg-white/10 focus:text-white cursor-pointer hover:bg-white/10 text-white"
                          >
                            <div className="flex items-center gap-2">
                              {token.iconUrl ? (
                                <img src={token.iconUrl} alt={token.symbol} className="w-4 h-4 rounded-full" />
                              ) : (
                                <span>{token.icon}</span>
                              )}
                              <span className="font-semibold">{token.symbol}</span>
                              {/* <span className="text-[#D8B4FE] text-xs">
                                ({token.isNative ? 'Native' : 'SPL Token'})
                              </span> */}
                            </div>
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-tokens" disabled className="text-white/50">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4" />
                            <span>No tokens available</span>
                          </div>
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  <p className="text-[#D8B4FE] text-xs">
                    Choose the token you want to pay with. Make sure you have enough balance.
                  </p>
                </motion.div>
              )}

              {/* QR Code Payment Section */}
              {userSelectedPaymentMethod === 'qr' && contentId && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  {!qrPaymentData && (
                    <motion.button
                      onClick={handleGenerateQRPayment}
                      disabled={isLoadingQR || !selectedToken}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="w-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 hover:from-purple-600 hover:via-pink-600 hover:to-purple-600 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isLoadingQR ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Generating QR Code...
                        </>
                      ) : (
                        <>
                          <QrCode className="h-5 w-5" />
                          Generate QR Code for {selectedToken}
                        </>
                      )}
                    </motion.button>
                  )}

                  {isLoadingQR ? (
                    <div className="flex flex-col items-center justify-center py-8 space-y-3">
                      <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
                      <p className="text-[#D8B4FE] text-sm">Generating QR code...</p>
                    </div>
                  ) : qrPaymentData && qrPaymentData.qrUrl ? (
                    <div className="space-y-4">
                      {/* Payment Summary */}
                      <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 backdrop-blur-sm">
                        {/* <p className="text-white font-semibold text-sm mb-3">Payment Summary</p> */}
                        <div className="flex items-center justify-center gap-3 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-[#D8B4FE]">Total Amount:</span>
                            <span className="font-bold text-white">
                              {(() => {
                                const token = qrPaymentData.coin?.toUpperCase() || selectedToken.toUpperCase();
                                const decimals = (token === 'USDT' || token === 'USDC') ? 2 : 6;
                                return ((qrPaymentData.amount || 0)).toFixed(decimals);
                              })()} {qrPaymentData.coin?.toUpperCase() || selectedToken.toUpperCase()}
                            </span>
                          </div>
                          {qrPaymentData.totalPriceUsd && (
                            <>
                              <span className="text-[#D8B4FE]">|</span>
                              <div className="flex items-center gap-2">
                                <span className="text-[#D8B4FE]">USD Value:</span>
                                <span className="font-bold text-white">
                                  ${qrPaymentData.totalPriceUsd.toFixed(2)}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* QR Code Display */}
                      <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 flex flex-col items-center space-y-4">
                        <p className="text-[#E0D4FF] font-semibold text-sm">Scan with Phantom Wallet</p>
                        <div className="bg-white p-4 rounded-xl shadow-lg">
                          <QRCode
                            value={qrPaymentData.qrUrl}
                            size={200}
                            level="H"
                            bgColor="#FFFFFF"
                            fgColor="#000000"
                          />
                        </div>
                        
                        {qrExpiryTime && (
                          <div className="flex items-center gap-2 text-sm">
                            <Clock className="h-4 w-4 text-yellow-400" />
                            <span className="text-[#D8B4FE]">
                              Expires in: <span className="font-semibold text-yellow-400">
                                {Math.floor(qrRemainingTime / 60)}:{(qrRemainingTime % 60).toString().padStart(2, '0')}
                              </span>
                            </span>
                          </div>
                        )}
                        
                        <p className="text-[#D8B4FE] text-xs text-center max-w-xs">
                          Scan this QR code with your Phantom mobile app to complete the payment
                        </p>
                      </div>

                      {/* Payment Status Display */}
                      {paymentStatus && (
                        <div className={`rounded-xl p-4 border ${
                          paymentStatus === 'success' 
                            ? 'bg-green-500/10 border-green-500/30' 
                            : paymentStatus === 'failed'
                            ? 'bg-red-500/10 border-red-500/30'
                            : paymentStatus === 'processing'
                            ? 'bg-blue-500/10 border-blue-500/30'
                            : 'bg-yellow-500/10 border-yellow-500/30'
                        }`}>
                          <div className="flex items-center gap-3">
                            {paymentStatus === 'success' && <CheckCircle2 className="h-5 w-5 text-green-400" />}
                            {paymentStatus === 'failed' && <AlertCircle className="h-5 w-5 text-red-400" />}
                            {paymentStatus === 'processing' && <Loader2 className="h-5 w-5 text-blue-400 animate-spin" />}
                            {paymentStatus === 'pending' && <Loader2 className="h-5 w-5 text-yellow-400 animate-spin" />}
                            <div className="flex-1">
                              <p className={`text-sm font-semibold ${
                                paymentStatus === 'success' ? 'text-green-400' :
                                paymentStatus === 'failed' ? 'text-red-400' :
                                paymentStatus === 'processing' ? 'text-blue-400' :
                                'text-yellow-400'
                              }`}>
                                {paymentStatus === 'success' ? 'Payment Successful!' :
                                 paymentStatus === 'failed' ? 'Payment Failed' :
                                 paymentStatus === 'processing' ? 'Processing Payment...' :
                                 'Waiting for Payment'}
                              </p>
                              <div className="text-xs text-[#D8B4FE] mt-1 whitespace-pre-line">
                                {paymentStatusMessage}
                              </div>
                              {transactionHash && paymentStatus === 'success' && (
                                <a 
                                  href={`https://solscan.io/tx/${transactionHash}?cluster=${SOLANA_NETWORK === 'mainnet' ? 'mainnet-beta' : SOLANA_NETWORK}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-purple-400 hover:text-purple-300 mt-1 flex items-center gap-1"
                                >
                                  View Transaction <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4 backdrop-blur-sm">
                      <p className="text-white text-sm text-center">
                        Click "Generate QR Code" above to create a payment QR code that you can scan with your Phantom wallet.
                      </p>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Wallet Connection Status - Show when wallet method is selected */}
              {userSelectedPaymentMethod === 'wallet' && contentId && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative"
                >
                  {isSolanaWalletConnected && walletAddress ? (
                    // Wallet Connected State
                    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-green-500/10 via-emerald-500/10 to-green-500/10 border border-green-500/30 backdrop-blur-sm p-4">
                      <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/20 to-green-500/0 animate-pulse opacity-50" />
                      
                      <div className="relative flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="relative shrink-0">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-green-500/30">
                              <CheckCircle2 className="h-5 w-5 text-white" />
                            </div>
                            <div className="absolute inset-0 rounded-full bg-green-500/50 blur-xl animate-pulse" />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <p className="text-[#E0D4FF] font-semibold text-sm mb-0.5">
                              {contextSelectedWallet?.name ? `${contextSelectedWallet.name} Connected` : 'Wallet Connected'}
                            </p>
                            <div className="flex items-center gap-2">
                              <p className="text-[#D8B4FE] text-xs font-mono truncate">
                                {walletAddress ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}` : 'Not connected'}
                              </p>
                              <button
                                onClick={() => {
                                  if (walletAddress) {
                                    navigator.clipboard.writeText(walletAddress);
                                    toast.success('Address copied!');
                                  }
                                }}
                                className="p-1 hover:bg-white/10 rounded transition-colors shrink-0"
                                title="Copy address"
                              >
                                <Copy className="h-3 w-3 text-[#D8B4FE]" />
                              </button>
                            </div>
                          </div>
                        </div>
                        
                        <button
                          onClick={handleWalletConnection}
                          className="ml-3 text-[#D8B4FE] hover:text-[#E0D4FF] text-xs font-medium transition-colors shrink-0 flex items-center gap-1"
                        >
                          <LogOut className="h-3 w-3" />
                          <span>Change</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Wallet Not Connected State
                    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-purple-500/15 via-pink-500/15 to-purple-500/15 border-2 border-purple-500/40 backdrop-blur-xl p-6 shadow-2xl shadow-purple-500/20">
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-pink-500/30 to-purple-500/0 animate-pulse opacity-40" />
                      
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                        animate={{
                          x: ["-100%", "100%"],
                        }}
                        transition={{
                          duration: 3,
                          repeat: Infinity,
                          ease: "linear",
                          repeatDelay: 1,
                        }}
                      />
                      
                      <div className="relative text-center space-y-5">
                        <div className="flex justify-center">
                          <motion.div
                            className="relative"
                            animate={{
                              scale: [1, 1.05, 1],
                            }}
                            transition={{
                              duration: 2,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }}
                          >
                            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400/50 flex items-center justify-center shadow-2xl shadow-purple-500/50">
                              <Wallet className="h-8 w-8 text-purple-300" />
                            </div>
                            <div className="absolute inset-0 rounded-full bg-purple-500/40 blur-2xl animate-pulse" />
                            <div className="absolute inset-0 rounded-full bg-pink-500/30 blur-xl animate-pulse" style={{ animationDelay: '1s' }} />
                          </motion.div>
                        </div>
                        
                        <div className="space-y-2">
                          <p className="text-[#E0D4FF] font-bold text-lg bg-gradient-to-r from-[#E0D4FF] via-white to-[#E0D4FF] bg-clip-text text-transparent">
                            Connect Wallet to Purchase
                          </p>
                          <p className="text-[#D8B4FE] text-sm font-medium">
                            You must connect a Web3 wallet to continue
                          </p>
                        </div>
                        
                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <Button
                            onClick={handleWalletConnection}
                            className="w-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 hover:from-purple-600 hover:via-pink-600 hover:to-purple-600 text-white font-bold py-4 rounded-xl transition-all shadow-2xl shadow-purple-500/40 hover:shadow-purple-500/60 text-base relative overflow-hidden group"
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                            
                            <Wallet className="h-5 w-5 mr-2 relative z-10" />
                            <span className="relative z-10">Connect Wallet</span>
                          </Button>
                        </motion.div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Wallet Payment Button - Show when wallet is connected */}
              {userSelectedPaymentMethod === 'wallet' && contentId && isSolanaWalletConnected && walletAddress && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  {!actualShowPaymentConfirmation ? (
                    <Button
                      onClick={handleWalletPayment}
                      disabled={actualIsProcessingPayment}
                      className="w-full font-semibold py-6 text-base rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 flex items-center justify-center gap-2"
                    >
                      <span>Continue to Payment</span>
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  ) : (
                    <div className="space-y-3">
                      <Button
                        onClick={handleWalletPayment}
                        disabled={actualIsProcessingPayment}
                        className="w-full font-semibold py-6 text-base rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/50 flex items-center justify-center"
                      >
                        {actualIsProcessingPayment ? (
                          <>
                            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                            <span>Processing Payment...</span>
                          </>
                        ) : (
                          <>
                            <span>Pay {formatPrice()}</span>
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={() => {
                          // Reset payment confirmation state
                          if (showPaymentConfirmation === undefined) {
                            // Using internal state - reset it
                            setInternalShowPaymentConfirmation(false);
                          } else {
                            // Using external state - notify parent to reset via callback
                            if (onPaymentCancel) {
                              onPaymentCancel();
                            }
                            // Also reset internal state as backup
                            setInternalShowPaymentConfirmation(false);
                          }
                          
                          // Reset all payment-related states
                          setPaymentError(null);
                          setPaymentStatus(null);
                          setPaymentStatusMessage('');
                          setTransactionHash(null);
                          setInternalIsProcessingPayment(false);
                          
                          // Also notify parent to reset processing state if needed
                          if (onPaymentError) {
                            onPaymentError();
                          }
                        }}
                        disabled={actualIsProcessingPayment}
                        variant="outline"
                        className="w-full font-semibold py-6 text-base rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 bg-transparent hover:bg-white/5 border border-white/20 backdrop-blur-sm text-white flex items-center justify-center gap-2"
                      >
                        <span>Cancel</span>
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Payment Status Display for Wallet Payments */}
              {userSelectedPaymentMethod === 'wallet' && paymentStatus && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-xl p-4 border ${
                    paymentStatus === 'success' 
                      ? 'bg-green-500/10 border-green-500/30' 
                      : paymentStatus === 'failed'
                      ? 'bg-red-500/10 border-red-500/30'
                      : paymentStatus === 'processing'
                      ? 'bg-blue-500/10 border-blue-500/30'
                      : 'bg-yellow-500/10 border-yellow-500/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {paymentStatus === 'success' && <CheckCircle2 className="h-5 w-5 text-green-400" />}
                    {paymentStatus === 'failed' && <AlertCircle className="h-5 w-5 text-red-400" />}
                    {paymentStatus === 'processing' && <Loader2 className="h-5 w-5 text-blue-400 animate-spin" />}
                    {paymentStatus === 'pending' && <Loader2 className="h-5 w-5 text-yellow-400 animate-spin" />}
                    <div className="flex-1">
                      <p className={`text-sm font-semibold ${
                        paymentStatus === 'success' ? 'text-green-400' :
                        paymentStatus === 'failed' ? 'text-red-400' :
                        paymentStatus === 'processing' ? 'text-blue-400' :
                        'text-yellow-400'
                      }`}>
                        {paymentStatus === 'success' ? 'Payment Successful!' :
                         paymentStatus === 'failed' ? 'Payment Failed' :
                         paymentStatus === 'processing' ? 'Processing Payment...' :
                         'Waiting for Payment'}
                      </p>
                      <div className="text-xs text-[#D8B4FE] mt-1 whitespace-pre-line">
                        {paymentStatusMessage}
                      </div>
                      {transactionHash && paymentStatus === 'success' && (
                        <a 
                          href={`https://solscan.io/tx/${transactionHash}?cluster=${SOLANA_NETWORK === 'mainnet' ? 'mainnet-beta' : SOLANA_NETWORK}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-purple-400 hover:text-purple-300 mt-1 flex items-center gap-1"
                        >
                          View Transaction <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Progress Indicator - Show when processing payment */}
              {actualIsProcessingPayment && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-3"
                >
                  <div className="flex items-center justify-center gap-2 text-white/60 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing your payment securely...</span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                      initial={{ width: "0%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    />
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Wallet Options Modal */}
      <Dialog open={showWalletOptions} onOpenChange={setShowWalletOptions}>
        <DialogContent 
          showCloseButton={false}
          className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-md w-full p-0 text-white sm:max-w-md"
        >
          <div className="relative z-10">
            <DialogHeader className="relative p-6 border-b border-purple-500/20 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/20">
                    <Wallet className="h-5 w-5 text-purple-300" />
                  </div>
                  <DialogTitle className="text-lg font-bold text-[#E0D4FF]">
                    Connect Wallet
                  </DialogTitle>
                </div>
                <button
                  onClick={() => setShowWalletOptions(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="h-5 w-5 text-white/70" />
                </button>
              </div>
            </DialogHeader>

            <div className="p-6 space-y-4">
              {validWallets && validWallets.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[#D8B4FE] text-xs font-semibold uppercase tracking-wider mb-3">Solana Wallets</p>
                  {validWallets.map((wallet) => (
                    <WalletButtonErrorBoundary key={wallet.name}>
                      <SolanaWalletButton
                        wallet={wallet}
                        setWalletAndAccount={setWalletAndAccount}
                        onConnect={() => {
                          toast.success(`Connected to ${wallet.name}`);
                          setShowWalletOptions(false);
                        }}
                      />
                    </WalletButtonErrorBoundary>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-white/10">
                <p className="text-[#D8B4FE] text-xs text-center">
                  Select a wallet to connect and start purchasing
                </p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

