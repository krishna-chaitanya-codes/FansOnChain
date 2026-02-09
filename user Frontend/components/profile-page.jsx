"use client"

import { useState, useEffect, useMemo } from "react"
import { ArrowLeft, Grid, Play, ImageIcon, Lock, Crown, Wallet, Bell, LogOut, X, ArrowRight, CheckCircle2, Loader2, Heart, Shield, CreditCard, AlertCircle, Copy, QrCode } from "lucide-react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { motion } from "framer-motion"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FloatingBubbles } from "@/components/effects/FloatingBubbles"
import { api } from "@/lib/api/services"
import { BASE_API_URL } from "@/lib/api/routes"
import { toast } from "react-hot-toast"
import { encryptCreatorId } from "@/lib/utils/encryptCreatorId"
import { useSolana } from "@/features/wallet/solana/providers/SolanaProvider"
import { refreshAfterSubscription } from "@/lib/utils/subscriptionRefresh"

// Solana Wallet Button Component
function SolanaWalletButton({ wallet, setWalletAndAccount, onConnect }) {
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
import { SOLANA_NETWORK, getSolanaRpcUrl, getSplTokenMint } from "@/lib/config/solana"
import { useConnect } from "@wallet-standard/react"
import { getWalletFeature } from "@wallet-standard/ui-features"
import { PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL, Connection } from "@solana/web3.js"
import { getAssociatedTokenAddress, createTransferInstruction, getAccount, TOKEN_PROGRAM_ID, createAssociatedTokenAccountInstruction } from "@solana/spl-token"
import QRCode from "react-qr-code"
import bs58 from "bs58"

export default function ProfilePage({ creatorId }) {
  const router = useRouter()
  const [creator, setCreator] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [fan, setFan] = useState({
    name: "User",
    avatar: "",
  })
  const [loggingOut, setLoggingOut] = useState(false)
  const [notifications, setNotifications] = useState(0)
  
  // Subscription modal state
  const [showTierModal, setShowTierModal] = useState(false)
  const [tiers, setTiers] = useState([])
  const [isLoadingTiers, setIsLoadingTiers] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [paymentError, setPaymentError] = useState(null)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [selectedTier, setSelectedTier] = useState(null)
  const [floatingHearts, setFloatingHearts] = useState([])
  
  // Wallet integration state
  const { 
    selectedAccount, 
    isConnected: isSolanaConnected,
    selectedWallet,
    wallets,
    setWalletAndAccount,
    desktopSignAndSendTransaction,
  } = useSolana()
  
  const walletAddress = selectedAccount?.address || null
  let publicKey = null
  if (walletAddress) {
    try {
      const trimmedAddress = String(walletAddress).trim()
      if (trimmedAddress && trimmedAddress.length >= 32 && trimmedAddress.length <= 44) {
        publicKey = new PublicKey(trimmedAddress)
      }
    } catch (error) {
      console.error('Failed to create PublicKey:', error)
    }
  }
  
  const isSolanaWalletConnected = Boolean(
    isSolanaConnected && 
    selectedAccount && 
    walletAddress && 
    publicKey && 
    walletAddress.length >= 32 && 
    walletAddress.length <= 44 &&
    publicKey instanceof PublicKey
  )
  
  const isWalletConnected = Boolean(
    isSolanaWalletConnected && walletAddress && publicKey
  )
  
  const [userSelectedPaymentMethod, setUserSelectedPaymentMethod] = useState(null)
  const [selectedToken, setSelectedToken] = useState('SOL')
  const [showWalletOptions, setShowWalletOptions] = useState(false)
  const [paymentMethodType, setPaymentMethodType] = useState('wallet')
  const [qrPaymentData, setQrPaymentData] = useState(null)
  const [isLoadingQR, setIsLoadingQR] = useState(false)
  const [isLoadingTokens, setIsLoadingTokens] = useState(false)
  const [backendTokens, setBackendTokens] = useState([])
  
  const connection = new Connection(getSolanaRpcUrl(), {
    commitment: 'confirmed',
    confirmTransactionInitialTimeout: 60000,
  })
  
  const wallet = {
    address: walletAddress || "8x7Kj2...G7dF",
    balance: 1781.78,
  }

  useEffect(() => {
    const fetchCreatorData = async () => {
      try {
        setLoading(true)
        
        // Fetch creator profile data from API
        const creatorData = await api.getCreatorProfile(creatorId)
        console.log('Creator profile data:', creatorData)
        
        // Use new profile image endpoint with creator's userId
        const mappedCreatorId = creatorData.creatorId || creatorId;
        const avatarUrl = mappedCreatorId ? api.getProfileImageUrl(mappedCreatorId) : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200';
        
        // Handle banner/cover image URL
        let coverUrl = creatorData.contentPreviewImage || 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200'
        if (coverUrl && coverUrl.startsWith('/')) {
          coverUrl = `${BASE_API_URL}${coverUrl}`
        }
        
        const mappedCreator = {
          id: mappedCreatorId,
          name: creatorData.creatorName || 'Unknown Creator',
          username: creatorData.creatorUsername ? `@${creatorData.creatorUsername}` : '@unknown',
          avatar: avatarUrl,
          coverImage: coverUrl,
          bio: "Content creator sharing exclusive moments and behind-the-scenes content. Subscribe for premium access! 🎬✨",
          followers: parseInt(creatorData.subscribers) || 0,
          following: 0, // Not provided by API
          posts: 0, // Not provided by API
          isSubscribed: creatorData.isSubscribed || false,
          monthlyPrice: creatorData.monthlyPrice,
          totalEarnings: creatorData.totalEarnings || 0,
        }
        
        console.log('Mapped creator profile:', mappedCreator)
        setCreator(mappedCreator)
        
        // Mock posts for now (can be replaced with actual content API later)
        const mockPosts = Array.from({ length: 48 }, (_, i) => ({
          id: `post-${i}`,
          type: i % 3 === 0 ? "video" : "image",
          thumbnailUrl: `https://images.unsplash.com/photo-${1500000000000 + i}?w=400&h=400&fit=crop`,
          isLocked: i % 5 === 0,
          likes: Math.floor(Math.random() * 5000),
        }))
        
        setPosts(mockPosts)
        setLoading(false)
      } catch (error) {
        console.error("Error fetching creator data:", error)
        // Set fallback data on error
        setCreator({
          id: creatorId,
          name: 'Creator',
          username: '@creator',
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
          coverImage: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200',
          bio: "Content creator sharing exclusive moments and behind-the-scenes content.",
          followers: 0,
          following: 0,
          posts: 0,
          isSubscribed: false,
        })
        setPosts([])
        setLoading(false)
      }
    }

    if (creatorId) {
      fetchCreatorData()
    }
  }, [creatorId])

  // Fetch fan user data
  useEffect(() => {
    const fetchFanData = async () => {
      try {
        const data = await api.getUserMe()
        const fullName = [data.firstName, data.lastName].filter(Boolean).join(" ") || data.username || "User"
        // Use new profile image endpoint - fan's own profile (no userId)
        setFan({
          name: fullName,
          avatar: api.getProfileImageUrl(),
        })
      } catch (error) {
        console.error("Failed to fetch fan data:", error)
      }
    }
    
    fetchFanData()
  }, [])

  // Logout handler
  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await api.logout()
    } catch (error) {
      // Continue with client-side cleanup
    } finally {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("userRole")
      }
      router.replace("/")
      setLoggingOut(false)
    }
  }

  // Handle subscribe button click - Always show modal
  const handleSubscribeClick = async (e) => {
    e?.stopPropagation()
    
    if (!creator?.id) {
      toast.error('Creator ID is required for subscription')
      return
    }

    // Always show modal, even if already subscribed (to view/change plans)
    setIsLoadingTiers(true)
    setShowTierModal(true)

    try {
      // Fetch available tiers for this creator
      const availableTiers = await api.getCreatorTiers(creator.id)
      
      if (!availableTiers || availableTiers.length === 0) {
        setTiers([])
        toast.error('No subscription tiers available for this creator')
      } else {
        setTiers(availableTiers)
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load subscription options'
      setTiers([])
      toast.error(errorMessage)
    } finally {
      setIsLoadingTiers(false)
    }
  }

  // Handle subscription with selected tier - Show payment modal first
  const handleSubscribe = (tierId) => {
    if (!creator?.id || !tierId) {
      toast.error('Creator ID and Tier ID are required')
      return
    }

    const tier = tiers.find(t => t.id === tierId || String(t.id) === String(tierId))
    if (!tier) {
      toast.error('Tier not found')
      return
    }

    setSelectedTier(tier)
    setShowTierModal(false)
    setShowPaymentModal(true)
    setPaymentError(null)
    setPaymentSuccess(false)
  }

  // Wallet connection handlers
  const handleWalletConnection = async () => {
    setShowWalletOptions(true)
  }


  // Initialize payment method when modal opens
  useEffect(() => {
    if (showPaymentModal) {
      if (isSolanaWalletConnected) {
        setUserSelectedPaymentMethod('solana')
        setSelectedToken('SOL')
      } else {
        setUserSelectedPaymentMethod(null)
      }
    }
  }, [showPaymentModal, isSolanaWalletConnected])

  // Handle Solana payment (simplified version)
  const handleSolanaPayment = async (paymentInfo) => {
    if (!publicKey || !(publicKey instanceof PublicKey)) {
      throw new Error('Invalid public key')
    }

    const solanaPaymentInfo = {
      creator: {
        walletAddress: paymentInfo.creator?.walletAddressSol || paymentInfo.creator?.walletAddress,
        amountSol: paymentInfo.creator?.amountSol || 0,
      },
      admin: {
        walletAddress: paymentInfo.admin?.walletAddressSol || paymentInfo.admin?.walletAddress,
        amountSol: paymentInfo.admin?.amountSol || 0,
      },
      agent: paymentInfo.agent ? {
        walletAddress: paymentInfo.agent?.walletAddressSol || paymentInfo.agent?.walletAddress,
        amountSol: paymentInfo.agent?.amountSol || 0,
      } : null,
    }

    const coin = selectedToken || 'SOL'
    const isSPLToken = coin === 'USDT' || coin === 'USDC'
    
    // Check SOL balance (needed for transaction fees, even for SPL tokens)
    const balance = await connection.getBalance(publicKey)
    const estimatedFee = 5000; // ~0.000005 SOL for transaction fee
    
    if (isSPLToken) {
      // For SPL tokens, only check SOL balance for fees
      const minRequiredSOL = estimatedFee;
      if (balance < minRequiredSOL) {
        throw new Error(`Insufficient SOL for transaction fees. You have ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL but need at least ${(minRequiredSOL / LAMPORTS_PER_SOL).toFixed(6)} SOL for fees`);
      }
    } else {
      // For SOL payments, check SOL balance for payment amount + fees
      const creatorAmountLamports = Math.floor((solanaPaymentInfo.creator?.amountSol || 0) * LAMPORTS_PER_SOL)
      const adminAmountLamports = Math.floor((solanaPaymentInfo.admin?.amountSol || 0) * LAMPORTS_PER_SOL)
      const agentAmountLamports = solanaPaymentInfo.agent?.walletAddress 
        ? Math.floor((solanaPaymentInfo.agent?.amountSol || 0) * LAMPORTS_PER_SOL)
        : 0
      const totalRequired = creatorAmountLamports + adminAmountLamports + agentAmountLamports + estimatedFee

      if (balance < totalRequired) {
        throw new Error(`Insufficient balance. You have ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL but need ${(totalRequired / LAMPORTS_PER_SOL).toFixed(6)} SOL (including transaction fee)`)
      }
    }

    const creatorPubkey = new PublicKey(solanaPaymentInfo.creator.walletAddress.trim())
    const adminPubkey = new PublicKey(solanaPaymentInfo.admin.walletAddress.trim())

    // Create transaction
    const transaction = new Transaction()

    if (isSPLToken) {
      const mintAddress = getSplTokenMint(coin)
      const mintPubkey = new PublicKey(mintAddress)
      
      // Creator transfer
      const creatorATA = await getAssociatedTokenAddress(mintPubkey, creatorPubkey, false)
      const senderATA = await getAssociatedTokenAddress(mintPubkey, publicKey, false)
      
      // Check sender's token balance (generalized for all Solana wallets) - matches TrendingCreatorCard logic
      try {
        let senderBalance = 0;
        let decimals = 6; // USDC/USDT typically have 6 decimals
        
        try {
          const senderTokenAccount = await getAccount(connection, senderATA);
          senderBalance = Number(senderTokenAccount.amount);
          decimals = senderTokenAccount.mint.toString() === mintAddress ? 6 : 6;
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
        
        // Convert amounts to token units (with decimals) - matches TrendingCreatorCard exactly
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
      
      // Create ATA if it doesn't exist
      try {
        await getAccount(connection, senderATA)
      } catch {
        const createATA = createAssociatedTokenAccountInstruction(publicKey, senderATA, publicKey, mintPubkey)
        transaction.add(createATA)
      }
      
      const creatorAmount = Math.floor(solanaPaymentInfo.creator.amountSol * 1e6) // USDT/USDC have 6 decimals
      transaction.add(createTransferInstruction(senderATA, creatorATA, publicKey, creatorAmount))
      
      // Admin transfer
      const adminATA = await getAssociatedTokenAddress(mintPubkey, adminPubkey, false)
      const adminAmount = Math.floor(solanaPaymentInfo.admin.amountSol * 1e6)
      transaction.add(createTransferInstruction(senderATA, adminATA, publicKey, adminAmount))
      
      // Agent transfer if exists
      if (solanaPaymentInfo.agent?.walletAddress) {
        const agentPubkey = new PublicKey(solanaPaymentInfo.agent.walletAddress.trim())
        const agentATA = await getAssociatedTokenAddress(mintPubkey, agentPubkey, false)
        const agentAmount = Math.floor(solanaPaymentInfo.agent.amountSol * 1e6)
        transaction.add(createTransferInstruction(senderATA, agentATA, publicKey, agentAmount))
      }
    } else {
      // SOL transfers
      transaction.add(SystemProgram.transfer({
        fromPubkey: publicKey,
        toPubkey: creatorPubkey,
        lamports: creatorAmountLamports,
      }))
      transaction.add(SystemProgram.transfer({
        fromPubkey: publicKey,
        toPubkey: adminPubkey,
        lamports: adminAmountLamports,
      }))
      if (solanaPaymentInfo.agent?.walletAddress) {
        const agentPubkey = new PublicKey(solanaPaymentInfo.agent.walletAddress.trim())
        transaction.add(SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: agentPubkey,
          lamports: agentAmountLamports,
        }))
      }
    }

    // Send transaction using wallet adapter
    if (!selectedWallet || !selectedAccount || !publicKey) {
      throw new Error('Wallet not connected')
    }

    const latestBlockhash = await connection.getLatestBlockhash('confirmed')
    transaction.recentBlockhash = latestBlockhash.blockhash
    transaction.feePayer = publicKey

    let signature

    // ===============================
    // DESKTOP / NON-MOBILE WALLETS
    // (Trust Wallet, Solflare, Backpack, Phantom Desktop)
    // ===============================
    if (!signature) {
      try {
        signature = await desktopSignAndSendTransaction(transaction, connection);
      } catch (error) {
        console.error("❌ Desktop wallet transaction failed:", error);
        throw error;
      }
    }

    if (!signature) {
      throw new Error('Failed to sign or send transaction with the connected wallet.')
    }

    await connection.confirmTransaction(signature, 'confirmed')
    toast.success('Transaction confirmed! Processing subscription...', { id: 'transaction' })

    // Confirm payment with backend
    const confirmPaymentData = {
      creatorId: Number(creator.id),
      tierId: Number(selectedTier.id),
      autoRenew: true,
      paymentMethod: 'solana',
      transactionHash: signature,
      payments: {
        creator: {
          id: Number(creator.id),
          walletAddress: solanaPaymentInfo.creator.walletAddress,
          amount: solanaPaymentInfo.creator.amountSol,
          coin: coin.toUpperCase(),
        },
        admin: {
          id: null,
          walletAddress: solanaPaymentInfo.admin.walletAddress,
          amount: solanaPaymentInfo.admin.amountSol,
          coin: coin.toUpperCase(),
        },
        ...(solanaPaymentInfo.agent?.walletAddress ? {
          agent: {
            id: null,
            walletAddress: solanaPaymentInfo.agent.walletAddress,
            amount: solanaPaymentInfo.agent.amountSol,
            coin: coin.toUpperCase(),
          }
        } : {})
      }
    }

    const result = await api.confirmPayment(confirmPaymentData)
    return result
  }

  // Handle payment confirmation - Full wallet-integrated flow
  const handlePaymentConfirm = async () => {
    if (!creator?.id || !selectedTier?.id) {
      toast.error('Creator ID and Tier ID are required')
      return
    }

    const paymentMethod = userSelectedPaymentMethod
    
    if (!paymentMethod) {
      toast.error('Please connect a wallet first')
      setShowWalletOptions(true)
      return
    }

    if (paymentMethod === 'solana' && (!isSolanaWalletConnected || !publicKey)) {
      toast.error('Please connect your Solana wallet first')
      setShowWalletOptions(true)
      return
    }

    setIsProcessingPayment(true)
    setPaymentError(null)
    setPaymentSuccess(false)

    try {
      // Step 1: Get payment information from API
      const paymentInfo = await api.getPaymentInfo({
        creatorId: String(creator.id),
        subscriptionTierId: String(selectedTier.id),
      })

      console.log('Payment info received from backend:', paymentInfo)

      // Step 2: Process payment based on selected method
      if (paymentMethod === 'solana') {
        const result = await handleSolanaPayment(paymentInfo)
        
        if (result.message) {
        setCreator(prev => ({ ...prev, isSubscribed: true }))
        setPaymentSuccess(true)
        
          toast.success(`🎉 Successfully subscribed to ${creator.name}!`, {
            duration: 3000,
            icon: '✅',
          })
        
        // Refresh APIs after successful subscription
        refreshAfterSubscription(creator.id)
        
        setFloatingHearts([{
          id: Date.now(),
          x: 50,
        }])
        
        setTimeout(() => {
          setFloatingHearts([])
        }, 2500)

        setTimeout(() => {
          setShowPaymentModal(false)
          setPaymentSuccess(false)
          const encryptedId = encryptCreatorId(creator.id);
          router.push(`/fan/dashboard?tab=subscriptions&creatorId=${encryptedId}`)
        }, 2500)
        }
      } else if (paymentMethod === 'evm') {
        // EVM payment handling would go here
        toast.error('EVM payment not yet implemented in profile page. Please use the Discover page.')
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Payment failed'
      setPaymentError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsProcessingPayment(false)
    }
  }

  // Handle payment modal close
  const handlePaymentModalClose = (open) => {
    if (!open && !isProcessingPayment && !paymentSuccess) {
      setShowPaymentModal(false)
      setPaymentError(null)
      setSelectedTier(null)
    }
  }

  // Format price helper
  const formatPrice = (tier) => {
    if (tier.priceUsd) {
      return {
        amount: `$${parseFloat(tier.priceUsd).toFixed(2)}`,
        currency: null,
        isCrypto: false
      }
    } else if (tier.priceCrypto) {
      return {
        amount: parseFloat(tier.priceCrypto).toFixed(4),
        currency: tier.currency || 'SOL',
        isCrypto: true
      }
    }
    return {
      amount: '$0.00',
      currency: null,
      isCrypto: false
    }
  }

  // Format billing cycle helper
  const formatBillingCycle = (cycle) => {
    if (!cycle) return 'Month'
    return cycle.charAt(0).toUpperCase() + cycle.slice(1)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-slate-900 via-purple-900/30 to-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent" />
      </div>
    )
  }

  if (!creator) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-slate-900 via-purple-900/30 to-slate-900">
        <p className="text-white/60">Creator not found</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-purple-900/30 to-slate-900 text-white relative overflow-x-hidden">
      {/* Background floating bubbles */}
      <FloatingBubbles
        variant="background"
        className="fixed inset-0 z-0"
      />

      {/* Header */}
      <header className="sticky top-0 bg-black/20 backdrop-blur-xl border-b border-white/10 z-50">
        <div className="container mx-auto px-6 py-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="text-white hover:bg-white/10 rounded-full"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg overflow-hidden bg-white/5 backdrop-blur-sm border border-white/10 shrink-0">
              <Image
                src="/foc-logo.jpg"
                alt="Fans On Chain"
                width={48}
                height={48}
                className="object-contain"
                unoptimized
              />
            </div>
            <div className="shrink-0">
              <h1 className="text-[16px] font-semibold text-white leading-tight whitespace-nowrap">Fans On Chain</h1>
              <p className="text-[11px] text-purple-300/80 leading-tight whitespace-nowrap">
                Welcome back, {fan.name.split(" ")[0]}!
              </p>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-end gap-4">
            <div className="flex items-center gap-3 bg-white/10 border border-white/10 rounded-full px-4 py-2 cursor-pointer">
              <Wallet className="h-5 w-5 text-purple-200" />
              <span className="text-xs text-gray-200 font-medium">{wallet.address}</span>
              <span className="text-xs font-semibold bg-green-500/20 text-green-200 px-2 py-1 rounded-full">
                ${wallet.balance.toLocaleString()}
              </span>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="relative text-white hover:bg-white/10"
            >
              <Bell className="h-5 w-5" />
              {notifications > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 bg-linear-to-r from-pink-500 to-red-500 text-xs animate-pulse">
                  {notifications}
                </Badge>
              )}
            </Button>

            <div className="relative">
              <Avatar
                className="w-10 h-10 border-2 border-purple-500/50 cursor-pointer"
              >
                <AvatarImage src={api.getProfileImageUrl()} />
                <AvatarFallback>{fan.name.charAt(0)}</AvatarFallback>
              </Avatar>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/10"
                >
                  <LogOut className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="bg-slate-900 text-white border-white/10"
              >
                <DropdownMenuItem
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="focus:bg-white/10 focus:text-white cursor-pointer"
                >
                  {loggingOut ? "Logging out..." : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Cover Image */}
      <div className="relative h-48 md:h-64 bg-white/5 overflow-hidden">
        <img
          src={creator.coverImage}
          alt={`${creator.name} cover`}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.onerror = null
            e.target.src = 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200'
          }}
        />
        <div className="absolute inset-0 bg-linear-to-t from-slate-900 via-slate-900/50 to-transparent" />
      </div>

      {/* Profile Info */}
      <div className="container mx-auto px-6 relative">
        <div className="relative">
          <Avatar className="h-24 w-24 md:h-32 md:w-32 -mt-12 md:-mt-16 border-4 border-slate-900 ring-4 ring-purple-500/30 bg-purple-500/20">
            <AvatarImage 
              src={creator.id ? api.getProfileImageUrl(creator.id) : creator.avatar} 
              alt={creator.name}
              onError={(e) => {
                e.target.style.display = 'none'
              }}
            />
            <AvatarFallback className="text-2xl md:text-4xl bg-purple-500/40 text-white font-bold">
              {creator.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>

        <div className="mt-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">{creator.name}</h2>
              <p className="text-white/60">{creator.username}</p>
              <p className="text-white/80 leading-relaxed max-w-2xl">{creator.bio}</p>
            </div>
            <Button 
              size="lg" 
              onClick={handleSubscribeClick}
              className={`shrink-0 font-semibold ${
                creator.isSubscribed 
                  ? "bg-white/10 hover:bg-white/20 text-white border border-white/20" 
                  : "bg-linear-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
              }`}
            >
              {creator.isSubscribed ? "Subscribed" : "Subscribe"}
            </Button>
          </div>

          <div className="flex items-center gap-6 text-sm">
            <div>
              <span className="font-bold text-white">{creator.posts}</span>
              <span className="text-white/60 ml-1">Posts</span>
            </div>
            <div>
              <span className="font-bold text-white">{creator.followers.toLocaleString()}</span>
              <span className="text-white/60 ml-1">Followers</span>
            </div>
            <div>
              <span className="font-bold text-white">{creator.following.toLocaleString()}</span>
              <span className="text-white/60 ml-1">Following</span>
            </div>
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="all" className="mt-8">
          <TabsList className="w-full justify-start border-b border-white/10 rounded-none bg-transparent h-auto p-0">
            <TabsTrigger
              value="all"
              className="rounded-none text-white/60 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-purple-500"
            >
              <Grid className="h-4 w-4 mr-2" />
              All Posts
            </TabsTrigger>
            <TabsTrigger
              value="images"
              className="rounded-none text-white/60 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-purple-500"
            >
              <ImageIcon className="h-4 w-4 mr-2" />
              Images
            </TabsTrigger>
            <TabsTrigger
              value="videos"
              className="rounded-none text-white/60 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-purple-500"
            >
              <Play className="h-4 w-4 mr-2" />
              Videos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
              {posts.map((post) => (
                <Card
                  key={post.id}
                  className="relative aspect-square overflow-hidden group cursor-pointer bg-white/5 border-white/10 hover:bg-white/10 hover:shadow-[0_20px_40px_rgba(168,85,247,0.3)] transition-all"
                >
                  <img
                    src={post.thumbnailUrl}
                    alt="Post"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null
                      e.target.src = 'https://images.unsplash.com/photo-1557683316-973673baf926?w=400&h=400&fit=crop'
                    }}
                  />
                  {post.type === "video" && (
                    <div className="absolute top-2 right-2 bg-black/70 rounded-full p-1.5">
                      <Play className="h-4 w-4 text-white fill-white" />
                    </div>
                  )}
                  {post.isLocked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                      <div className="text-center space-y-2">
                        <Lock className="h-8 w-8 text-white mx-auto" />
                        <p className="text-white text-sm font-medium">Subscribe to unlock</p>
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                    <p className="text-white text-sm font-medium">{post.likes.toLocaleString()} likes</p>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="images" className="mt-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
              {posts
                .filter((p) => p.type === "image")
                .map((post) => (
                  <Card
                    key={post.id}
                    className="relative aspect-square overflow-hidden group cursor-pointer bg-white/5 border-white/10 hover:bg-white/10 hover:shadow-[0_20px_40px_rgba(168,85,247,0.3)] transition-all"
                  >
                    <img
                      src={post.thumbnailUrl || "/placeholder.svg"}
                      alt="Post"
                      className="w-full h-full object-cover"
                    />
                    {post.isLocked && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                        <div className="text-center space-y-2">
                          <Lock className="h-8 w-8 text-white mx-auto" />
                          <p className="text-white text-sm font-medium">Subscribe to unlock</p>
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                      <p className="text-white text-sm font-medium">{post.likes.toLocaleString()} likes</p>
                    </div>
                  </Card>
                ))}
            </div>
          </TabsContent>

          <TabsContent value="videos" className="mt-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-4">
              {posts
                .filter((p) => p.type === "video")
                .map((post) => (
                  <Card
                    key={post.id}
                    className="relative aspect-square overflow-hidden group cursor-pointer bg-white/5 border-white/10 hover:bg-white/10 hover:shadow-[0_20px_40px_rgba(168,85,247,0.3)] transition-all"
                  >
                    <img
                      src={post.thumbnailUrl || "/placeholder.svg"}
                      alt="Post"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2 bg-black/70 rounded-full p-1.5">
                      <Play className="h-4 w-4 text-white fill-white" />
                    </div>
                    {post.isLocked && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                        <div className="text-center space-y-2">
                          <Lock className="h-8 w-8 text-white mx-auto" />
                          <p className="text-white text-sm font-medium">Subscribe to unlock</p>
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                      <p className="text-white text-sm font-medium">{post.likes.toLocaleString()} likes</p>
                    </div>
                  </Card>
                ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Subscription Tier Modal - Matching Trending Creators style */}
      <Dialog open={showTierModal} onOpenChange={setShowTierModal}>
        <DialogContent 
          showCloseButton={false}
          className="bg-white border-gray-200 shadow-[0_20px_60px_rgba(0,0,0,0.15)] rounded-2xl max-w-3xl w-full overflow-hidden p-0 text-slate-900 sm:max-w-3xl"
        >
          {/* Close Button - Top Right */}
          <button
            onClick={() => setShowTierModal(false)}
            className="absolute top-4 right-4 z-50 p-1.5 rounded-full hover:bg-gray-100 transition-all duration-200 group"
            aria-label="Close"
          >
            <X className="h-5 w-5 text-gray-500 group-hover:text-gray-700 transition-colors" />
          </button>

          {/* Compact Header */}
          <div className="px-6 sm:px-8 pt-6 sm:pt-8 pb-4 border-b border-gray-100">
            <DialogTitle className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">
              Unlock Exclusive Content
            </DialogTitle>
            <DialogDescription className="text-gray-600 text-sm sm:text-base leading-relaxed">
              Get instant access to premium features and exclusive content from {creator.name}
            </DialogDescription>
          </div>

          {/* Tiers - Horizontal on Desktop, Stacked on Mobile */}
          <div className="p-6 sm:p-8">
            {isLoadingTiers ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 text-purple-500 animate-spin mb-3" />
                <p className="text-gray-500 text-sm">Loading subscription options...</p>
              </div>
            ) : tiers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
                  <X className="h-8 w-8 text-red-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Tiers Available</h3>
                <p className="text-gray-600 text-sm mb-4">This creator hasn&apos;t set up subscription tiers yet.</p>
                <button
                  onClick={() => setShowTierModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4 sm:gap-3">
                {tiers.map((tier, index) => {
                  const isPopular = index === Math.floor(tiers.length / 2)
                  
                  return (
                    <motion.div
                      key={tier.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.05 }}
                      className={`flex-1 relative ${isPopular ? 'order-first sm:order-none' : ''}`}
                    >
                      {/* Popular Badge */}
                      {isPopular && (
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10">
                          <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-md">
                            Popular
                          </span>
                        </div>
                      )}

                      {/* Compact Tier Card */}
                      <div
                        className={`h-full p-5 sm:p-6 rounded-xl border transition-all duration-200 ${
                          isPopular
                            ? 'border-purple-300 bg-gradient-to-br from-purple-50 to-pink-50 shadow-md hover:shadow-lg'
                            : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                        }`}
                      >
                        {/* Tier Name & Price */}
                        <div className="mb-4">
                          <h3 className={`text-lg sm:text-xl font-bold text-slate-900 mb-1`}>
                            {tier.name || 'Unnamed Tier'}
                          </h3>
                          <div className="mb-2">
                            {(() => {
                              const priceInfo = formatPrice(tier)
                              return (
                                <>
                                  {priceInfo.isCrypto ? (
                                    <>
                                      <div className="text-2xl sm:text-3xl font-bold text-slate-900">
                                        {priceInfo.amount}
                                      </div>
                                      <div className="text-2xl sm:text-3xl font-bold text-slate-900">
                                        {priceInfo.currency}
                                      </div>
                                      {tier.billingCycle && (
                                        <span className="text-sm text-gray-500">
                                          /{formatBillingCycle(tier.billingCycle).toLowerCase()}
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <div className="flex items-baseline gap-1">
                                      <span className="text-2xl sm:text-3xl font-bold text-slate-900">
                                        {priceInfo.amount}
                                      </span>
                                      {tier.billingCycle && (
                                        <span className="text-sm text-gray-500">
                                          /{formatBillingCycle(tier.billingCycle).toLowerCase()}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </>
                              )
                            })()}
                          </div>
                          {tier.benefits && (
                            <p className="text-sm text-gray-600 line-clamp-2 mt-2">
                              {tier.benefits}
                            </p>
                          )}
                        </div>

                        {/* CTA Button */}
                        <button
                          onClick={() => handleSubscribe(tier.id)}
                          disabled={isProcessingPayment}
                          className={`w-full py-2.5 px-4 rounded-lg font-semibold text-sm sm:text-base transition-all duration-200 flex items-center justify-center gap-2 ${
                            isPopular
                              ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-md hover:shadow-lg hover:scale-[1.02]'
                              : 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm hover:shadow-md'
                          } disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                          Subscribe Now
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Compact Footer */}
          <div className="px-6 sm:px-8 py-4 border-t border-gray-100 bg-gray-50">
            <p className="text-center text-xs sm:text-sm text-gray-500 flex items-center justify-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-orange-500" />
              Secure subscription
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Subscription Payment Modal - Matching Trending Creators style */}
      <Dialog open={showPaymentModal} onOpenChange={handlePaymentModalClose}>
        <DialogContent 
          showCloseButton={false}
          className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-md w-full p-0 text-white sm:max-w-md [&>div]:!overflow-y-visible [&>div]:!max-h-none [&>div]:!min-h-0 relative overflow-hidden"
        >
          {/* Animated background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 animate-pulse pointer-events-none z-0" />
            
          <div className="relative z-10">
            {/* Success State */}
            {paymentSuccess ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="relative p-8"
              >
                <div className="text-center space-y-6">
                  {/* Success Icon with Animation */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                    className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 flex items-center justify-center mx-auto"
                  >
                    <CheckCircle2 className="h-14 w-14 text-green-400" />
                  </motion.div>
                  
                  {/* Success Message */}
                  <div className="space-y-2">
                    <h3 className="text-2xl font-semibold text-[#E0D4FF]">Subscription Successful!</h3>
                    <p className="text-[#F0E6FF] text-sm">
                      You are now subscribed to {creator.name}
                    </p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <>
                {/* Header - Enhanced Design */}
                <DialogHeader className="relative p-6 border-b border-white/10 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5">
                  {/* Subtle background glow */}
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-pink-500/10 to-purple-500/0 opacity-50" />
                  
                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      {/* Crown Icon with Glow */}
                      <div className="relative shrink-0">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-purple-500/30 flex items-center justify-center shadow-lg shadow-purple-500/20">
                          <Crown className="h-6 w-6 text-purple-300" />
                      </div>
                        <div className="absolute inset-0 rounded-full bg-purple-500/30 blur-xl opacity-50" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <DialogTitle className="text-xl font-bold bg-gradient-to-r from-[#E0D4FF] via-white to-[#E0D4FF] bg-clip-text text-transparent">
                          Subscribe to {creator.name}
                        </DialogTitle>
                        <DialogDescription className="text-[#D8B4FE] text-xs mt-1 font-medium">
                          {selectedTier?.name || 'Subscription Plan'}
                        </DialogDescription>
                      </div>
                    </div>
                    <button
                      onClick={() => handlePaymentModalClose(false)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors shrink-0 group"
                    >
                      <X className="h-5 w-5 text-white/70 group-hover:text-white transition-colors" />
                    </button>
                  </div>
                </DialogHeader>

                {/* Main Content */}
                <div className="relative p-6 space-y-6">
                  {/* Wallet Connection Status */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative"
                  >
                    {isWalletConnected ? (
                      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-green-500/10 via-emerald-500/10 to-green-500/10 border border-green-500/30 backdrop-blur-sm p-4">
                        <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/20 to-green-500/0 animate-pulse opacity-50" />
                        <div className="relative flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="relative shrink-0">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-green-500/30">
                                <CheckCircle2 className="h-5 w-5 text-white" />
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[#E0D4FF] font-semibold text-sm mb-0.5">Wallet Connected</p>
                              <div className="flex items-center gap-2">
                                <p className="text-[#D8B4FE] text-xs font-mono truncate">
                                  {walletAddress ? `${walletAddress?.slice(0, 4)}...${walletAddress?.slice(-4)}` : ''}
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
                      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-purple-500/15 via-pink-500/15 to-purple-500/15 border-2 border-purple-500/40 backdrop-blur-xl p-6 shadow-2xl shadow-purple-500/20">
                        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-pink-500/30 to-purple-500/0 animate-pulse opacity-40" />
                        <div className="relative text-center space-y-5">
                          <div className="flex justify-center">
                            <motion.div
                              className="relative"
                              animate={{ scale: [1, 1.05, 1] }}
                              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                            >
                              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/30 to-pink-500/30 border-2 border-purple-400/50 flex items-center justify-center shadow-2xl shadow-purple-500/50">
                                <Wallet className="h-8 w-8 text-purple-300" />
                              </div>
                            </motion.div>
                          </div>
                          <div className="space-y-2">
                            <p className="text-[#E0D4FF] font-bold text-lg bg-gradient-to-r from-[#E0D4FF] via-white to-[#E0D4FF] bg-clip-text text-transparent">
                              Connect Wallet to Subscribe
                            </p>
                            <p className="text-[#D8B4FE] text-sm font-medium">
                              You must connect a Web3 wallet to continue
                            </p>
                          </div>
                          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                            <Button
                              onClick={handleWalletConnection}
                              className="w-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 hover:from-purple-600 hover:via-pink-600 hover:to-purple-600 text-white font-bold py-4 rounded-xl transition-all shadow-2xl shadow-purple-500/40 hover:shadow-purple-500/60 text-base"
                            >
                              <Wallet className="h-5 w-5 mr-2" />
                              Connect Wallet
                            </Button>
                          </motion.div>
                        </div>
                      </div>
                    )}
                  </motion.div>

                  {/* Creator Preview */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative h-32 w-full rounded-xl overflow-hidden border border-white/10 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 backdrop-blur-sm"
                  >
                    {creator.coverImage ? (
                      <>
                        <img
                          src={creator.coverImage}
                          alt={creator.name}
                          className="w-full h-full object-cover object-center"
                          style={{ objectPosition: 'center', width: '100%', height: '100%' }}
                        />
                        <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
                      </>
                    ) : (
                      /* Modern Lock Placeholder - Soft gradient background with elegant lock icon */
                      <div className="absolute inset-0 bg-linear-to-br from-slate-700/95 via-slate-600/85 to-slate-800/95">
                        {/* Subtle pattern overlay for texture */}
                        <div 
                          className="absolute inset-0 opacity-[0.08]" 
                          style={{
                            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.2) 1px, transparent 0)',
                            backgroundSize: '28px 28px'
                          }} 
                        />
                        
                        {/* Lock Icon Container with depth and shadows */}
                        <div className="absolute inset-0 flex items-center justify-center z-10">
                          <div className="relative">
                            {/* Outer glow ring - subtle purple/pink hint */}
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-20 h-20 rounded-full bg-linear-to-br from-purple-400/15 via-pink-400/15 to-purple-400/15 blur-2xl" />
                        </div>
                            
                            {/* Lock icon with shadow and highlight for depth */}
                            <div className="relative flex items-center justify-center">
                              {/* Shadow layer for depth */}
                              <Lock 
                                className="absolute h-12 w-12 text-black/30 blur-sm" 
                                style={{ transform: 'translate(2px, 2px)' }} 
                              />
                              {/* Main lock icon - clear and prominent */}
                              <Lock 
                                className="relative h-12 w-12 text-white/85 drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]" 
                                strokeWidth={1.5} 
                              />
                              {/* Subtle highlight for dimension */}
                              <Lock 
                                className="absolute h-12 w-12 text-white/25" 
                                style={{ 
                                  transform: 'translate(-1px, -1px)', 
                                  filter: 'blur(0.5px)' 
                                }} 
                              />
                            </div>
                          </div>
                        </div>
                        
                        {/* Subtle gradient overlay for additional depth */}
                        <div className="absolute inset-0 bg-linear-to-t from-black/15 via-transparent to-transparent" />
                      </div>
                    )}
                    <div className="absolute bottom-3 left-3 flex items-center gap-2 z-20">
                      {creator.avatar && (
                        <div className="relative w-8 h-8 rounded-full border-2 border-white overflow-hidden">
                          <img
                            src={creator.avatar}
                            alt={creator.name}
                            className="rounded-full object-cover object-center"
                            style={{ objectPosition: 'center', width: '100%', height: '100%' }}
                          />
                        </div>
                      )}
                      <p className="text-white font-semibold text-sm drop-shadow-lg">{creator.name}</p>
                    </div>
                  </motion.div>

                  {/* Tier Info */}
                  {selectedTier && (
                    <div className="space-y-3">
                      <h4 className="text-[#E0D4FF] font-semibold text-lg">{selectedTier.name || 'Subscription Tier'}</h4>
                      {selectedTier.benefits && (
                        <p className="text-[#F0E6FF] text-sm leading-relaxed">{selectedTier.benefits}</p>
                      )}
                      </div>
                  )}

                  {/* Price Display Card - Enhanced Design */}
                  {selectedTier && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.1 }}
                      className="relative overflow-hidden rounded-xl bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 border border-purple-500/20 backdrop-blur-xl p-6 shadow-lg shadow-purple-500/10"
                    >
                      {/* Subtle glow effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-pink-500/10 to-purple-500/0 opacity-50" />
                      
                      <div className="relative flex items-center justify-between">
                        <div className="flex-1">
                          <p className="text-[#D8B4FE] text-xs font-medium mb-2 uppercase tracking-wider">Total Amount</p>
                          <div className="flex items-baseline gap-2">
                            <p className="text-4xl font-bold bg-gradient-to-r from-white via-purple-100 to-pink-100 bg-clip-text text-transparent">
                          {(() => {
                            const priceInfo = formatPrice(selectedTier)
                            return priceInfo.isCrypto 
                              ? `${priceInfo.amount} ${priceInfo.currency}`
                              : priceInfo.amount
                          })()}
                            </p>
                          </div>
                          {selectedTier.billingCycle && (
                            <p className="text-[#D8B4FE] text-xs mt-2 font-medium">
                              per {formatBillingCycle(selectedTier.billingCycle).toLowerCase()}
                            </p>
                          )}
                      </div>
                        <div className="text-right ml-4">
                          <p className="text-[#D8B4FE] text-xs font-medium mb-2 uppercase tracking-wider">Payment Type</p>
                          <div className="flex items-center justify-end gap-2 bg-white/5 rounded-lg px-3 py-2 border border-white/10">
                            <CreditCard className="h-4 w-4 text-purple-400" />
                            <span className="text-[#E0D4FF] text-xs font-medium">Recurring</span>
                    </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Security Badge */}
                  <div className="flex items-center justify-center gap-2 text-[#D8B4FE] text-xs">
                    <Shield className="h-4 w-4" />
                    <span>Safe & Secure Payment</span>
                  </div>

                  {/* Error Display - Above Action Buttons */}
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
                          <p className="text-[#F0E6FF] text-xs">
                            {paymentError}
                          </p>
                    </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Payment Method Icons
                  <div className="flex items-center justify-center gap-3 pt-2">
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

                  {/* Action Buttons */}
                  <div className="space-y-3 pt-2">
                    <Button
                    onClick={handlePaymentConfirm}
                      disabled={isProcessingPayment || !isWalletConnected || !userSelectedPaymentMethod}
                      className={`w-full font-semibold py-6 text-base rounded-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2 ${
                        isWalletConnected && userSelectedPaymentMethod
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50'
                          : 'bg-white/5 border border-white/10 backdrop-blur-sm text-white/50'
                      }`}
                  >
                    {isProcessingPayment ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                          <span>Processing Payment...</span>
                        </>
                      ) : !isWalletConnected ? (
                        <>
                          <Wallet className="h-5 w-5" />
                          <span>Connect Wallet to Pay</span>
                      </>
                    ) : (
                      <>
                          <span>Pay {selectedTier && (() => {
                            const priceInfo = formatPrice(selectedTier)
                            return priceInfo.isCrypto 
                              ? `${priceInfo.amount} ${priceInfo.currency}`
                              : priceInfo.amount
                          })()}</span>
                      </>
                    )}
                    </Button>
                  </div>

                  {/* Progress Indicator */}
                  {isProcessingPayment && (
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
                          className="h-full bg-linear-to-r from-purple-500 to-pink-500"
                          initial={{ width: "0%" }}
                          animate={{ width: "100%" }}
                          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        />
                      </div>
                    </motion.div>
                  )}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Wallet Options Modal */}
      <Dialog open={showWalletOptions} onOpenChange={setShowWalletOptions}>
        <DialogContent 
          showCloseButton={false}
          className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-md w-full p-0 text-white sm:max-w-md"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 animate-pulse pointer-events-none z-0" />
          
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
              {wallets && wallets.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[#D8B4FE] text-xs font-semibold uppercase tracking-wider mb-3">Solana Wallets</p>
                  {wallets.map((wallet) => (
                    <SolanaWalletButton
                      key={wallet.name}
                      wallet={wallet}
                      setWalletAndAccount={setWalletAndAccount}
                      onConnect={() => {
                        toast.success(`Connected to ${wallet.name}`);
                        setShowWalletOptions(false);
                        setUserSelectedPaymentMethod('solana');
                      }}
                    />
                  ))}
                </div>
              )}

            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

