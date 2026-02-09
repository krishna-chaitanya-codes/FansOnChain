"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SecureAvatarImage } from "@/components/ui/SecureAvatarImage";
import { Badge } from "@/components/ui/badge";
import { APP_VERSION_LABEL } from "@/lib/config/appVersion";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    LogOut,
    Bell,
    Wallet,
    Search,
    Pencil,
    Menu,
    X,
    Heart,
    Radio,
    MessageCircle,
    Eye,
} from "lucide-react";
import { api } from "@/lib/api/services";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { getToken } from "@/lib/utils/auth";
import { useProfileImage } from "@/hooks/useProfileImage";
import { API_ROUTES } from "@/lib/api/routes";
import { useNotificationSocket } from "@/hooks/useNotificationSocket";
import { useNotificationsQuery } from "@/lib/hooks/useNotificationsQuery";
import { useUserQuery } from "@/lib/hooks/useUserQuery";
import FanProfileEditForm from "@/app/fan/dashboard/profile/FanProfileEditForm";
import FanNavigation from "@/components/fan/FanNavigation";
import { InlineCreatorSearch } from "@/components/fan/InlineCreatorSearch";
import { MobileBottomNav } from "@/components/fan/MobileBottomNav";
import { MobileSearchView } from "@/components/fan/MobileSearchView";
import { FloatingBubbles } from "@/components/effects/FloatingBubbles";
import { HeartAvatar } from "@/components/ui/HeartAvatar";
import { motion } from "framer-motion";
import { useSolana } from "@/features/wallet/solana/providers/SolanaProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useConnect, useDisconnect, useWallets } from "@wallet-standard/react";
import { Input } from "@/components/ui/input";
import { Copy, AlertCircle, ExternalLink } from "lucide-react";
import { PublicKey } from "@solana/web3.js";
import { Connection } from "@solana/web3.js";
import { getSolanaRpcUrl } from "@/lib/config/solana";
import { usePhantomMobile } from "@/hooks/usePhantomMobile";
import { SiteFooter } from "@/components/SiteFooter";

// Notification Item Component with Intersection Observer
function NotificationItem({ notification, userName, note, title, timeAgo, profileUrl, isUnread, onMarkAsRead, router, onClose }) {
    const itemRef = React.useRef(null);

    React.useEffect(() => {
        if (!itemRef.current || !isUnread || !notification.id) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting && !notification.isRead) {
                        onMarkAsRead(notification.id);
                        observer.disconnect();
                    }
                });
            },
            { threshold: 0.5 }
        );

        observer.observe(itemRef.current);

        return () => {
            observer.disconnect();
        };
    }, [isUnread, notification.id, notification.isRead, onMarkAsRead]);

    const handleClick = () => {
        // Mark as read if unread
        if (isUnread && notification.id) {
            onMarkAsRead(notification.id);
        }
        
        // Close notification panel
        if (onClose) {
            onClose();
        }
        
        // Extract contentId from notification (could be in contentId, linkTo, or parsed from linkTo)
        const contentId = notification.contentId || notification.content_id || null;
        
        // If notification is about content, navigate to subscription feed with contentId
        if (contentId) {
            // Navigate to subscription feed with contentId parameter
            router.push(`/fan/dashboard/subscriptions?contentId=${contentId}`);
            return;
        }
        
        // Fallback to linkTo if it exists
        if (notification.linkTo) {
            // Check if linkTo contains contentId pattern
            const contentIdMatch = notification.linkTo.match(/content[_-]?id[=:](\d+)/i) || 
                                   notification.linkTo.match(/\/content\/(\d+)/i) ||
                                   notification.linkTo.match(/contentId=(\d+)/i);
            
            if (contentIdMatch && contentIdMatch[1]) {
                router.push(`/fan/dashboard/subscriptions?contentId=${contentIdMatch[1]}`);
                return;
            }
            
            // Otherwise use linkTo as-is
            router.push(notification.linkTo);
        }
    };

    return (
        <div
            ref={itemRef}
            onClick={handleClick}
            className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 shadow-inner shadow-white/5 cursor-pointer hover:bg-white/10 transition-colors"
        >
            <Avatar className="h-10 w-10">
                {/* Note: profileUrl from notifications may be a regular URL, not from useProfileImage */}
                {/* For maximum security, we should fetch it through useProfileImage, but for now use SecureAvatarImage */}
                {profileUrl && profileUrl.trim() !== '' ? (
                    <SecureAvatarImage 
                        userId={null}
                        fallback={null}
                        alt={userName}
                        size={40}
                        className="w-full h-full"
                    />
                ) : null}
                <AvatarFallback>{userName.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
                <p className="text-sm">
                    <span className="font-semibold text-white">{userName}</span>{" "}
                    <span className="text-white/80">{note}</span>
                </p>
                <p className="text-xs text-white/60">{title}</p>
                <p className="text-xs text-white/40 mt-1">{timeAgo}</p>
            </div>
            {isUnread && (
                <span className="mt-1 h-2 w-2 rounded-full bg-fuchsia-400 shrink-0" />
            )}
        </div>
    );
}

// Wallet Connect Item Component
function WalletConnectItem({ wallet, onConnect }) {
    const { setWalletAndAccount } = useSolana();
    const [isConnecting, connect] = useConnect(wallet);
    
    const handleConnect = async () => {
        if (isConnecting) return;
        try {
            // This will trigger the wallet extension popup for permission
            const accounts = await connect();
            
            if (accounts && accounts.length > 0) {
                const account = accounts[0];
                setWalletAndAccount(wallet, account);
                toast.success(`Connected to ${wallet.name}`);
                if (onConnect) onConnect();
            } else {
                toast.error(`No accounts available from ${wallet.name}`);
            }
        } catch (err) {
            // Show user-friendly error message
            if (err.message?.includes('User rejected') || err.message?.includes('rejected')) {
                toast.error(`Connection cancelled by user`);
            } else {
                toast.error(`Failed to connect ${wallet.name}: ${err.message || 'Unknown error'}`);
            }
        }
    };
    
    return (
        <button
            onClick={handleConnect}
            disabled={isConnecting}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-purple-400/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
        >
            <div className="flex items-center gap-3">
                {wallet.icon && (
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-white/10 p-1 border border-white/10 group-hover:border-purple-400/40 transition-colors">
                        <img src={wallet.icon} alt={wallet.name} className="w-full h-full rounded-full" />
                    </div>
                )}
                <span className="text-sm font-semibold text-white">{wallet.name}</span>
            </div>
            {isConnecting && (
                <div className="flex items-center gap-2">
                    <div className="h-4 w-4 border-2 border-purple-400/30 border-t-purple-400 rounded-full animate-spin" />
                    <span className="text-xs text-purple-300">Connecting...</span>
                </div>
            )}
        </button>
    );
}

