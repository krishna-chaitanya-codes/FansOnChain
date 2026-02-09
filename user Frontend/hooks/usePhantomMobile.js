"use client";

import { useState, useEffect, useCallback } from "react";
import { saveRedirectState, isReturningFromPhantom, clearRedirectState } from "@/lib/utils/walletStorage";

/**
 * Hook to detect mobile/iPad devices and Phantom browser environment
 * Returns device type and Phantom detection status
 * Handles redirect state preservation and restoration
 */
export function usePhantomMobile() {
  const [isMobile, setIsMobile] = useState(false);
  const [isInPhantomBrowser, setIsInPhantomBrowser] = useState(false);
  const [provider, setProvider] = useState(null);
  const [isReturning, setIsReturning] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Detect if mobile device (including iPad)
    const mobileCheck = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
    setIsMobile(mobileCheck);

    // Check if Phantom provider is available (in Phantom in-app browser)
    if (window.phantom?.solana?.isPhantom) {
      setProvider(window.phantom.solana);
      setIsInPhantomBrowser(true);
    }

    // Check if we're returning from Phantom redirect
    const returning = isReturningFromPhantom();
    setIsReturning(returning);

    // Clear redirect state after a short delay (to allow components to check it)
    if (returning) {
      setTimeout(() => {
        clearRedirectState();
      }, 2000);
    }
  }, []);

  /**
   * Open current URL in Phantom mobile app
   * Saves redirect state before redirecting
   */
  const openInPhantomApp = useCallback(() => {
    if (typeof window === "undefined") return;

    const currentUrl = window.location.href;

    // Save redirect state before redirecting
    saveRedirectState(currentUrl);

    // Phantom universal link format
    const phantomUrl = `https://phantom.app/ul/browse/${encodeURIComponent(
      currentUrl
    )}?ref=${encodeURIComponent(currentUrl)}`;

    // Use location.replace to avoid adding to history
    // This helps preserve the session better
    window.location.replace(phantomUrl);

    // Fallback: Detect if app didn't open (app not installed)
    setTimeout(() => {
      if (document.visibilityState === "visible") {
        const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
        const storeUrl = isIOS
          ? "https://apps.apple.com/app/phantom-solana-wallet/id1598432977"
          : "https://play.google.com/store/apps/details?id=app.phantom";

        if (confirm("Phantom app not detected. Download from app store?")) {
          window.location.href = storeUrl;
        }
      }
    }, 2500);
  }, []);

  return {
    isMobile,
    isInPhantomBrowser,
    provider,
    openInPhantomApp,
    isReturningFromPhantom: isReturning,
  };
}

