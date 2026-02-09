"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { APP_VERSION_LABEL } from "@/lib/config/appVersion";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    LogOut,
    Crown,
    Bell,
    CreditCard,
    ArrowRight,
    Sparkles,
    X,
    AlertCircle,
    Copy,
    Wallet,
    Eye,
    EyeOff,
    Pencil,
    Menu,
    BarChart3,
    TrendingUp,
    Users,
    Video,
    UserCheck,
    ExternalLink,
    Twitter,
    Instagram,
    Youtube,
} from "lucide-react";
import { api } from "@/lib/api/services";
import { getImageUrl } from "@/lib/utils/imageUrl";
import ProfileEditForm from "@/components/creator/ProfileEditForm";
import CreatorNavigation from "@/components/creator/CreatorNavigation";
import { CreatorMobileBottomNav } from "@/components/creator/CreatorMobileBottomNav";
import { motion } from "framer-motion";
import { API_ROUTES } from "@/lib/api/routes";
import { getToken } from "@/lib/utils/auth";
import { useUserQuery } from "@/lib/hooks/useUserQuery";
import { Input } from "@/components/ui/input";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { usePhantomMobile } from "@/hooks/usePhantomMobile";
import { SiteFooter } from "@/components/SiteFooter";

// Notification Item Component with Intersection Observer
function NotificationItem({ notification, userName, message, title, timeAgo, profileUrl, isUnread, onMarkAsRead, router, pathname, onClose }) {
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

    const handleClick = async () => {
        // Mark as read if unread
        if (isUnread && notification.id) {
            onMarkAsRead(notification.id);
        }
        
        // Close notification panel
        if (onClose) {
            onClose();
        }
        
        // Check if already on /creator/agents page
        const isOnAgentsPage = pathname === '/creator/agents';
        
        if (isOnAgentsPage) {
            // If already on agents page, call the APIs to refresh data
            const currentToken = getToken();
            if (currentToken) {
                try {
                    // Call both APIs in parallel
                    await Promise.all([
                        fetch(API_ROUTES.CREATOR.MY_AGENT, {
                            headers: {
                                'Authorization': `Bearer ${currentToken}`,
                            },
                        }),
                        fetch(API_ROUTES.CREATOR.SEARCH_AGENTS, {
                            headers: {
                                'Authorization': `Bearer ${currentToken}`,
                            },
                        }),
                    ]);
                    // Optionally trigger a page refresh or update state
                    // You might want to emit an event or use a state management solution here
                    window.dispatchEvent(new CustomEvent('agents-data-refresh'));
                } catch (error) {
                    console.error('Failed to refresh agents data:', error);
                }
            }
        } else {
            // Navigate to /creator/agents
            router.push('/creator/agents');
        }
    };

    return (
        <div
            ref={itemRef}
            onClick={handleClick}
            className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 shadow-inner shadow-white/5 cursor-pointer hover:bg-white/10 transition-colors"
        >
            <Avatar className="h-10 w-10 shrink-0">
                <AvatarImage src={profileUrl} alt={userName} />
                <AvatarFallback>{userName.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white mb-1">{title}</p>
                <p className="text-sm text-white/80 break-words">{message}</p>
                <p className="text-xs text-white/40 mt-1">{timeAgo}</p>
            </div>
            {isUnread && (
                <span className="mt-1 h-2 w-2 rounded-full bg-fuchsia-400 shrink-0" />
            )}
        </div>
    );
}

export default function CreatorLayout({ children }) {
    const router = useRouter();
    const pathname = usePathname();
    const [user, setUser] = useState({
        name: "",
        profileImage: null,
    });
    const [userData, setUserData] = useState(null);
    const [notifications, setNotifications] = useState(0);
    const [notificationsList, setNotificationsList] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [profileDialogOpen, setProfileDialogOpen] = useState(false);
    const [showTierPopup, setShowTierPopup] = useState(false);
    const [hasCheckedTiers, setHasCheckedTiers] = useState(false);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [showWalletEditDialog, setShowWalletEditDialog] = useState(false);
    const [walletAddressInput, setWalletAddressInput] = useState("");
    const [passwordInput, setPasswordInput] = useState("");
    const [isValidatingWallet, setIsValidatingWallet] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    // Phantom mobile detection
    const { isMobile: isMobileDevice, isInPhantomBrowser, openInPhantomApp } = usePhantomMobile();

    // Set auth token in cookie for secure profile image access
    useEffect(() => {
        const authToken = typeof window !== 'undefined' 
            ? sessionStorage.getItem('token') 
            : null;
        
        if (authToken && typeof document !== 'undefined') {
            const isSecure = window.location.protocol === 'https:';
            document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
        }
    }, []);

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

    // Handle wallet address edit
    const handleWalletAddressEdit = async () => {
        if (!walletAddressInput.trim()) {
            toast.error("Please enter a wallet address");
            return;
        }

        if (!passwordInput.trim()) {
            toast.error("Please enter your password");
            return;
        }

        const trimmedAddress = walletAddressInput.trim();
        setIsValidatingWallet(true);

        // Validate format
        if (!validateSolanaPubKey(trimmedAddress)) {
            toast.error("Invalid Solana wallet address format");
            setIsValidatingWallet(false);
            return;
        }

        try {
            // Update wallet address via API with password
            const response = await api.updateWalletAddress({
                walletAddress: trimmedAddress,
                password: passwordInput
            });
            
            // Update local state with response data
            if (response.walletAddress) {
                setUserData(prev => ({ ...prev, walletAddress: response.walletAddress }));
            }
            
            setShowWalletEditDialog(false);
            setWalletAddressInput("");
            setPasswordInput("");
            setShowPassword(false);
        } catch (error) {
            // Error is already handled in api.updateWalletAddress with red toast
            console.error("Failed to update wallet address:", error);
        } finally {
            setIsValidatingWallet(false);
        }
    };

    // Open wallet edit dialog
    const handleOpenWalletEdit = () => {
        setWalletAddressInput(userData?.walletAddress || "");
        setPasswordInput("");
        setShowPassword(false);
        setShowWalletEditDialog(true);
    };

    // Fetch user data using React Query (prevents duplicate API calls)
    const { data: userDataFromQuery, isLoading: userLoading, error: userError, refetch: refetchUser } = useUserQuery();

    // Update local state when React Query data changes
    useEffect(() => {
        if (userDataFromQuery) {
            setUserData(userDataFromQuery);
            const fullName = [userDataFromQuery.firstName, userDataFromQuery.lastName].filter(Boolean).join(" ") || userDataFromQuery.username || "User";
            // Use secure proxy route for profile image - no userId needed (taken from JWT token)
            const profileImageUrl = '/api/profile-image';
            setUser({
                name: fullName,
                profileImage: profileImageUrl,
            });
        } else if (userError) {
            // Handle error
            if (userError.response?.status === 401 || userError.response?.status === 403) {
                if (typeof window !== 'undefined') {
                    sessionStorage.removeItem('token');
                    sessionStorage.removeItem('userRole');
                    sessionStorage.removeItem('tierCheckCompleted'); // Clear tier check flag on auth failure
                }
                router.replace('/sign-in');
                return;
            }
            // Set default values on error
            setUser({
                name: "User",
                profileImage: null,
            });
        }
    }, [userDataFromQuery, userError, router]);

    // Check authentication on mount
    useEffect(() => {
        if (typeof window !== 'undefined') {
            // Use getToken() which now reads from cookies (persists across sessions)
            const token = getToken();
            if (!token) {
                sessionStorage.removeItem('tierCheckCompleted'); // Clear tier check flag if no token
                router.replace('/sign-in');
                return;
            }
        }
    }, [router]);

    // Check subscription tiers - only on fresh login, not on refresh
    const checkSubscriptionTiers = useCallback(async () => {
        try {
            // Check if we've already checked tiers in this session (prevents popup on refresh)
            if (typeof window !== 'undefined') {
                const alreadyChecked = sessionStorage.getItem('tierCheckCompleted');
                if (alreadyChecked === 'true') {
                    return;
                }
            }

            // Fetch subscription tiers
            const tiers = await api.getSubscriptionTiers();
            
            // Mark that we've checked tiers in this session
            if (typeof window !== 'undefined') {
                sessionStorage.setItem('tierCheckCompleted', 'true');
            }
            
            // Normalize tiers - handle null, undefined, or non-array responses
            const normalizedTiers = Array.isArray(tiers) ? tiers : (tiers ? [tiers] : []);
            
            // If tiers array is empty, show modal only on fresh login
            if (normalizedTiers.length === 0) {
                
                // Don't show popup if already on subscriptions page
                const currentPath = pathname || (typeof window !== 'undefined' ? window.location.pathname : '');
                
                if (currentPath !== '/creator/subscriptions') {
                    setShowTierPopup(true);
                } else {
                    // If on subscriptions page, hide modal
                    setShowTierPopup(false);
                }
            } else if (normalizedTiers.length > 0) {
                // Tiers exist - hide modal permanently
                setShowTierPopup(false);
            }
        } catch (error) {
            console.error('❌ Failed to check subscription tiers:', error);
            // On error, don't change modal state
        }
    }, [pathname]);

    // Check tiers only once after successful login - initial check (not on refresh)
    useEffect(() => {
        if (userData && !hasCheckedTiers) {
            // Small delay to ensure everything is ready
            const timer = setTimeout(() => {
                checkSubscriptionTiers();
                setHasCheckedTiers(true);
            }, 300);
            return () => clearTimeout(timer);
        } else {
            // console.log('⏸️ Initial check skipped - userData:', !!userData, 'hasCheckedTiers:', hasCheckedTiers);
        }
    }, [userData, hasCheckedTiers, checkSubscriptionTiers]);

    // Handle popup dismissal - only sets temporary dismissal flag
    const handleDismissTierPopup = () => {
        setShowTierPopup(false);
        // Store dismissal in sessionStorage (temporary - will be cleared on next check if tiers still empty)
        if (typeof window !== 'undefined') {
            sessionStorage.setItem('tierPopupDismissed', 'true');
        }
    };

    // Handle redirect to subscriptions page
    const handleRedirectToSubscriptions = () => {
        setShowTierPopup(false);
        // Clear dismissal flag when redirecting to create tiers
        if (typeof window !== 'undefined') {
            sessionStorage.removeItem('tierPopupDismissed');
        }
        router.push('/creator/subscriptions');
    };

    // Fetch agent notifications
    const fetchAgentNotifications = async () => {
        try {
            const notifications = await api.getCreatorAgentNotifications();
            setNotificationsList(notifications || []);
            // Count unread notifications
            const unreadCount = notifications.filter(n => !n.isRead).length;
            setNotifications(unreadCount);
        } catch (error) {
            console.error('Failed to fetch agent notifications:', error);
        }
    };

    // Fetch notifications on mount and poll every 10 seconds
    useEffect(() => {
        fetchAgentNotifications();

        // Poll every 10 seconds
        const interval = setInterval(() => {
            fetchAgentNotifications();
        }, 10000); // 10 seconds

        return () => clearInterval(interval);
    }, []);

    // Handle notification click - navigate to linkTo if available
    const handleNotificationClick = async (notification) => {
        // Mark as read if unread
        if (!notification.isRead && notification.id) {
            try {
                const currentToken = getToken();
                if (currentToken) {
                    await fetch(API_ROUTES.NOTIFICATION.MARK_READ(notification.id), {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${currentToken}`,
                        },
                    });
                    // Update local state
                    setNotificationsList(prev =>
                        prev.map(n =>
                            n.id === notification.id ? { ...n, isRead: true } : n
                        )
                    );
                    setNotifications(prev => Math.max(0, prev - 1));
                }
            } catch (error) {
                console.error('Failed to mark notification as read:', error);
            }
        }

        // Navigate to linkTo if available
        if (notification.linkTo) {
            router.push(notification.linkTo);
            setShowNotifications(false);
        }
    };

    // Handle mark all as read
    const handleMarkAllAsRead = async () => {
        const currentToken = getToken();
        if (!currentToken) return;

        try {
            const response = await fetch(API_ROUTES.NOTIFICATION.MARK_ALL_READ, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${currentToken}`,
                },
            });

            if (response.ok) {
                setNotificationsList(prev =>
                    prev.map(notif => ({ ...notif, isRead: true }))
                );
                setNotifications(0);
            }
        } catch (error) {
            console.error('Failed to mark all notifications as read:', error);
        }
    };

    // Mark visible notifications as read when panel opens
    useEffect(() => {
        if (!showNotifications || notificationsList.length === 0) return;

        const markVisibleAsRead = async () => {
            const currentToken = getToken();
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
            } catch (error) {
                console.error('Failed to mark visible notifications as read:', error);
            }
        };

        // Small delay to ensure panel is rendered
        const timer = setTimeout(markVisibleAsRead, 100);
        return () => clearTimeout(timer);
    }, [showNotifications, notificationsList]);

    // Helper function to mark individual notification as read
    const handleMarkAsRead = async (notificationId) => {
        const currentToken = getToken();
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
            }
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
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

    const handleLogout = async () => {
        if (loggingOut) return;
        setLoggingOut(true);
        try {
            await api.logout();
        } catch (error) {
            // api.logout handles toasts; continue with client cleanup
        } finally {
            if (typeof window !== "undefined") {
                sessionStorage.removeItem("userRole");
                sessionStorage.removeItem("tierCheckCompleted"); // Clear tier check flag on logout
            }
            router.replace("/");
            setLoggingOut(false);
        }
    };

    return (
        <div className="page-wrapper">
            <header className="fixed top-0 left-0 right-0 bg-black/30 backdrop-blur-xl border-b border-white/10 z-50 shadow-lg">
                <div className="container mx-auto px-6 py-4">
                    <div className="flex justify-between items-center">
                        <Link href="/creator/overview" className="flex items-center gap-3 shrink-0 cursor-pointer hover:opacity-80 transition-opacity">
                            <div className="w-11 h-10 rounded-full flex items-center justify-center shadow-lg overflow-hidden bg-white/5 backdrop-blur-sm border border-white/10 shrink-0">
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
                                <p className="text-[11px] text-purple-300/80 leading-tight whitespace-nowrap">Welcome back, {user.name}!</p>
                            </div>
                        </Link>

                        <div className="flex items-center gap-4 md:gap-6">
                            {/* Desktop: Enhanced Wallet Address Display */}
                            {userData?.walletAddress && (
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
                                        onClick={handleOpenWalletEdit}
                                        title="Click to edit wallet address"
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
                                            {truncateAddress(userData.walletAddress)}
                                        </span>
                                        
                                        {/* Action Buttons Container */}
                                        <div className="flex items-center gap-1.5 shrink-0 relative z-10">
                                            {/* Copy Button */}
                                            <motion.button
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.95 }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigator.clipboard.writeText(userData.walletAddress);
                                                    toast.success("Wallet address copied!");
                                                }}
                                                className="p-1.5 rounded-lg text-gray-400 hover:text-purple-300 hover:bg-white/10 transition-all duration-200 group/copy"
                                                title="Copy wallet address"
                                            >
                                                <Copy className="w-3.5 h-3.5 group-hover/copy:scale-110 transition-transform" />
                                            </motion.button>
                                            
                                            {/* Divider */}
                                            <div className="w-px h-4 bg-white/20 group-hover:bg-purple-400/40 transition-colors duration-300" />
                                            
                                            {/* Edit Icon */}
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
                                            animate={{
                                                x: ["-100%", "100%"],
                                            }}
                                            transition={{
                                                duration: 2,
                                                repeat: Infinity,
                                                ease: "linear",
                                                repeatDelay: 1,
                                            }}
                                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100"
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
                                onClick={() => setProfileDialogOpen(true)}
                            >
                                <AvatarImage src={user.profileImage || undefined} />
                                <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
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
                            <div className="md:hidden flex items-center gap-2 ml-auto mr-0">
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

            <CreatorNavigation />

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

                            {/* Navigation Items */}
                            <div className="space-y-2">
                                <div
                                    className={`w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3 ${
                                        pathname?.startsWith('/creator/overview') ? 'bg-purple-500/20 border border-purple-400/30' : ''
                                    }`}
                                    onClick={() => {
                                        router.push('/creator/overview');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <BarChart3 className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Overview</span>
                                </div>
                                <div
                                    className={`w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3 ${
                                        pathname?.startsWith('/creator/content') ? 'bg-purple-500/20 border border-purple-400/30' : ''
                                    }`}
                                    onClick={() => {
                                        router.push('/creator/content');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Video className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Content</span>
                                </div>
                                <div
                                    className={`w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3 ${
                                        pathname?.startsWith('/creator/analytics') ? 'bg-purple-500/20 border border-purple-400/30' : ''
                                    }`}
                                    onClick={() => {
                                        router.push('/creator/analytics');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <TrendingUp className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Analytics</span>
                                </div>
                                <div
                                    className={`w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3 ${
                                        pathname?.startsWith('/creator/fans') ? 'bg-purple-500/20 border border-purple-400/30' : ''
                                    }`}
                                    onClick={() => {
                                        router.push('/creator/fans');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Users className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Fans</span>
                                </div>
                                <div
                                    className={`w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3 ${
                                        pathname?.startsWith('/creator/subscriptions') ? 'bg-purple-500/20 border border-purple-400/30' : ''
                                    }`}
                                    onClick={() => {
                                        router.push('/creator/subscriptions');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <CreditCard className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Subscriptions</span>
                                </div>
                                <div
                                    className={`w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3 ${
                                        pathname?.startsWith('/creator/agents') ? 'bg-purple-500/20 border border-purple-400/30' : ''
                                    }`}
                                    onClick={() => {
                                        router.push('/creator/agents');
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <UserCheck className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">Agents</span>
                                </div>
                            </div>

                            {/* Wallet Section */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-semibold text-purple-300 flex items-center gap-2">
                                    <Wallet className="h-4 w-4" />
                                    Wallet
                                </h3>
                                {userData?.walletAddress ? (
                                    <div 
                                        className="p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                        onClick={() => {
                                            handleOpenWalletEdit();
                                            setIsMobileMenuOpen(false);
                                        }}
                                    >
                                        <Wallet className="h-4 w-4 text-purple-300 flex-shrink-0" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs text-gray-400">Connected</p>
                                            <p className="text-sm text-white font-mono truncate">{truncateAddress(userData.walletAddress)}</p>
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
                                                <ExternalLink className="h-4 w-4 text-purple-300 flex-shrink-0" />
                                                <span className="text-sm text-white flex-1">Open in Phantom App</span>
                                            </div>
                                        ) : (
                                            // Desktop: Show regular Connect Wallet button
                                            <div
                                                className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                                onClick={() => {
                                                    handleOpenWalletEdit();
                                                    setIsMobileMenuOpen(false);
                                                }}
                                            >
                                                <Wallet className="h-4 w-4 text-purple-300 flex-shrink-0" />
                                                <span className="text-sm text-white flex-1">Connect Wallet</span>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* Notifications Section */}
                            <div className="space-y-3">
                                <h3 className="text-sm font-semibold text-purple-300 flex items-center gap-2">
                                    <Bell className="h-4 w-4" />
                                    Notifications
                                    {notifications > 0 && (
                                        <Badge className="ml-2 h-5 w-5 bg-gradient-to-r from-pink-500 to-red-500 text-xs flex items-center justify-center">
                                            {notifications}
                                        </Badge>
                                    )}
                                </h3>
                                <div
                                    className="w-full p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        setShowNotifications(true);
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Bell className="h-4 w-4 text-purple-300" />
                                    <span className="text-sm text-white">View Notifications</span>
                                </div>
                            </div>

                            {/* Profile Section */}
                            <div className="space-y-3 pt-4 border-t border-white/10">
                                <div 
                                    className="p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors flex items-center gap-3"
                                    onClick={() => {
                                        setProfileDialogOpen(true);
                                        setIsMobileMenuOpen(false);
                                    }}
                                >
                                    <Avatar className="w-10 h-10 border-2 border-purple-500/50 flex-shrink-0">
                                        <AvatarImage src={user.profileImage || undefined} />
                                        <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1">
                                        <p className="text-sm text-white font-medium">{user.name}</p>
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

            <main className="container mx-auto px-2 py-8 pb-20 md:pb-8 md:pt-[150px]">{children}</main>

            {/* Mobile Bottom Navigation */}
            <CreatorMobileBottomNav />

            <SiteFooter isLoggedIn={true} />

            <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
                <DialogContent className="bg-black/90 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-6 sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-semibold text-white">
                            Edit Profile
                        </DialogTitle>
                        <DialogDescription className="text-sm text-gray-400">
                            Update your profile information
                        </DialogDescription>
                    </DialogHeader>
                    {userData && (
                        <ProfileEditForm
                            initialUser={userData}
                            onSuccess={() => {
                                refetchUser();
                                setProfileDialogOpen(false);
                            }}
                            onCancel={() => setProfileDialogOpen(false)}
                        />
                    )}
                </DialogContent>
            </Dialog>

            {/* Backdrop for notification panel */}
            {showNotifications && (
                <div 
                    className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
                    onClick={() => setShowNotifications(false)}
                />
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
                        <span>Agent Notifications</span>
                        {notifications > 0 && (
                            <button 
                                onClick={handleMarkAllAsRead}
                                className="text-xs text-purple-200 hover:text-white"
                            >
                                Mark all read
                            </button>
                        )}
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
                                const userName = notif.userName || 'Agent';
                                const message = notif.message || '';
                                const title = notif.title || '';
                                const timeAgo = notif.timeAgo || '';
                                const profileUrl = notif.profileUrl ? getImageUrl(notif.profileUrl) : '';
                                const isUnread = !notif.isRead;

                                return (
                                    <NotificationItem
                                        key={notif.id || idx}
                                        notification={notif}
                                        userName={userName}
                                        message={message}
                                        title={title}
                                        timeAgo={timeAgo}
                                        profileUrl={profileUrl}
                                        isUnread={isUnread}
                                        onMarkAsRead={handleMarkAsRead}
                                        router={router}
                                        pathname={pathname}
                                        onClose={() => setShowNotifications(false)}
                                    />
                                );
                            })
                        )}
                    </div>
                    {notificationsList.length > 0 && (
                        <div className="border-t border-white/10 px-6 py-3 text-center text-sm font-semibold text-purple-200 hover:text-white cursor-pointer">
                            View All Notifications
                        </div>
                    )}
                </motion.div>
            )}

            {/* Subscription Tier Popup - Mesmerizing Modal */}
            <Dialog 
                open={showTierPopup} 
                onOpenChange={(open) => {
                    setShowTierPopup(open);
                    // If closing the dialog (not opening), mark as dismissed
                    if (!open) {
                        handleDismissTierPopup();
                    }
                }}
            >
                <DialogContent 
                    className="bg-gradient-to-br from-slate-900/95 via-purple-900/40 to-slate-900/95 backdrop-blur-2xl border border-purple-500/20 text-white shadow-2xl shadow-purple-500/20 rounded-3xl p-0 overflow-hidden max-w-lg sm:max-w-lg"
                    aria-labelledby="tier-popup-title"
                    aria-describedby="tier-popup-description"
                >
                    {/* Animated Background Glow */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5 }}
                        className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-pink-600/20 to-purple-600/20 rounded-3xl blur-2xl"
                    />
                    
                    {/* Animated Orb Effects */}
                    <motion.div
                        animate={{
                            scale: [1, 1.2, 1],
                            opacity: [0.3, 0.5, 0.3],
                        }}
                        transition={{
                            duration: 4,
                            repeat: Infinity,
                            ease: "easeInOut",
                        }}
                        className="absolute top-0 right-0 w-32 h-32 bg-purple-500/30 rounded-full blur-3xl"
                    />
                    <motion.div
                        animate={{
                            scale: [1, 1.3, 1],
                            opacity: [0.2, 0.4, 0.2],
                        }}
                        transition={{
                            duration: 5,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay: 1,
                        }}
                        className="absolute bottom-0 left-0 w-40 h-40 bg-pink-500/30 rounded-full blur-3xl"
                    />

                    {/* Close Button */}
                    <button
                        onClick={handleDismissTierPopup}
                        className="absolute right-4 top-4 z-20 rounded-full p-2 text-white/60 hover:text-white hover:bg-white/10 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-slate-900 backdrop-blur-sm"
                        aria-label="Close dialog"
                    >
                        <X className="h-5 w-5" />
                    </button>

                    <div className="relative z-10">
                        <DialogHeader className="px-6 pt-8 pb-4">
                            <motion.div 
                                initial={{ scale: 0, rotate: -180 }}
                                animate={{ scale: 1, rotate: 0 }}
                                transition={{ 
                                    type: "spring", 
                                    stiffness: 200, 
                                    damping: 15,
                                    duration: 0.6 
                                }}
                                className="flex items-center justify-center mb-4"
                            >
                                <div className="relative">
                                    <motion.div
                                        animate={{
                                            rotate: 360,
                                        }}
                                        transition={{
                                            duration: 20,
                                            repeat: Infinity,
                                            ease: "linear",
                                        }}
                                        className="absolute inset-0 w-24 h-24 rounded-full border-2 border-purple-500/30 border-t-purple-500/60"
                                    />
                                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-purple-600 flex items-center justify-center shadow-2xl shadow-purple-500/50 relative overflow-hidden">
                                        <motion.div
                                            animate={{
                                                scale: [1, 1.1, 1],
                                            }}
                                            transition={{
                                                duration: 2,
                                                repeat: Infinity,
                                                ease: "easeInOut",
                                            }}
                                            className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent"
                                        />
                                        <CreditCard className="h-12 w-12 text-white relative z-10 drop-shadow-lg" />
                                    </div>
                                </div>
                            </motion.div>
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                            >
                                <DialogTitle 
                                    id="tier-popup-title"
                                    className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent text-center mb-2"
                                >
                                    No subscription tiers found!
                                </DialogTitle>
                            </motion.div>
                        </DialogHeader>
                        
                        <div className="px-6 pb-6 space-y-5">
                            <motion.p 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.4 }}
                                id="tier-popup-description"
                                className="text-white/80 text-center text-base sm:text-lg leading-relaxed font-medium"
                            >
                                Set up tiers to start earning 💰
                            </motion.p>
                            
                            <motion.div 
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5, type: "spring", stiffness: 100 }}
                                className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-purple-500/10 backdrop-blur-sm p-5 shadow-lg shadow-purple-500/10"
                            >
                                {/* Animated background pattern */}
                                <motion.div
                                    animate={{
                                        backgroundPosition: ["0% 0%", "100% 100%"],
                                    }}
                                    transition={{
                                        duration: 10,
                                        repeat: Infinity,
                                        repeatType: "reverse",
                                        ease: "linear",
                                    }}
                                    className="absolute inset-0 opacity-10"
                                    style={{
                                        backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
                                        backgroundSize: "20px 20px",
                                    }}
                                />
                                <div className="relative flex items-start gap-4">
                                    <motion.div 
                                        animate={{
                                            rotate: [0, 360],
                                        }}
                                        transition={{
                                            duration: 20,
                                            repeat: Infinity,
                                            ease: "linear",
                                        }}
                                        className="rounded-full bg-gradient-to-br from-purple-500/30 to-pink-500/30 p-3 shrink-0 backdrop-blur-sm border border-purple-400/30"
                                    >
                                        <Sparkles className="h-6 w-6 text-purple-300" />
                                    </motion.div>
                                    <div className="space-y-3 flex-1">
                                        <p className="text-white font-semibold text-sm sm:text-base">
                                            Why create subscription tiers?
                                        </p>
                                        <ul className="text-white/70 text-xs sm:text-sm space-y-2 list-none">
                                            <motion.li 
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.6 }}
                                                className="flex items-start gap-3"
                                            >
                                                <span className="text-purple-400 mt-1 text-lg">✨</span>
                                                <span>Set different price points for your content</span>
                                            </motion.li>
                                            <motion.li 
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.7 }}
                                                className="flex items-start gap-3"
                                            >
                                                <span className="text-pink-400 mt-1 text-lg">💎</span>
                                                <span>Offer exclusive benefits to subscribers</span>
                                            </motion.li>
                                            <motion.li 
                                                initial={{ opacity: 0, x: -10 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.8 }}
                                                className="flex items-start gap-3"
                                            >
                                                <span className="text-purple-400 mt-1 text-lg">🚀</span>
                                                <span>Start monetizing your audience</span>
                                            </motion.li>
                                        </ul>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                        
                        <DialogFooter className="px-6 pb-6 pt-4 border-t border-white/10 gap-3 flex-col sm:flex-row relative z-10">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.9 }}
                                className="w-full sm:w-auto sm:flex-1"
                            >
                                <Button
                                    variant="outline"
                                    onClick={handleDismissTierPopup}
                                    className="w-full bg-white/5 border-white/20 text-white hover:bg-white/10 hover:border-white/30 h-12 rounded-xl font-semibold transition-all duration-200 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-slate-900"
                                    aria-label="Dismiss and continue later"
                                >
                                    Maybe Later
                                </Button>
                            </motion.div>
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 1 }}
                                className="w-full sm:w-auto sm:flex-1"
                            >
                                <Button
                                    onClick={handleRedirectToSubscriptions}
                                    className="w-full bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 hover:from-purple-700 hover:via-pink-700 hover:to-purple-700 text-white h-12 rounded-xl font-semibold shadow-lg shadow-purple-500/50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-slate-900 relative overflow-hidden group"
                                    aria-label="Go to subscriptions page to create tiers"
                                >
                                    <motion.div
                                        animate={{
                                            x: ["-100%", "100%"],
                                        }}
                                        transition={{
                                            duration: 2,
                                            repeat: Infinity,
                                            ease: "linear",
                                        }}
                                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                                    />
                                    <span className="relative z-10 flex items-center justify-center">
                                        Add Tiers Now
                                        <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                    </span>
                                </Button>
                            </motion.div>
                        </DialogFooter>
                    </div>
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
                        className="fixed right-4 md:right-6 top-20 z-50 w-[200px] rounded-xl border border-white/15 bg-[#1a2e35] text-white shadow-[0_20px_50px_rgba(15,15,40,0.45)]"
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

            {/* Wallet Address Edit Dialog */}
            {showWalletEditDialog && (
                <>
                    {/* Enhanced Backdrop */}
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/60 backdrop-blur-md z-40"
                        onClick={() => {
                            setShowWalletEditDialog(false);
                            setWalletAddressInput("");
                            setPasswordInput("");
                            setShowPassword(false);
                        }}
                    />
                    
                    {/* Enhanced Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className="fixed left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-8 lg:right-16 top-20 md:top-24 z-50 w-[calc(100%-2rem)] md:w-full max-w-md rounded-3xl border border-white/20 bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-2xl shadow-2xl shadow-purple-500/20 overflow-hidden"
                    >
                        {/* Animated gradient background */}
                        <div className="absolute inset-0 opacity-30">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500 rounded-full blur-3xl animate-pulse" />
                            <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
                        </div>
                        
                        {/* Shine effect */}
                        <motion.div
                            animate={{
                                x: ["-100%", "100%"],
                            }}
                            transition={{
                                duration: 3,
                                repeat: Infinity,
                                ease: "linear",
                            }}
                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent"
                        />
                        
                        <div className="relative z-10 p-6 space-y-6">
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/50">
                                        <Wallet className="h-5 w-5 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white">Edit Wallet Address</h3>
                                        <p className="text-xs text-purple-200/70 mt-0.5">Update your Solana wallet address</p>
                                    </div>
                                </div>
                                <button 
                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all duration-200 group"
                                    onClick={() => {
                                        setShowWalletEditDialog(false);
                                        setWalletAddressInput("");
                                        setPasswordInput("");
                                        setShowPassword(false);
                                    }}
                                >
                                    <X className="h-4 w-4 group-hover:rotate-90 transition-transform duration-200" />
                                </button>
                            </div>
                            
                            {/* Public Key Input Section */}
                            <div className="space-y-5">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-purple-200 flex items-center gap-2">
                                        <span>Public Key</span>
                                        <span className="text-xs text-purple-300/60 font-normal">(Solana Address)</span>
                                    </label>
                                    <div className="relative group">
                                        <Input
                                            type="text"
                                            placeholder="Enter Solana public key..."
                                            value={walletAddressInput}
                                            onChange={(e) => setWalletAddressInput(e.target.value)}
                                            className="font-mono text-sm bg-white/5 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200"
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" && passwordInput.trim()) {
                                                    handleWalletAddressEdit();
                                                }
                                            }}
                                        />
                                        {/* Input glow effect */}
                                        <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
                                    </div>
                                    <p className="text-xs text-gray-400 flex items-center gap-1">
                                        <span>Enter a valid Solana wallet address (32-44 characters)</span>
                                    </p>
                                </div>
                                
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-purple-200">Password</label>
                                    <div className="relative group">
                                        <Input
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Enter your password to confirm"
                                            value={passwordInput}
                                            onChange={(e) => setPasswordInput(e.target.value)}
                                            className="pr-12 bg-white/5 border-white/20 text-white placeholder:text-gray-500 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 focus:bg-white/10 transition-all duration-200"
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" && walletAddressInput.trim() && passwordInput.trim()) {
                                                    handleWalletAddressEdit();
                                                }
                                            }}
                                        />
                                        {/* Password visibility toggle */}
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-300 transition-colors p-1 rounded hover:bg-white/10"
                                        >
                                            {showPassword ? (
                                                <EyeOff className="h-4 w-4" />
                                            ) : (
                                                <Eye className="h-4 w-4" />
                                            )}
                                        </button>
                                        {/* Input glow effect */}
                                        <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-purple-500/20 to-pink-500/20 opacity-0 group-focus-within:opacity-100 blur-xl -z-10 transition-opacity duration-300" />
                                    </div>
                                </div>
                                
                                {/* Action Buttons */}
                                <div className="flex gap-3 pt-2">
                                    <button
                                        onClick={() => {
                                            setShowWalletEditDialog(false);
                                            setWalletAddressInput("");
                                            setPasswordInput("");
                                            setShowPassword(false);
                                        }}
                                        className="flex-1 px-4 py-3 border border-white/20 text-white rounded-xl hover:bg-white/10 hover:border-white/30 transition-all duration-200 font-medium"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleWalletAddressEdit}
                                        disabled={isValidatingWallet || !walletAddressInput.trim() || !passwordInput.trim()}
                                        className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 text-white rounded-xl hover:from-purple-500 hover:via-pink-500 hover:to-purple-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 relative overflow-hidden group"
                                    >
                                        {/* Shimmer effect */}
                                        <motion.div
                                            animate={{
                                                x: ["-100%", "100%"],
                                            }}
                                            transition={{
                                                duration: 2,
                                                repeat: Infinity,
                                                ease: "linear",
                                            }}
                                            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                                        />
                                        <span className="relative z-10 flex items-center justify-center gap-2">
                                            {isValidatingWallet ? (
                                                <>
                                                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                    Updating...
                                                </>
                                            ) : (
                                                <>
                                                    Update
                                                    <motion.div
                                                        animate={{ x: [0, 4, 0] }}
                                                        transition={{ duration: 1.5, repeat: Infinity }}
                                                    >
                                                        <ArrowRight className="h-4 w-4" />
                                                    </motion.div>
                                                </>
                                            )}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}

        </div>
    );
}