// Wallet Disconnect Button Component with error handling
// Wrapped in React error boundary to catch WalletStandardError
function WalletDisconnectButtonInner({ wallet, onDisconnect }) {
    const { disconnectWallet } = useSolana();
    const allWallets = useWallets();
    
    // Check if wallet is still registered in the wallets list and get the valid wallet object
    const { isWalletRegistered, validWallet } = React.useMemo(() => {
        if (!wallet || !wallet.name) return { isWalletRegistered: false, validWallet: null };
        // Find the wallet in the current wallets list by name
        const registeredWallet = allWallets.find(w => w.name === wallet.name);
        // Use the registered wallet object if found (it has a valid handle)
        // Otherwise, the wallet is not registered or handle is invalid
        if (registeredWallet) {
            return { isWalletRegistered: true, validWallet: registeredWallet };
        }
        return { isWalletRegistered: false, validWallet: null };
    }, [wallet, allWallets]);
    
    // Only use disconnect hook if wallet is registered
    // Use the valid wallet object from the wallets list (has valid handle)
    // Pass null if not registered to avoid hook errors
    // Note: useDisconnect may still throw if wallet handle is invalid, so we wrap in error boundary
    const safeWallet = isWalletRegistered ? validWallet : null;
    const [isDisconnecting, disconnect] = useDisconnect(safeWallet);
    
    const handleDisconnect = async () => {
        try {
            // CRITICAL: Set disconnect flag FIRST to prevent auto-reconnection
            if (typeof window !== 'undefined') {
                sessionStorage.setItem('wallet_disconnected', 'true');
            }
            
            // Clear Phantom Mobile session data if it's a Phantom Mobile wallet
            // Only clear once - disconnectWallet() will also handle cleanup
            if (wallet?.name === 'Phantom Mobile' || wallet?.name === 'Phantom') {
                try {
                    // Clear sessionStorage items directly (avoid calling clearSessionData multiple times)
                    if (typeof window !== 'undefined') {
                        sessionStorage.removeItem('phantom_session');
                        sessionStorage.removeItem('phantom_public_key');
                        sessionStorage.removeItem('phantom_desktop_signature');
                        sessionStorage.removeItem('phantom_redirect_state');
                        localStorage.removeItem('phantom_session_backup');
                    }
                } catch (phantomErr) {
                    console.warn('Failed to clear Phantom session data:', phantomErr);
                }
            }
            
            // Small delay to ensure sessionStorage is cleared before provider checks
            await new Promise(resolve => setTimeout(resolve, 50));
            
            // Only try to disconnect through wallet standard if wallet is registered and valid
            if (isWalletRegistered && wallet && disconnect && wallet.name) {
                try {
                    await disconnect();
                } catch (disconnectErr) {
                    // Wallet standard disconnect failed (wallet may be unregistered)
                    // This is expected if wallet handle is invalid - just log and continue
                    console.warn('Wallet standard disconnect failed (wallet may be unregistered), disconnecting locally:', disconnectErr);
                }
            }
            // Always disconnect locally regardless of wallet standard disconnect result
            // disconnectWallet() will handle clearing session data if needed
            disconnectWallet();
            if (onDisconnect) onDisconnect();
            toast.success("Wallet disconnected");
        } catch (err) {
            console.error('Failed to disconnect wallet:', err);
            // Still disconnect locally even if wallet disconnect fails
            if (typeof window !== 'undefined') {
                sessionStorage.setItem('wallet_disconnected', 'true');
            }
            disconnectWallet();
            if (onDisconnect) onDisconnect();
            toast.success("Disconnected");
        }
    };
    
    return (
        <button
            onClick={handleDisconnect}
            disabled={isDisconnecting}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-sm"
        >
            {isDisconnecting ? "Disconnecting..." : "Disconnect"}
        </button>
    );
}

