"use client";

import React from 'react';
import { cookieUtils } from '@/lib/cookies';

/**
 * Error Boundary specifically for Google Translate DOM manipulation errors
 * These errors occur when Google Translate moves/removes DOM nodes
 * while React is trying to update them.
 * 
 * For non-Google Translate errors, automatically logs out the user.
 */
class GoogleTranslateErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
    this.hasLoggedOut = false; // Prevent multiple logout attempts
  }

  static getDerivedStateFromError(error) {
    // Check if this is a Google Translate related DOM error
    const isTranslateError = 
      error?.message?.includes('removeChild') ||
      error?.message?.includes('NotFoundError') ||
      error?.name === 'NotFoundError' ||
      (error?.stack && error.stack.includes('removeChild'));

    // Check if this is a WalletStandardError (wallet handle invalid/unregistered)
    const isWalletStandardError = 
      error?.name === 'WalletStandardError' ||
      error?.message?.includes('No underlying Wallet Standard wallet') ||
      error?.message?.includes('wallet associated with the handle has been unregistered');

    if (isTranslateError || isWalletStandardError) {
      // Silently handle these errors - they don't affect functionality
      return { hasError: false, error: null };
    }

    // For other errors, let them propagate or handle normally
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Check if this is a Google Translate related DOM error
    const isTranslateError = 
      error?.message?.includes('removeChild') ||
      error?.message?.includes('NotFoundError') ||
      error?.name === 'NotFoundError' ||
      (error?.stack && error.stack.includes('removeChild'));

    // Check if this is a WalletStandardError (wallet handle invalid/unregistered)
    const isWalletStandardError = 
      error?.name === 'WalletStandardError' ||
      error?.message?.includes('No underlying Wallet Standard wallet') ||
      error?.message?.includes('wallet associated with the handle has been unregistered');

    if (isTranslateError) {
      // Silently ignore - these are non-critical DOM manipulation conflicts
      console.debug('Google Translate DOM manipulation conflict (non-critical):', error);
      return;
    }

    if (isWalletStandardError) {
      // Silently ignore - wallet handle is invalid/unregistered, but this is non-critical
      console.debug('Wallet Standard error (wallet may be unregistered, non-critical):', error);
      return;
    }

    // Log other errors normally
    console.error('Error caught by boundary:', error, errorInfo);

    // Automatically logout user on error (only once)
    if (!this.hasLoggedOut && typeof window !== 'undefined') {
      this.hasLoggedOut = true;
      
      // Clear authentication cookies
      cookieUtils.clearAll();
      
      // Clear sessionStorage
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.clear();
      }
      
      // Redirect to sign-in page
      setTimeout(() => {
        window.location.href = '/sign-in';
      }, 100);
    }
  }

  render() {
    // If it's a Google Translate error, just render children normally
    if (this.state.hasError && !this.state.error) {
      return this.props.children;
    }

    // If it's a real error, don't show error UI - logout is happening
    if (this.state.hasError) {
      // Show minimal loading state while logout is in progress
      return this.props.fallback || (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-white/60">Logging out...</p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default GoogleTranslateErrorBoundary;

