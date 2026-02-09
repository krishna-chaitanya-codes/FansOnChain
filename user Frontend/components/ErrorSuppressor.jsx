"use client";

import { useEffect } from 'react';

/**
 * Suppresses non-critical removeChild errors from Google Translate
 * These errors occur when Google Translate manipulates the DOM
 * and React tries to clean up nodes that have already been moved.
 * They don't affect functionality and can be safely ignored.
 */
export default function ErrorSuppressor() {
  useEffect(() => {
    // Store original error handlers
    const originalError = console.error;
    const originalWarn = console.warn;

    // Helper function to check if error is Google Translate related
    const isTranslateError = (error) => {
      if (!error) return false;
      
      const errorMessage = error?.message || error?.toString() || '';
      const errorName = error?.name || '';
      const errorStack = error?.stack || '';
      
      return (
        errorMessage.includes('removeChild') ||
        errorMessage.includes('NotFoundError') ||
        errorMessage.includes('Failed to execute \'removeChild\'') ||
        errorName === 'NotFoundError' ||
        errorStack.includes('removeChild')
      );
    };

    // Override console.error to filter out removeChild errors
    console.error = (...args) => {
      const errorMessage = args[0]?.toString() || '';
      const errorObj = args[0];
      
      // Suppress removeChild errors from Google Translate DOM manipulation
      if (
        errorMessage.includes('removeChild') ||
        errorMessage.includes('NotFoundError') ||
        isTranslateError(errorObj)
      ) {
        // Silently ignore - these are non-critical
        return;
      }
      // Log all other errors normally
      originalError.apply(console, args);
    };

    // Patch Node.removeChild to handle cases where node is not a child
    // Only patch if Google Translate is active to reduce overhead
    const originalRemoveChild = Node.prototype.removeChild;
    let isGoogleTranslateActive = false;
    
    // Check if Google Translate is active
    const checkGoogleTranslate = () => {
      return !!(
        document.querySelector('.goog-te-banner-frame') ||
        document.querySelector('.goog-te-combo') ||
        window.google?.translate
      );
    };
    
    isGoogleTranslateActive = checkGoogleTranslate();
    
    // Re-check periodically (every 5 seconds) in case Google Translate loads later
    const translateCheckInterval = setInterval(() => {
      isGoogleTranslateActive = checkGoogleTranslate();
    }, 5000);
    
    Node.prototype.removeChild = function(child) {
      // Only apply patching if Google Translate is active
      if (!isGoogleTranslateActive) {
        return originalRemoveChild.call(this, child);
      }
      
      try {
        // Fast path: check if child is actually a child of this node
        if (child && child.parentNode === this) {
          return originalRemoveChild.call(this, child);
        } else if (child && child.parentNode) {
          // If child has a different parent, remove from that parent instead
          return originalRemoveChild.call(child.parentNode, child);
        } else if (child) {
          // Child exists but has no parent (already removed by Google Translate)
          // Silently return the child node
          return child;
        }
        return originalRemoveChild.call(this, child);
      } catch (error) {
        // If it's a NotFoundError, silently handle it
        if (error.name === 'NotFoundError' || error.message?.includes('removeChild')) {
          return child;
        }
        // Re-throw other errors
        throw error;
      }
    };

    // Also catch unhandled errors
    const handleError = (event) => {
      if (
        isTranslateError(event.error) ||
        isTranslateError({ message: event.message })
      ) {
        // Prevent these errors from being logged
        event.preventDefault();
        event.stopPropagation();
        return false;
      }
    };

    // Catch unhandled promise rejections
    const handleUnhandledRejection = (event) => {
      if (isTranslateError(event.reason)) {
        event.preventDefault();
        return false;
      }
    };

    window.addEventListener('error', handleError, true);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    // Cleanup
    return () => {
      console.error = originalError;
      console.warn = originalWarn;
      Node.prototype.removeChild = originalRemoveChild;
      window.removeEventListener('error', handleError, true);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      if (translateCheckInterval) {
        clearInterval(translateCheckInterval);
      }
    };
  }, []);

  return null; // This component doesn't render anything
}

