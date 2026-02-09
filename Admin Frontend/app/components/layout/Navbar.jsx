'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { ThemeSwitcher, FontSwitcher } from '../widgets';
import { MdLogout, MdPerson, MdSettings, MdFavorite, MdContentCopy, MdEdit, MdVisibility, MdVisibilityOff, MdLock } from 'react-icons/md';
import { clearAuth, getUserRole, api } from '@/app/api';
import NotificationBell from './NotificationBell';
import { useAlert } from '@/app/contexts/AlertContext';

export default function Navbar({ toggleSidebar }) {
  const pathname = usePathname();
  const router = useRouter();
  const { showSuccess, showError, showWarning } = useAlert();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [showEditWalletModal, setShowEditWalletModal] = useState(false);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [userName, setUserName] = useState(null);
  const [userEmail, setUserEmail] = useState(null);
  const [originalWalletAddress, setOriginalWalletAddress] = useState('');

  // Helper function to decode JWT token
  const decodeToken = (token) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch (error) {
      console.error('Error decoding token:', error);
      return null;
    }
  };

  // Fetch wallet address for admin and agent users
  useEffect(() => {
    const fetchUserWalletAddress = async () => {
      const role = getUserRole();
      if ((role?.toLowerCase() === 'admin' || role?.toLowerCase() === 'agent' || role === 'Admin' || role === 'Agent') && typeof window !== 'undefined') {
        try {
          const userData = await api.getCurrentUser();
          if (userData?.walletAddress) {
            setWalletAddress(userData.walletAddress);
            sessionStorage.setItem('walletAddress', userData.walletAddress);
          }
        } catch (error) {
          console.error('Error fetching user wallet address:', error);
        }
      }
    };
    
    fetchUserWalletAddress();
  }, []);

  // Get user role, wallet address, and user info
  useEffect(() => {
    const role = getUserRole();
    setUserRole(role);
    
    const storedWallet = typeof window !== 'undefined' ? sessionStorage.getItem('walletAddress') : null;
    if (storedWallet) {
      setWalletAddress(storedWallet);
    }

    // Get user information from sessionStorage or token
    if (typeof window !== 'undefined') {
      const email = sessionStorage.getItem('userEmail') || '';
      let storedUserName = sessionStorage.getItem('userName') || 
                          sessionStorage.getItem('username') ||
                          sessionStorage.getItem('firstName') ||
                          null;
      
      setUserEmail(email);
      
      // If no stored user name, try to get it from the JWT token
      if (!storedUserName) {
        const token = sessionStorage.getItem('token');
        if (token) {
          const decoded = decodeToken(token);
          if (decoded) {
            // Try to get name from token (check multiple possible fields)
            if (decoded.firstName && decoded.lastName) {
              storedUserName = `${decoded.firstName} ${decoded.lastName}`;
            } else if (decoded.name) {
              storedUserName = decoded.name;
            } else if (decoded.username) {
              storedUserName = decoded.username;
            } else if (decoded.userName) {
              storedUserName = decoded.userName;
            } else if (decoded.email) {
              // Use email as fallback
              const emailName = decoded.email.split('@')[0];
              storedUserName = emailName
                .replace(/[._]/g, ' ')
                .split(' ')
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
            }
          }
        }
      }
      
      // If we have a stored user name, use it
      if (storedUserName) {
        setUserName(storedUserName);
      } else if (email) {
        // Extract a friendly name from email (part before @)
        const emailName = email.split('@')[0];
        // Capitalize first letter and replace dots/underscores with spaces
        const friendlyName = emailName
          .replace(/[._]/g, ' ')
          .split(' ')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
        setUserName(friendlyName);
      } else {
        setUserName('User');
      }
    }
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showUserMenu && !e.target.closest('.user-menu-container')) {
        setShowUserMenu(false);
      }
      if (showEditWalletModal && !e.target.closest('.wallet-modal-container')) {
        setShowEditWalletModal(false);
      }
      if (showWalletModal && !e.target.closest('.wallet-selection-modal-container')) {
        setShowWalletModal(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showUserMenu, showEditWalletModal, showWalletModal]);

  // Copy wallet address to clipboard
  const handleCopyWallet = () => {
    if (walletAddress) {
      navigator.clipboard.writeText(walletAddress);
      showSuccess('Copied!', 'Wallet address copied to clipboard');
    }
  };

  // Reset modal state when closing (without saving)
  const handleCloseModal = (shouldRestore = true) => {
    setShowEditWalletModal(false);
    setPassword('');
    setShowPassword(false);
    setIsUpdating(false);
    // Restore original wallet address if modal was canceled (not saved)
    if (shouldRestore && originalWalletAddress !== walletAddress) {
      setWalletAddress(originalWalletAddress);
    }
  };

  // Handle opening edit wallet modal
  const handleOpenEditWalletModal = () => {
    setOriginalWalletAddress(walletAddress);
    setShowEditWalletModal(true);
  };

  // Helper function to detect ALL available Solana wallets
  const getAvailableSolanaWallets = () => {
    if (typeof window === 'undefined') return [];
    
    const wallets = [];
    
    // Check for Phantom (most popular)
    if (window.solana && window.solana.isPhantom) {
      wallets.push({ 
        provider: window.solana, 
        name: 'Phantom',
        icon: '👻',
        url: 'https://phantom.app/'
      });
    }
    
    // Check for Solflare
    if (window.solflare) {
      wallets.push({ 
        provider: window.solflare, 
        name: 'Solflare',
        icon: '🔥',
        url: 'https://solflare.com/'
      });
    }
    
    // Check for Backpack
    if (window.backpack) {
      wallets.push({ 
        provider: window.backpack, 
        name: 'Backpack',
        icon: '🎒',
        url: 'https://www.backpack.app/'
      });
    }
    
    // Check for generic Solana wallet adapter (only if not Phantom)
    if (window.solana && !window.solana.isPhantom) {
      wallets.push({ 
        provider: window.solana, 
        name: 'Solana Wallet',
        icon: '💼',
        url: ''
      });
    }
    
    return wallets;
  };

  // Helper function to get first available wallet (for backward compatibility)
  const getSolanaWallet = () => {
    const wallets = getAvailableSolanaWallets();
    return wallets.length > 0 ? wallets[0] : null;
  };

  // Handle wallet connection button click - show modal
  const handleConnectWalletClick = () => {
    const availableWallets = getAvailableSolanaWallets();
    
    if (availableWallets.length === 0) {
      showWarning('Solana Wallet Not Found', 'Please install a Solana wallet extension (Phantom, Solflare, or Backpack) to continue.');
      return;
    }
    
    // If only one wallet, connect directly
    if (availableWallets.length === 1) {
      handleConnectToWallet(availableWallets[0]);
      return;
    }
    
    // Show modal with wallet options
    setShowWalletModal(true);
  };

  // Handle connecting to a specific wallet
  const handleConnectToWallet = async (wallet) => {
    try {
      setIsConnecting(true);
      setShowWalletModal(false);

      // Connect to Solana wallet
      // Standard Solana wallet adapter API
      const response = await wallet.provider.connect();
      
      // Get the public key from response or provider
      const publicKey = response?.publicKey || wallet.provider.publicKey;
      
      if (publicKey) {
        const address = publicKey.toString();
        setWalletAddress(address);
        
        // Store wallet address in sessionStorage
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('walletAddress', address);
          sessionStorage.setItem('walletName', wallet.name);
        }
        
        showSuccess('Wallet Connected', `Successfully connected ${wallet.name} wallet: ${address.substring(0, 6)}...${address.substring(address.length - 4)}`);
        // Don't close modal, let user confirm with password
      } else {
        throw new Error('No wallet account found');
      }
    } catch (error) {
      console.error('Wallet connection error:', error);
      
      if (error.code === 4001 || error.message?.includes('User rejected')) {
        showWarning('Connection Rejected', 'Please connect your wallet to continue.');
      } else {
        showError('Connection Failed', error.message || 'Failed to connect wallet. Please try again.');
      }
    } finally {
      setIsConnecting(false);
    }
  };

  // Format wallet address for display (truncate)
  const formatWalletAddress = (address) => {
    if (!address) return '';
    if (address.length <= 10) return address;
    return `${address.substring(0, 4)}...${address.substring(address.length - 4)}`;
  };

  // Get page title based on current route
  const getPageTitle = () => {
    if (pathname === '/dashboard') return 'Dashboard';
    return 'Dashboard';
  };

  const handleLogout = () => {
    clearAuth(); // Removes token, userRole, and LoginType
    router.push('/');
  };

  return (
    <header className="h-16 bg-white rounded-lg shadow-sm z-30">
      <div className="h-full px-6 flex items-center justify-between">
        {/* Left Section - Page Title */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Button */}
          <button
            onClick={toggleSidebar}
            className="lg:hidden text-zinc-600 hover:text-zinc-900 transition-colors"
            aria-label="Toggle sidebar"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          {/* Page Title */}
          <h1 className="text-xl font-bold text-zinc-900">
            {getPageTitle()}
          </h1>
        </div>

        {/* Right Section - Actions & Profile */}
        <div className="flex items-center gap-2">
          {/* Wallet Address Display - For agents and admins */}
          {((userRole?.toLowerCase() === 'agent' || userRole === 'Agent') || (userRole?.toLowerCase() === 'admin' || userRole === 'Admin')) && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-white">
              <svg 
                className="w-4 h-4" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
                style={{ color: 'var(--theme-primary)' }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {walletAddress ? (
                <>
                  <span className="text-sm font-medium text-zinc-700 font-mono">
                    {formatWalletAddress(walletAddress)}
                  </span>
                  <button
                    onClick={handleCopyWallet}
                    className="p-1 hover:bg-zinc-100 rounded transition-colors"
                    title="Copy wallet address"
                  >
                    <MdContentCopy className="w-4 h-4 text-zinc-500 hover:text-zinc-700" />
                  </button>
                  <button
                    onClick={handleOpenEditWalletModal}
                    className="p-1 hover:bg-zinc-100 rounded transition-colors"
                    title="Edit wallet address"
                  >
                    <MdEdit className="w-4 h-4 text-zinc-500 hover:text-zinc-700" />
                  </button>
                </>
              ) : null}
            </div>
          )}

          {/* Creator Platform Status */}
          <div 
            className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg border"
            style={{
              backgroundColor: 'rgba(var(--theme-primary-rgb), 0.08)',
              borderColor: 'rgba(var(--theme-primary-rgb), 0.2)'
            }}
          >
            <MdFavorite 
              className="w-4 h-4 animate-pulse"
              style={{ color: 'var(--theme-primary)' }}
            />
            <span className="text-xs font-medium" style={{ color: 'var(--theme-dark)' }}>
              Creators Live ❤️
            </span>
          </div>

          {/* Notifications */}
          <NotificationBell />

          {/* Font Switcher */}
          <FontSwitcher />

          {/* Theme Switcher */}
          <ThemeSwitcher />

          {/* Profile Avatar with Dropdown */}
          <div className="relative ml-2 user-menu-container">
            <button 
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1 hover:bg-zinc-50 rounded-lg transition-colors"
              aria-label="User profile"
            >
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-md hover:shadow-lg transition-shadow"
                style={{
                  background: 'linear-gradient(135deg, var(--theme-primary) 0%, var(--theme-secondary) 100%)'
                }}
              >
                {(userName || userEmail || 'U').charAt(0).toUpperCase()}
              </div>
            </button>

            {/* Dropdown Menu */}
            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-zinc-200 overflow-hidden z-50">
                {/* User Info */}
                <div 
                  className="px-4 py-3 border-b border-zinc-200"
                  style={{
                    background: 'linear-gradient(135deg, rgba(var(--theme-primary-rgb), 0.08) 0%, rgba(var(--theme-primary-rgb), 0.12) 100%)'
                  }}
                >
                  <p className="text-sm font-semibold text-zinc-900">Signed in as</p>
                  <p className="text-sm font-medium text-zinc-900 truncate">{userName || 'User'}</p>
                  {userEmail && (
                    <p className="text-xs text-zinc-500 truncate mt-0.5">{userEmail}</p>
                  )}
                </div>

                {/* Menu Items */}
                <div className="py-2">
                  <button
                    onClick={() => {
                      router.push('/features/settings');
                      setShowUserMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    <MdPerson className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
                    <span>Profile</span>
                  </button>

                  <button
                    onClick={() => {
                      router.push('/features/settings');
                      setShowUserMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    <MdSettings className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
                    <span>Settings</span>
                  </button>

                  <hr className="my-2 border-zinc-200" />

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <MdLogout className="w-5 h-5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Wallet Address Modal */}
      {showEditWalletModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 backdrop-blur-md" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
          <div 
            className="wallet-modal-container rounded-2xl shadow-2xl p-6 w-full max-w-md relative border"
            style={{
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.95) 0%, rgba(124, 58, 237, 0.95) 100%)',
              borderColor: 'rgba(255, 255, 255, 0.2)',
            }}
          >
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
              disabled={isUpdating}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <svg 
                  className="w-6 h-6 text-white" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white">Edit Wallet Address</h2>
            </div>

            <p className="text-sm text-white/80 mb-6">
              Update your Solana wallet address
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Public Key (Solana Address)
                </label>
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder="Enter Solana wallet address"
                  className="w-full px-4 py-3 bg-white/90 border-2 border-white/30 rounded-lg focus:outline-none focus:ring-2 focus:border-white/50 transition-all text-zinc-900 font-mono text-sm"
                  style={{
                    focusRingColor: 'rgba(255, 255, 255, 0.5)'
                  }}
                />
                <p className="text-xs text-white/70 mt-1">
                  Enter a valid Solana wallet address (32-44 characters)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2">
                    <MdLock className="w-5 h-5 text-zinc-500" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password to confirm"
                    className="w-full pl-12 pr-12 py-3 bg-white/90 border-2 border-white/30 rounded-lg focus:outline-none focus:ring-2 focus:border-white/50 transition-all text-zinc-900"
                    style={{
                      focusRingColor: 'rgba(255, 255, 255, 0.5)'
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setShowPassword((prev) => !prev);
                      return false;
                    }}
                    onMouseUp={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700 transition-colors cursor-pointer z-10 pointer-events-auto"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <MdVisibilityOff className="w-5 h-5 pointer-events-none" />
                    ) : (
                      <MdVisibility className="w-5 h-5 pointer-events-none" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCloseModal}
                className="flex-1 px-4 py-2 border-2 border-white/30 rounded-lg text-white font-semibold hover:bg-white/20 transition-colors disabled:opacity-50"
                disabled={isUpdating}
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!walletAddress) {
                    showWarning('Wallet Required', 'Please enter a wallet address');
                    return;
                  }

                  if (!password) {
                    showWarning('Password Required', 'Please enter your password to confirm');
                    return;
                  }

                  setIsUpdating(true);
                  try {
                    // Call API to verify password and update wallet address
                    const response = await api.updateWalletAddress({
                      walletAddress,
                      password,
                    });
                    
                    // Update state and sessionStorage with new wallet address from response
                    const updatedWalletAddress = response?.walletAddress || walletAddress;
                    setWalletAddress(updatedWalletAddress);
                    if (typeof window !== 'undefined') {
                      sessionStorage.setItem('walletAddress', updatedWalletAddress);
                    }
                    
                    showSuccess('Updated!', 'Wallet address updated successfully');
                    handleCloseModal(false); // Don't restore on successful update
                  } catch (error) {
                    console.error('Update wallet error:', error);
                    const errorMessage = 
                      error?.response?.data?.message ||
                      error?.apiError?.data?.message ||
                      error?.apiError?.message ||
                      error?.response?.data?.error ||
                      error?.message ||
                      'Failed to update wallet address. Please check your password and try again.';
                    showError('Update Failed', errorMessage);
                  } finally {
                    setIsUpdating(false);
                  }
                }}
                disabled={!walletAddress || !password || isUpdating}
                className="flex-1 px-4 py-2 rounded-lg text-white font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed bg-white/20 hover:bg-white/30 border-2 border-white/30"
              >
                {isUpdating ? (
                  <>
                    <svg
                      className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Updating...
                  </>
                ) : (
                  <>
                    Update
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wallet Selection Modal */}
      {showWalletModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 backdrop-blur-md" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
          <div 
            className="wallet-selection-modal-container rounded-2xl shadow-2xl p-6 w-full max-w-md relative border bg-white"
          >
            <button
              onClick={() => setShowWalletModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
              disabled={isConnecting}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center">
                <svg 
                  className="w-6 h-6 text-white" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-900">Select a Wallet</h2>
            </div>

            <p className="text-sm text-gray-600 mb-6">
              Choose a Solana wallet to connect to your account
            </p>

            <div className="space-y-3">
              {getAvailableSolanaWallets().map((wallet, index) => (
                <button
                  key={index}
                  onClick={() => handleConnectToWallet(wallet)}
                  disabled={isConnecting}
                  className="w-full p-4 border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all flex items-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-2xl">
                    {wallet.icon}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-gray-900">{wallet.name}</p>
                    <p className="text-xs text-gray-500">Click to connect</p>
                  </div>
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <p className="text-xs text-blue-800">
                <span className="font-semibold">Don't have a wallet?</span> Install{' '}
                <a href="https://phantom.app/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">
                  Phantom
                </a>
                ,{' '}
                <a href="https://solflare.com/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">
                  Solflare
                </a>
                , or{' '}
                <a href="https://www.backpack.app/" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">
                  Backpack
                </a>
                {' '}to get started.
              </p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