// Error boundary wrapper for WalletDisconnectButton
class WalletDisconnectErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error) {
        // Check if this is a WalletStandardError
        if (error?.name === 'WalletStandardError' || 
            error?.message?.includes('No underlying Wallet Standard wallet')) {
            // Don't treat this as a fatal error
            return { hasError: false };
        }
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        // Check if this is a WalletStandardError
        if (error?.name === 'WalletStandardError' || 
            error?.message?.includes('No underlying Wallet Standard wallet')) {
            // Log but don't crash - wallet handle is invalid/unregistered
            console.warn('Wallet disconnect error (wallet may be unregistered):', error);
            return;
        }
        console.error('Wallet disconnect error:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            // For non-WalletStandardError, fall back to local disconnect
            return (
                <button
                    onClick={() => {
                        this.props.onDisconnect?.();
                        toast.success("Disconnected");
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shadow-sm"
                >
                    Disconnect
                </button>
            );
        }
        return this.props.children;
    }
}

// Main Wallet Disconnect Button Component
function WalletDisconnectButton({ wallet, onDisconnect }) {
    const allWallets = useWallets();
    
    // Check if wallet is valid and registered
    const isValidWallet = React.useMemo(() => {
        if (!wallet || !wallet.name || typeof wallet !== 'object') return false;
        // Check if wallet is still registered in the wallets list
        return allWallets.some(w => w.name === wallet.name);
    }, [wallet, allWallets]);
    
    // If wallet is invalid or not registered, use local disconnect button
    if (!isValidWallet) {
        const { disconnectWallet } = useSolana();
        return (
            <button
                onClick={() => {
                    disconnectWallet();
                    if (onDisconnect) onDisconnect();
                    toast.success("Disconnected");
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shadow-sm"
            >
                Disconnect
            </button>
        );
    }
    
    // Wrap in error boundary to catch WalletStandardError (as a safety net)
    return (
        <WalletDisconnectErrorBoundary onDisconnect={onDisconnect}>
            <WalletDisconnectButtonInner wallet={wallet} onDisconnect={onDisconnect} />
        </WalletDisconnectErrorBoundary>
    );
}

export default function FanDashboardLayout({ children }) {
    const router = useRouter();
    // Use hook to get profile image with token (no userId = current user)
    const profileImageUrl = useProfileImage({ userId: null, fallback: "" });
    const [fan, setFan] = useState({
        name: "User",
        avatar: "",
        totalSpend: 0,
        favoriteCreators: 0,
        liveReminders: 0,
    });
    const [fanData, setFanData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loggingOut, setLoggingOut] = useState(false);
    const [notifications, setNotifications] = useState(0);
    const [notificationsList, setNotificationsList] = useState([]);
    const [showWalletPanel, setShowWalletPanel] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [isEditProfileDialogOpen, setIsEditProfileDialogOpen] = useState(false);
    const [isSearchExpanded, setIsSearchExpanded] = useState(false);
    const [token, setToken] = useState(null);
    const [routeLoading, setRouteLoading] = useState(false);
    const [showManualEntry, setShowManualEntry] = useState(false);
    const [manualPubKey, setManualPubKey] = useState("");
    const [isValidatingPubKey, setIsValidatingPubKey] = useState(false);
    const [walletBalances, setWalletBalances] = useState({
        solBalance: 0,
        totalValue: 0,
        assets: []
    });
    const [loadingBalances, setLoadingBalances] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    // Wallet integration
    const { 
        wallets, 
        selectedWallet, 
        selectedAccount, 
        isConnected, 
        isManualEntry,
        setWalletAndAccount,
        setManualPublicKey,
        disconnectWallet,
        rpc
    } = useSolana();

    // Debug: Log wallets when panel opens (development only, and only once per panel open)
    const hasLoggedWalletsRef = React.useRef(false);
    useEffect(() => {
        if (process.env.NODE_ENV === 'development' && showWalletPanel && !hasLoggedWalletsRef.current) {
            
            hasLoggedWalletsRef.current = true;
        }
        // Reset flag when panel closes
        if (!showWalletPanel) {
            hasLoggedWalletsRef.current = false;
        }
    }, [showWalletPanel, wallets, isConnected, selectedAccount]);

    // Phantom mobile detection
    const { 
        isMobile: isMobileDevice, 
        isInPhantomBrowser, 
        openInPhantomApp, 
        provider: phantomProvider,
        isReturningFromPhantom 
    } = usePhantomMobile();


    // Helper function to truncate address
    const truncateAddress = (address) => {
        if (!address) return "";
        return `${address.slice(0, 4)}...${address.slice(-4)}`;
    };

    // Validate Solana public key format
    const validateSolanaPubKey = (pubKey) => {
        // Solana public keys are base58 encoded and typically 32-44 characters
        const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
        return base58Regex.test(pubKey);
    };

    // Handle manual public key entry
    const handleManualPubKeySubmit = () => {
        if (!manualPubKey.trim()) {
            toast.error("Please enter a public key");
            return;
        }

        const trimmedKey = manualPubKey.trim();
        setIsValidatingPubKey(true);

        // Validate format
        if (!validateSolanaPubKey(trimmedKey)) {
            toast.error("Invalid Solana public key format");
            setIsValidatingPubKey(false);
            return;
        }

        try {
            setManualPublicKey(trimmedKey);
            setShowManualEntry(false);
            setManualPubKey("");
            toast.success("Public key set successfully");
        } catch (error) {
            toast.error("Failed to set public key");
            console.error("Error setting manual public key:", error);
        } finally {
            setIsValidatingPubKey(false);
        }
    };

    // Handle wallet disconnect (for manual entry and Phantom Mobile)
    const handleWalletDisconnect = async () => {
        try {
            // CRITICAL: Set disconnect flag FIRST to prevent auto-reconnection
            if (typeof window !== 'undefined') {
                sessionStorage.setItem('wallet_disconnected', 'true');
            }
            
            // Clear Phantom Mobile session data if needed
            // Only clear sessionStorage items directly to avoid multiple clearSessionData calls
            if (selectedWallet?.name === 'Phantom Mobile' || isManualEntry || selectedWallet?.name === 'Phantom') {
                if (typeof window !== 'undefined') {
                    // Clear all Phantom session data
                    sessionStorage.removeItem('phantom_session');
                    sessionStorage.removeItem('phantom_public_key');
                    sessionStorage.removeItem('phantom_desktop_signature');
                    sessionStorage.removeItem('phantom_redirect_state');
                    localStorage.removeItem('phantom_session_backup');
                }
            }
            
            // Small delay to ensure sessionStorage is cleared before provider checks
            await new Promise(resolve => setTimeout(resolve, 50));
            
            // Disconnect wallet (clears localStorage wallet state)
            // Note: disconnectWallet() may also clear session data, but we've already cleared it above
            disconnectWallet();
            
            // Clear balances
            setWalletBalances({ solBalance: 0, totalValue: 0, assets: [] });
            
            // Close panel
            setShowWalletPanel(false);
            
            toast.success("Wallet disconnected");
        } catch (error) {
            console.error('Error disconnecting wallet:', error);
            // Still try to disconnect locally
            if (typeof window !== 'undefined') {
                sessionStorage.setItem('wallet_disconnected', 'true');
                sessionStorage.removeItem('phantom_session');
                sessionStorage.removeItem('phantom_public_key');
            }
            disconnectWallet();
            setWalletBalances({ solBalance: 0, totalValue: 0, assets: [] });
            setShowWalletPanel(false);
            toast.success("Disconnected");
        }
    };

    // Get wallet address for display
    const walletAddress = selectedAccount?.address || "";
    const displayAddress = walletAddress ? truncateAddress(walletAddress) : "Not connected";
    
    // Fetch wallet balances
    const fetchWalletBalances = async () => {
        if (!walletAddress || !isConnected) {
            setWalletBalances({ solBalance: 0, totalValue: 0, assets: [] });
            return;
        }

        setLoadingBalances(true);
        try {
            // Create connection using Helius RPC (configured in lib/config/solana.js)
            // ⚠️ IMPORTANT: Uses Helius RPC for mainnet instead of public Solana RPC
            // This ensures better reliability and performance
            const connection = new Connection(getSolanaRpcUrl(), 'confirmed');
            
            // Convert address to PublicKey
            const publicKey = new PublicKey(walletAddress);
            
            // Fetch SOL balance
            const solBalanceLamports = await connection.getBalance(publicKey);
            const solBalance = solBalanceLamports / 1e9; // Convert lamports to SOL
            
            // Fetch token accounts (SPL tokens)
            const tokenAccounts = await connection.getParsedTokenAccountsByOwner(publicKey, {
                programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
            });
            
            // Process token accounts
            const assets = [];
            let totalValue = solBalance * 100; // Approximate SOL price (you can fetch real price)
            
            // Add SOL as first asset
            assets.push({
                code: "SOL",
                name: "Solana",
                amount: solBalance,
                value: `$${(solBalance * 100).toFixed(2)}`,
                change: "+0%", // You can fetch price change from API
                usdValue: solBalance * 100
            });
            
            // Process SPL tokens
            for (const tokenAccount of tokenAccounts.value) {
                const parsedInfo = tokenAccount.account.data.parsed.info;
                const mintAddress = parsedInfo.mint;
                const tokenAmount = parsedInfo.tokenAmount.uiAmount || 0;
                
                // Only show tokens with balance > 0
                if (tokenAmount > 0) {
                    // Get token metadata (you might want to cache this)
                    let tokenName = mintAddress.slice(0, 4).toUpperCase();
                    let tokenSymbol = mintAddress.slice(0, 4).toUpperCase();
                    
                    // Common tokens
                    if (mintAddress === 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v') {
                        tokenName = 'USD Coin';
                        tokenSymbol = 'USDC';
                    } else if (mintAddress === 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB') {
                        tokenName = 'Tether USD';
                        tokenSymbol = 'USDT';
                    }
                    
                    // Approximate USD value (you should fetch real prices)
                    const usdValue = tokenAmount * (tokenSymbol === 'USDC' || tokenSymbol === 'USDT' ? 1 : 0.05);
                    totalValue += usdValue;
                    
                    assets.push({
                        code: tokenSymbol,
                        name: tokenName,
                        amount: tokenAmount,
                        value: `$${usdValue.toFixed(2)}`,
                        change: "+0%",
                        usdValue: usdValue,
                        mint: mintAddress
                    });
                }
            }
            
            setWalletBalances({
                solBalance,
                totalValue,
                assets: assets.sort((a, b) => b.usdValue - a.usdValue) // Sort by value
            });
        } catch (error) {
            console.error('Failed to fetch wallet balances:', error);
            // Set default values on error
            setWalletBalances({ solBalance: 0, totalValue: 0, assets: [] });
        } finally {
            setLoadingBalances(false);
        }
    };

    // Auto-connect to Phantom when returning from redirect
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (!isReturningFromPhantom || isConnected) return;
        
        // Check for Phantom provider (might not be immediately available)
        const checkAndConnect = async () => {
            // Wait a bit for Phantom provider to be available
            let attempts = 0;
            const maxAttempts = 10; // Check for up to 2 seconds (10 * 200ms)
            
            const tryConnect = async () => {
                attempts++;
                
                // Check if Phantom provider is available
                const phantomSolana = window.phantom?.solana;
                if (phantomSolana && phantomSolana.isPhantom) {
                    try {
                        // Check if already connected
                        if (phantomSolana.isConnected && phantomSolana.publicKey) {
                            const publicKey = phantomSolana.publicKey;
                            const phantomWallet = {
                                name: 'Phantom',
                                icon: null,
                            };
                            const account = {
                                address: publicKey.toString(),
                                publicKey: publicKey.toString(),
                            };
                            setWalletAndAccount(phantomWallet, account);
                            toast.success('Wallet connected successfully!');
                            return true;
                        } else {
                            // Try to connect
                            const response = await phantomSolana.connect();
                            if (response && response.publicKey) {
                                const phantomWallet = {
                                    name: 'Phantom',
                                    icon: null,
                                };
                                const account = {
                                    address: response.publicKey.toString(),
                                    publicKey: response.publicKey.toString(),
                                };
                                setWalletAndAccount(phantomWallet, account);
                                toast.success('Wallet connected successfully!');
                                return true;
                            }
                        }
                    } catch (error) {
                        console.error('Auto-connect failed:', error);
                        // Don't show error toast - user can manually connect
                        return false;
                    }
                }
                
                // If provider not available yet and we haven't exceeded attempts, try again
                if (attempts < maxAttempts) {
                    setTimeout(tryConnect, 200);
                }
                
                return false;
            };
            
            await tryConnect();
        };
        
        // Small delay to ensure everything is initialized
        const timeoutId = setTimeout(checkAndConnect, 300);
        return () => clearTimeout(timeoutId);
    }, [isReturningFromPhantom, isConnected, setWalletAndAccount]);

    // Only fetch balances when wallet panel opens (not automatically or repeatedly)
    useEffect(() => {
        // Only fetch when panel opens AND wallet is connected
        if (showWalletPanel && isConnected && walletAddress) {
            fetchWalletBalances();
        } else if (!showWalletPanel) {
            // Clear balances when panel closes to save memory
            setWalletBalances({ solBalance: 0, totalValue: 0, assets: [] });
        }
        // Only trigger when panel opens/closes, not on wallet changes
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showWalletPanel]);

    // Fetch user data using React Query (prevents duplicate API calls)
    const { data: userData, isLoading: userLoading, error: userError, refetch: refetchUser } = useUserQuery();

    // Update local state when React Query data changes
    useEffect(() => {
        if (userData) {
            setFanData(userData);
            const fullName = [userData.firstName, userData.lastName].filter(Boolean).join(" ") || userData.username || "User";
            setFan({
                name: fullName,
                avatar: "", // Profile image comes from useProfileImage hook
                totalSpend: 1289.45,
                favoriteCreators: 18,
                liveReminders: 6,
            });
            setLoading(false);
        } else if (userLoading) {
            setLoading(true);
        } else if (userError) {
            // Handle error
            // 401/403 errors are handled globally by AuthGuard and API client
            // No need to manually redirect here
            setFan({
                name: "User",
                avatar: "", // Profile image comes from useProfileImage hook
                totalSpend: 0,
                favoriteCreators: 0,
                liveReminders: 0,
            });
            setLoading(false);
        }
    }, [userData, userLoading, userError, router]);

    // Authentication is now handled by AuthGuard and AuthContext
    // No need to check sessionStorage here - it's been replaced with cookies

    useEffect(() => {
        if (typeof window === "undefined") return;
        const handleOpenSearch = () => {
            // Only open desktop search on desktop, mobile search is handled by MobileBottomNav
            if (window.innerWidth >= 768) {
                setIsSearchExpanded(true);
            }
        };
        const handleCloseSearch = () => {
            setIsSearchExpanded(false);
        };
        window.addEventListener("fan-dashboard:open-search", handleOpenSearch);
        window.addEventListener("fan-dashboard:close-search", handleCloseSearch);
        return () => {
            window.removeEventListener("fan-dashboard:open-search", handleOpenSearch);
            window.removeEventListener("fan-dashboard:close-search", handleCloseSearch);
        };
    }, []);

    useEffect(() => {
        const storedToken = getToken();
        if (storedToken) {
            setToken(storedToken);
        }
    }, []);

    const handleLogout = async () => {
        if (loggingOut) return;
        setLoggingOut(true);
        try {
            await api.logout();
        } catch (error) {
            // api.logout already shows toast messages
        } finally {
            if (typeof window !== "undefined") {
                sessionStorage.removeItem("userRole");
            }
            router.replace("/");
            setLoggingOut(false);
        }
    };

    // Fetch notifications using React Query (prevents duplicate API calls)
    const { notifications: notificationsData, unreadCount: unreadCountData } = useNotificationsQuery();

    // Update local state when React Query data changes
    useEffect(() => {
        if (notificationsData.data) {
            setNotificationsList(notificationsData.data);
        }
    }, [notificationsData.data]);

    useEffect(() => {
        if (unreadCountData.data !== undefined) {
            setNotifications(unreadCountData.data);
        }
    }, [unreadCountData.data]);

    // WebSocket notification handlers
    const handleNewNotification = (notification) => {
        setNotificationsList((prev) => {
            if (prev.some((n) => n.id === notification.id)) {
                return prev;
            }
            return [notification, ...prev];
        });
        // Refetch notifications to ensure consistency
        notificationsData.refetch();
        unreadCountData.refetch();
    };

    const handleNotificationRead = (data) => {
        setNotificationsList((prev) =>
            prev.map((notif) =>
                notif.id === data.notificationId
                    ? { ...notif, isRead: true }
                    : notif
            )
        );
    };

    const handleNotificationCountUpdated = (data) => {
        setNotifications(data.unreadCount || 0);
        // Refetch to ensure consistency
        unreadCountData.refetch();
    };

    useNotificationSocket({
        token: token || getToken(),
        onNewNotification: handleNewNotification,
        onNotificationRead: handleNotificationRead,
        onNotificationCountUpdated: handleNotificationCountUpdated,
        onError: (error) => {
            console.error('Notification WebSocket error:', error);
        },
    });

    const handleMarkAsRead = async (notificationId) => {
        const currentToken = token || getToken();
        if (!currentToken) return;

        try {
            const response = await fetch(API_ROUTES.NOTIFICATION.MARK_READ(notificationId), {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${currentToken}`,
                },
            });
            
            if (response.ok) {
                // Update local state
                setNotificationsList((prev) =>
                    prev.map((notif) =>
                        notif.id === notificationId ? { ...notif, isRead: true } : notif
                    )
                );
                setNotifications((prev) => Math.max(0, prev - 1));
                // Refetch to ensure consistency
                unreadCountData.refetch();
            }
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
    };

    // Mark visible notifications as read when panel opens
    useEffect(() => {
        if (!showNotifications || notificationsList.length === 0) return;

        const markVisibleAsRead = async () => {
            const currentToken = token || getToken();
            if (!currentToken) return;

            // Get all unread notifications that are currently visible
            const unreadNotifications = notificationsList.filter(n => !n.isRead && n.id);
            
            if (unreadNotifications.length === 0) return;

            // Mark all visible unread notifications as read
            const markPromises = unreadNotifications.map(notif => 
                fetch(API_ROUTES.NOTIFICATION.MARK_READ(notif.id), {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${currentToken}`,
                    },
                })
            );

            try {
                await Promise.all(markPromises);
                // Update local state
                setNotificationsList((prev) =>
                    prev.map((notif) => ({ ...notif, isRead: true }))
                );
                setNotifications(0);
                // Refetch to ensure consistency
                unreadCountData.refetch();
            } catch (error) {
                console.error('Failed to mark visible notifications as read:', error);
            }
        };

        // Small delay to ensure panel is rendered
        const timer = setTimeout(markVisibleAsRead, 100);
        return () => clearTimeout(timer);
    }, [showNotifications, notificationsList, token]);

    const handleMarkAllAsRead = async () => {
        const currentToken = token || getToken();
        if (!currentToken) return;

        try {
            const response = await fetch(API_ROUTES.NOTIFICATION.MARK_ALL_READ, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${currentToken}`,
                },
            });

            if (response.ok) {
                setNotificationsList((prev) =>
                    prev.map((notif) => ({ ...notif, isRead: true }))
                );
                setNotifications(0);
                // Refetch to ensure consistency
                notificationsData.refetch();
                unreadCountData.refetch();
            }
        } catch (error) {
            console.error('Failed to mark all notifications as read:', error);
        }
    };

    // Add style to hide scrollbar for notifications
    useEffect(() => {
        const style = document.createElement('style');
        style.textContent = `
            .notification-scroll-hide::-webkit-scrollbar {
                display: none;
            }
        `;
        document.head.appendChild(style);
        return () => {
            if (document.head.contains(style)) {
                document.head.removeChild(style);
            }
        };
    }, []);

    return (
        <div className="page-wrapper">
            <FloatingBubbles variant="background" className="fixed inset-0 z-0 pointer-events-none" />

            <header className="fixed top-0 left-0 right-0 bg-black/20 backdrop-blur-xl border-b border-white/10 z-50">
                <div className="container mx-auto px-6 py-4">
                    <div className="flex justify-between items-center">
                        <Link href="/fan/dashboard/discover" className="flex items-center gap-3 shrink-0 cursor-pointer hover:opacity-80 transition-opacity">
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
                                <div className="flex items-baseline gap-2">
                                    <h1 className="text-[16px] font-semibold bg-linear-to-r from-white to-purple-200 bg-clip-text text-transparent leading-tight whitespace-nowrap">
                                        Fans On Chain
                                    </h1>
                                    <span className="text-[8px] lg:text-[9px] font-semibold uppercase tracking-wider text-white/55 whitespace-nowrap">
                                        {APP_VERSION_LABEL}
                                    </span>
                                </div>
                                <p className="text-[11px] text-purple-300/80 leading-tight whitespace-nowrap">
                                    Welcome back, {fan.name.split(" ")[0]}!
                                </p>
                            </div>
                        </Link>

                        <div className="flex items-center gap-4 md:gap-6">
                            {/* Desktop Search - Shows on desktop only */}
                            {isSearchExpanded && (
                                <div className="hidden md:block">
                                    <InlineCreatorSearch
                                        isExpanded={isSearchExpanded}
                                        onToggle={() => setIsSearchExpanded(!isSearchExpanded)}
                                        onClose={() => setIsSearchExpanded(false)}
                                    />
                                </div>
                            )}

                            {/* Desktop Search Button - Fixed width to match expanded search */}
                            {!isSearchExpanded && (
                                <button
                                    onClick={() => setIsSearchExpanded(true)}
                                    className="hidden md:flex items-center gap-2 bg-white/5 border border-white/10 rounded-3xl px-4 w-[620px] xl:w-[450px] 2xl:w-[620px] h-[42px] hover:bg-white/10 transition-colors"
                                >
                                    <Search className="h-5 w-5 text-white/60 shrink-0" />
                                    <span className="text-sm text-gray-400">Search creators by name or username...</span>
                                </button>
                            )}

                        {/* Desktop: Wallet Display */}
                        {isConnected && walletAddress ? (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                whileHover={{ scale: 1.02 }}
                                className="relative group hidden md:block"
                            >
                                {/* Glow effect on hover */}
                                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-purple-500/20 opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-300" />
                                
                                {/* Main container */}
                                <div 
                                    className="relative flex items-center gap-2.5 bg-gradient-to-r from-white/10 via-purple-500/10 to-white/10 backdrop-blur-xl border border-white/20 rounded-full px-4 py-2 cursor-pointer hover:border-purple-400/40 hover:from-white/15 hover:via-purple-500/15 hover:to-white/15 transition-all duration-300 shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20 overflow-hidden"
                                    onClick={() => setShowWalletPanel((prev) => !prev)}
                                    title="Click to view wallet details"
                                >
                                    {/* Animated background gradient */}
                                    <motion.div
                                        animate={{
                                            backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                                        }}
                                        transition={{
                                            duration: 3,
                                            repeat: Infinity,
                                            ease: "linear",
                                        }}
                                        className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-500/10 to-purple-500/0 opacity-0 group-hover:opacity-100"
                                        style={{ backgroundSize: "200% 100%" }}
                                    />
                                    
                                    {/* Wallet Icon */}
                                    <div className="relative shrink-0">
                                        <div className="absolute inset-0 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full blur-sm opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
                                        <Wallet className="h-4 w-4 text-purple-300 group-hover:text-purple-200 transition-colors duration-300 relative z-10 drop-shadow-[0_0_4px_rgba(168,85,247,0.5)]" />
                                    </div>
                                    
                                    {/* Address Text */}
                                    <span className="text-xs text-white font-mono font-medium relative z-10 tracking-wide">
                                        {displayAddress}
                                    </span>
                                    
                                    {/* Action Buttons Container */}
                                    <div className="flex items-center gap-1.5 shrink-0 relative z-10">
                                        {/* Copy Button */}
                                        <motion.button
                                            whileHover={{ scale: 1.1 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigator.clipboard.writeText(walletAddress);
                                                toast.success("Wallet address copied!");
                                            }}
                                            className="p-1.5 rounded-lg text-gray-400 hover:text-purple-300 hover:bg-white/10 transition-all duration-200 group/copy"
                                            title="Copy wallet address"
                                        >
                                            <Copy className="w-3.5 h-3.5 group-hover/copy:scale-110 transition-transform" />
                                        </motion.button>
                                        
                                        {/* Divider */}
                                        <div className="w-px h-4 bg-white/20 group-hover:bg-purple-400/40 transition-colors duration-300" />
                                        
                                        {/* Edit Icon (opens wallet panel) */}
                                        <motion.div
                                            animate={{
                                                rotate: [0, 5, -5, 0],
                                            }}
                                            transition={{
                                                duration: 2,
                                                repeat: Infinity,
                                                repeatDelay: 3,
                                            }}
                                            className="p-1.5 rounded-lg text-gray-400 group-hover:text-purple-300 transition-colors duration-200"
                                        >
                                            <Pencil className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                                        </motion.div>
                                    </div>
                                    
                                    {/* Shine effect on hover */}
                                    <motion.div
                                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100"
                                        animate={{
                                            x: ["-100%", "100%"],
                                        }}
                                        transition={{
                                            duration: 1.5,
                                            repeat: Infinity,
                                            ease: "linear",
                                            repeatDelay: 2,
                                        }}
                                    />
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                whileHover={{ scale: 1.02 }}
                                className="relative group hidden md:block"
                            >
                                <div 
                                    className="relative flex items-center gap-2.5 bg-gradient-to-r from-white/10 via-purple-500/10 to-white/10 backdrop-blur-xl border border-white/20 rounded-full px-4 py-2 cursor-pointer hover:border-purple-400/40 hover:from-white/15 hover:via-purple-500/15 hover:to-white/15 transition-all duration-300 shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20 overflow-hidden"
                                    onClick={() => setShowWalletPanel((prev) => !prev)}
                                    title="Click to connect wallet"
                                >
                                    {/* Wallet Icon */}
                                    <div className="relative shrink-0">
                                        <div className="absolute inset-0 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full blur-sm opacity-0 group-hover:opacity-50 transition-opacity duration-300" />
                                        <Wallet className="h-4 w-4 text-purple-300 group-hover:text-purple-200 transition-colors duration-300 relative z-10 drop-shadow-[0_0_4px_rgba(168,85,247,0.5)]" />
                                    </div>
                                    
                                    {/* Connect Text */}
                                    <span className="text-xs text-white font-medium relative z-10">
                                        Connect Wallet
                                    </span>
                                    
                                    {/* Shine effect on hover */}
                                    <motion.div
                                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100"
                                        animate={{
                                            x: ["-100%", "100%"],
                                        }}
                                        transition={{
                                            duration: 1.5,
                                            repeat: Infinity,
                                            ease: "linear",
                                            repeatDelay: 2,
                                        }}
                                    />
                                </div>
                            </motion.div>
                        )}

                        {/* Desktop: Notification Button */}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="relative text-white hover:bg-white/10 hidden md:flex"
                            onClick={() => setShowNotifications((prev) => !prev)}
                        >
                            <Bell className="h-5 w-5" />
                            {notifications > 0 && (
                                <Badge className="absolute -top-1 -right-1 h-5 w-5 bg-gradient-to-r from-pink-500 to-red-500 text-xs animate-pulse flex items-center justify-center">
                                    {notifications}
                                </Badge>
                            )}
                        </Button>

                        {/* Desktop: Language Switcher */}
                        <div className="hidden md:block">
                            <LanguageSwitcher />
                        </div>

                        {/* Desktop: Profile Avatar */}
                        <Avatar 
                            className="w-10 h-10 border-2 border-purple-500/50 cursor-pointer hover:border-purple-400 transition-colors hidden md:flex"
                            onClick={() => setShowProfileMenu((prev) => !prev)}
                        >
                            <SecureAvatarImage 
                                userId={null}
                                fallback={null}
                                alt={fan.name}
                                size={40}
                                className="w-full h-full"
                            />
                            <AvatarFallback>{fan.name.charAt(0)}</AvatarFallback>
                        </Avatar>

                        {/* Desktop: Logout Button */}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setShowLogoutConfirm(true)}
                            disabled={loggingOut}
                            className="text-white hover:bg-white/10 hidden md:flex"
                        >
                            <LogOut className="h-5 w-5" />
                        </Button>

                            {/* Mobile: Hamburger Menu and Language Switcher - Right Side (Visible on mobile, hidden on desktop) */}
                            <div className="md:hidden flex items-center gap-2 ml-auto ">
                                <button
                                    type="button"
                                    onClick={() => setIsMobileMenuOpen(true)}
                                    className="text-white bg-white/10 hover:bg-white/20 relative z-50 flex-shrink-0 p-1.5 rounded-lg transition-colors flex items-center justify-center border border-white/20"
                                    aria-label="Open menu"
                                >
                                    <Menu className="h-4 w-4" />
                                </button>
                                <div>
                                    <LanguageSwitcher />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <FanNavigation />

            {/* Mobile Sidebar */}
            {isMobileMenuOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 md:hidden"
                        onClick={() => setIsMobileMenuOpen(false)}
                    />
                    {/* Sidebar */}
                    <motion.div
                        initial={{ x: "-100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "-100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="fixed left-0 top-0 h-full w-[85%] max-w-sm bg-gradient-to-br from-slate-900/98 via-purple-900/30 to-slate-900/98 backdrop-blur-xl border-r border-white/10 shadow-2xl z-50 md:hidden overflow-y-auto"
                    >
                        <div className="p-6 pb-24 space-y-6">
                            {/* Header */}
                            <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                <h2 className="text-xl font-bold text-white">Menu</h2>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setIsMobileMenuOpen(false)}
                                    className="text-white hover:bg-white/10"
                                >
                                    <X className="h-6 w-6" />
                                </Button>
                            </div>

                            {/* View All Section - First in menu */}
                            <div className="space-y-3">
                                <div
                                    className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        router.push('/fan/dashboard/discover/view-all');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Eye className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">View All</span>
                                </div>
                            </div>

                            {/* Search Section */}
                            <div className="space-y-3">
                                <div
                                    className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        setIsSearchExpanded(true);
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Search className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Search creators...</span>
                                </div>
                            </div>

                            {/* Navigation Items */}
                            <div className="space-y-2">
                                <div
                                    className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        router.push('/fan/dashboard/discover');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Search className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Discover</span>
                                </div>
                                <div
                                    className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        router.push('/fan/dashboard/subscriptions');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Heart className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Subscriptions</span>
                                </div>
                                <div
                                    className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        router.push('/fan/dashboard/live');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Radio className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Live</span>
                                </div>
                                <div
                                    className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        router.push('/fan/dashboard/messages');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <MessageCircle className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Messages</span>
                                </div>
                            </div>

                            {/* Wallet Section */}
                            <div className="space-y-3">
                                {isConnected && walletAddress ? (
                                    <div 
                                        className="p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                        onClick={() => {
                                            setShowWalletPanel(true);
                                            setIsMobileMenuOpen(false);
                                        }}
                                    >
                                        <Wallet className="h-4 w-4 text-purple-300" />
                                        <div className="flex-1">
                                            <p className="text-xs text-gray-400">Connected</p>
                                            <p className="text-sm text-white font-mono">{truncateAddress(walletAddress)}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {isMobileDevice ? (
                                            // Mobile/iPad: Show "Open in Phantom App" button
                                            <div
                                                className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    openInPhantomApp();
                                                }}
                                            >
                                                <ExternalLink className="h-4 w-4 text-purple-300" />
                                                <span className="text-sm text-white">Open in Phantom App</span>
                                            </div>
                                        ) : (
                                            // Desktop: Show regular Connect Wallet button
                                            <div
                                                className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                                onClick={() => {
                                                    setShowWalletPanel(true);
                                                    setIsMobileMenuOpen(false);
                                                }}
                                            >
                                                <Wallet className="h-4 w-4 text-purple-300" />
                                                <span className="text-sm text-white">Connect Wallet</span>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* Notifications Section */}
                            <div className="space-y-3">
                                <div
                                    className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3 relative"
                                    onClick={() => {
                                        setShowNotifications(true);
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Bell className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">View Notifications</span>
                                    {notifications > 0 && (
                                        <Badge className="ml-auto h-5 w-5 bg-gradient-to-r from-pink-500 to-red-500 text-xs flex items-center justify-center">
                                            {notifications}
                                        </Badge>
                                    )}
                                </div>
                            </div>

                            {/* Profile Section */}
                            <div className="space-y-3 pt-4 border-t border-white/10">
                                <div 
                                    className="p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        setShowProfileMenu(true);
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Avatar className="w-10 h-10 border-2 border-purple-500/50 flex-shrink-0">
                                        <SecureAvatarImage 
                                            userId={null}
                                            fallback={null}
                                            alt={fan.name}
                                            size={40}
                                            className="w-full h-full"
                                        />
                                        <AvatarFallback>{fan.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <p className="text-sm text-white font-medium">{fan.name}</p>
                                        <p className="text-xs text-gray-400">View Profile</p>
                                    </div>
                                </div>
                            </div>

                            {/* Logout Section - Last in list */}
                            <div className="space-y-3 pt-4 border-t border-white/10">
                                <div 
                                    className="p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        setShowLogoutConfirm(true);
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <LogOut className="h-4 w-4 text-purple-300 flex-shrink-0" />
                                    <span className="text-sm text-white flex-1">Logout</span>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}

            <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 pt-20 md:pt-32 pb-20 md:pb-8 relative z-10">{children}</main>
            
            {/* Mobile Search View - Full Screen Overlay */}
            <MobileSearchView 
              isOpen={isSearchExpanded} 
              onClose={() => {
                setIsSearchExpanded(false);
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("fan-dashboard:close-search"));
                }
              }}
            />
            
            {/* Mobile Bottom Navigation */}
            <MobileBottomNav 
              onSearchToggle={(isOpen) => setIsSearchExpanded(isOpen)}
            />

            <SiteFooter isLoggedIn={true} />

            {/* Backdrop for panels */}
            {(showWalletPanel || showNotifications || showProfileMenu) && (
                <div 
                    className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
                    onClick={() => {
                        setShowWalletPanel(false);
                        setShowNotifications(false);
                        setShowProfileMenu(false);
                    }}
                />
            )}

            {/* Wallet Panel */}
            {showWalletPanel && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="fixed right-4 md:right-6 top-20 z-50 w-[calc(100%-2rem)] md:w-full max-w-sm rounded-[28px] border border-white/15 bg-gradient-to-br from-slate-900/95 via-purple-900/20 to-slate-900/95 backdrop-blur-xl text-white shadow-[0_35px_90px_rgba(15,15,40,0.45)] overflow-hidden"
                >
                    {/* Animated gradient background */}
                    <div className="absolute inset-0 opacity-30 pointer-events-none">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl animate-pulse" />
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
                    </div>

                    {!isConnected || !walletAddress ? (
                        // Not Connected State or Invalid Connection - Show connection options
                        <div className="relative z-10 p-6 space-y-4">
                            <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/50">
                                        <Wallet className="h-5 w-5 text-white" />
                                    </div>
                                    <h3 className="text-lg font-bold text-white">Connect Wallet</h3>
                                </div>
                                <button 
                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all duration-200"
                                    onClick={() => setShowWalletPanel(false)}
                                >
                                    ✕
                                </button>
                            </div>
                            
                            {/* Available Wallets */}
                            {wallets && wallets.length > 0 ? (
                                <div className="space-y-3">
                                    <p className="text-sm text-purple-200/70 font-medium">Available Wallets</p>
                                    <div className="space-y-2">
                                        {wallets.map((wallet, index) => (
                                            <WalletConnectItem
                                                key={`${wallet.name}-${index}`}
                                                wallet={wallet}
                                                onConnect={() => {
                                                    setShowWalletPanel(false);
                                                }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-6">
                                    <Wallet className="w-12 h-12 text-white/30 mx-auto mb-3" />
                                    <p className="text-sm text-white/60">
                                        No wallets detected. Please install Phantom or another Solana wallet.
                                    </p>
                                    {process.env.NODE_ENV === 'development' && (
                                        <p className="text-xs text-white/40 mt-2">
                                            Debug: wallets array length = {wallets?.length || 0}
                                        </p>
                                    )}
                                </div>
                            )}
                            
                            <div className="relative py-2">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-white/10"></div>
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="bg-slate-900 px-3 text-white/50">Or</span>
                                </div>
                            </div>
                            
                            {/* Manual Entry Option */}
                            {!showManualEntry ? (
                                <button
                                    onClick={() => setShowManualEntry(true)}
                                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-purple-400/50 hover:border-purple-400 hover:bg-purple-500/10 transition-all text-purple-200 font-medium bg-white/5"
                                >
                                    <Wallet className="w-4 h-4" />
                                    Enter Public Key Manually
                                </button>
                            ) : (
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                                            <Wallet className="w-4 h-4 text-purple-400" />
                                            Public Key
                                        </label>
                                        <div className="relative group">
                                            <Input
                                                type="text"
                                                placeholder="Enter Solana public key..."
                                                value={manualPubKey}
                                                onChange={(e) => setManualPubKey(e.target.value)}
                                                className="font-mono text-sm bg-white/5 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200"
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        handleManualPubKeySubmit();
                                                    }
                                                }}
                                            />
                                            {/* Input glow effect */}
                                            <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
                                        </div>
                                    </div>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={handleManualPubKeySubmit}
                                            disabled={isValidatingPubKey || !manualPubKey.trim()}
                                            className="flex-1 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-500 hover:to-pink-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-lg shadow-purple-500/30"
                                        >
                                            {isValidatingPubKey ? (
                                                <span className="flex items-center justify-center gap-2">
                                                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                    Validating...
                                                </span>
                                            ) : (
                                                "Connect"
                                            )}
                                        </button>
                                        <button
                                            onClick={() => {
                                                setShowManualEntry(false);
                                                setManualPubKey("");
                                            }}
                                            className="px-4 py-2.5 border border-white/20 text-white rounded-xl hover:bg-white/10 transition-all font-medium"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        // Connected State - Show wallet info
                        <div className="relative z-10">
                            <div className="flex items-start justify-between border-b border-white/10 px-6 py-4 gap-4">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                                            <Wallet className="h-4 w-4 text-white" />
                                        </div>
                                        <p className="text-sm font-semibold text-white">{selectedWallet?.name || "Wallet"}</p>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <p className="text-xs text-white/70 font-mono truncate">{walletAddress}</p>
                                        <button
                                            onClick={() => {
                                                navigator.clipboard.writeText(walletAddress);
                                                toast.success("Address copied!");
                                            }}
                                            className="text-white/50 hover:text-purple-300 transition-colors shrink-0 p-1 rounded-lg hover:bg-white/10"
                                            title="Copy address"
                                        >
                                            <Copy className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    {isManualEntry && (
                                        <div className="flex items-center gap-1.5 mt-2">
                                            <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                            <p className="text-xs text-amber-300">Manual Entry</p>
                                        </div>
                                    )}
                                </div>
                                <div className="shrink-0">
                                    {isManualEntry ? (
                                        <button 
                                            className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shadow-sm"
                                            onClick={handleWalletDisconnect}
                                        >
                                            Disconnect
                                        </button>
                                    ) : selectedWallet ? (
                                        <WalletDisconnectButton 
                                            wallet={selectedWallet}
                                            onDisconnect={() => setShowWalletPanel(false)}
                                            onBalanceClear={() => setWalletBalances({ solBalance: 0, totalValue: 0, assets: [] })}
                                        />
                                    ) : (
                                        <button 
                                            className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shadow-sm"
                                            onClick={handleWalletDisconnect}
                                        >
                                            Disconnect
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="px-6 py-5 space-y-4">
                                {loadingBalances ? (
                                    <div className="text-center py-6">
                                        <div className="h-8 w-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                                        <p className="text-white/60 text-sm">Loading balances...</p>
                                    </div>
                                ) : walletBalances.assets.length > 0 ? (
                                    <div className="space-y-3">
                                        {walletBalances.assets
                                            .filter((asset) => {
                                                const code = asset.code?.toUpperCase();
                                                return ['USDT', 'USDC', 'SOL'].includes(code);
                                            })
                                            .map((asset) => (
                                            <motion.div
                                                key={asset.code + (asset.mint || '')}
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm px-4 py-3 hover:bg-white/10 transition-all group"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-white flex items-center justify-center text-sm font-semibold border border-white/10 group-hover:scale-110 transition-transform">
                                                        {asset.code.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-semibold text-white">{asset.code}</p>
                                                        <p className="text-xs text-white/60">{asset.name}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-semibold text-white">
                                                        {asset.amount.toLocaleString(undefined, { maximumFractionDigits: 6 })} {asset.code}
                                                    </p>
                                                    <p className={`text-xs font-medium ${asset.change.startsWith("-") ? "text-red-400" : "text-green-400"}`}>
                                                        {asset.value} {asset.change}
                                                    </p>
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-6">
                                        <Wallet className="w-12 h-12 text-white/30 mx-auto mb-3" />
                                        <p className="text-white/60 text-sm">No assets to display</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </motion.div>
            )}

            {/* Profile Menu */}
            {showProfileMenu && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="fixed right-4 md:right-6 top-20 z-50 w-64 rounded-3xl border border-white/15 bg-white/95 text-slate-900 shadow-[0_30px_60px_rgba(10,10,30,0.35)]"
                >
                    <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
                        <HeartAvatar
                            size="md"
                            src={profileImageUrl || undefined}
                            initials={fan.name.charAt(0)}
                            isLiked={false}
                            showHeart={false}
                            alt={fan.name}
                        />
                        <div>
                            <p className="text-sm font-semibold text-slate-900">{fan.name}</p>
                        </div>
                    </div>
                    <div className="flex flex-col gap-2 px-4 py-4">
                        <Button 
                            onClick={() => {
                                setIsEditProfileDialogOpen(true);
                                setShowProfileMenu(false);
                            }}
                            className="rounded-full bg-linear-to-r from-[#a855f7] to-[#ec4899] text-white shadow"
                        >
                            Edit Profile
                        </Button>
                    </div>
                </motion.div>
            )}

            {/* Notifications Panel */}
            {showNotifications && (
                <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="fixed right-4 md:right-6 top-20 z-50 w-[calc(100%-2rem)] md:w-full max-w-sm rounded-[28px] border border-white/15 bg-[#111936] text-white shadow-[0_35px_90px_rgba(15,15,40,0.45)]"
                >
                    <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 text-sm font-semibold">
                        <span>Notifications</span>
                        <button 
                            onClick={handleMarkAllAsRead}
                            className="text-xs text-purple-200 hover:text-white"
                        >
                            Mark all read
                        </button>
                    </div>
                    <div 
                        className="px-4 py-4 space-y-3 max-h-96 overflow-y-auto notification-scroll-hide" 
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        {notificationsList.length === 0 ? (
                            <div className="text-center py-8 text-white/50 text-sm">
                                No notifications yet
                            </div>
                        ) : (
                            notificationsList.map((notif, idx) => {
                                const userName = notif.userName || 'User';
                                const note = notif.note || '';
                                const title = notif.title || '';
                                const timeAgo = notif.timeAgo || '';
                                const profileUrl = notif.profileUrl || '';
                                const isUnread = !notif.isRead;

                                return (
                                    <NotificationItem
                                        key={notif.id || idx}
                                        notification={notif}
                                        userName={userName}
                                        note={note}
                                        title={title}
                                        timeAgo={timeAgo}
                                        profileUrl={profileUrl}
                                        isUnread={isUnread}
                                        onMarkAsRead={handleMarkAsRead}
                                        router={router}
                                        onClose={() => setShowNotifications(false)}
                                    />
                                );
                            })
                        )}
                    </div>
                    <div className="border-t border-white/10 px-6 py-3 text-center text-sm font-semibold text-purple-200 hover:text-white cursor-pointer">
                        View All Notifications
                    </div>
                </motion.div>
            )}

            {/* Edit Profile Dialog */}
            <Dialog open={isEditProfileDialogOpen} onOpenChange={setIsEditProfileDialogOpen}>
                <DialogContent className="bg-black/95 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-6 sm:max-w-lg max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-semibold text-white">
                            Edit Profile
                        </DialogTitle>
                        <DialogDescription className="text-sm text-gray-400">
                            Update your profile information
                        </DialogDescription>
                    </DialogHeader>
                    {fanData && (
                        <FanProfileEditForm
                            initialUser={{
                                firstName: fanData.firstName || '',
                                lastName: fanData.lastName || '',
                                username: fanData.username || '',
                                email: fanData.email || '',
                                profileImage: fanData.profileImage || '',
                            }}
                            onSuccess={() => {
                                refetchUser();
                                setIsEditProfileDialogOpen(false);
                            }}
                            onCancel={() => setIsEditProfileDialogOpen(false)}
                        />
                    )}
                </DialogContent>
            </Dialog>

            {/* Logout Confirmation Popup - Right Side */}
            {showLogoutConfirm && (
                <>
                    <div 
                        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
                        onClick={() => setShowLogoutConfirm(false)}
                    />
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="fixed right-4 md:right-6 top-20 z-50 w-[200px] rounded-xl border border-white/15 bg-[#1a2e35] text-white shadow-[0_20px_50px_rgba(15,15,40,0.45)] max-sm:left-1/2 max-sm:top-1/2 max-sm:-translate-x-1/2 max-sm:-translate-y-1/2 max-sm:right-auto max-sm:w-[calc(100vw-3rem)] max-sm:max-w-[300px]"
                    >
                        <Button
                            onClick={() => {
                                setShowLogoutConfirm(false);
                                handleLogout();
                            }}
                            disabled={loggingOut}
                            className="w-full bg-transparent hover:bg-white/10 text-white font-medium py-3 px-6 rounded-xl text-sm"
                        >
                            {loggingOut ? "Logging out..." : "Logout"}
                        </Button>
                    </motion.div>
                </>
            )}

            {routeLoading && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="h-10 w-10 rounded-full border-2 border-purple-400 border-t-transparent animate-spin" />
                </div>
            )}
        </div>
    );
}
