'use client';

import React, { useState, useEffect } from 'react';
import PaymentVerification from './PaymentVerification';
import toast from 'react-hot-toast';

/**
 * Example component showing how to use PaymentVerification after QR code scanning
 * 
 * This component demonstrates:
 * 1. Getting transaction signature from URL params (after QR scan)
 * 2. Using PaymentVerification component to verify payment
 * 3. Handling success and error callbacks
 */
export default function PaymentVerificationExample({
  creatorId,
  subscriptionTierId,
  contentId,
  onPaymentComplete,
}) {
  const [transactionSignature, setTransactionSignature] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);

  /**
   * ============================================
   * CODE THAT RECEIVES TXHASH FROM PHANTOM MOBILE APP
   * ============================================
   * 
   * Phantom mobile app sends transaction hash via deep link:
   * 
   * Format 1: yourapp://transaction?signature=xxx
   * Format 2: yourapp://transaction?transactionHash=xxx
   * Format 3: yourapp://transaction?txHash=xxx
   * 
   * This code checks URL parameters for the transaction hash
   * and processes it when received.
   */
  useEffect(() => {
    if (typeof window !== 'undefined') {
      
      const urlParams = new URLSearchParams(window.location.search);
      const signature = urlParams.get('signature') || urlParams.get('transactionHash') || urlParams.get('txHash');
      
      if (signature) {
        
        setTransactionSignature(signature);
        setIsVerifying(true);
        
        // Clean URL params (optional)
        const newUrl = window.location.pathname;
        window.history.replaceState({}, '', newUrl);
      } else {
        console.log('⏳ [PaymentVerificationExample] No transaction hash found in URL params');
        console.log('📋 [PaymentVerificationExample] Available params:', Object.fromEntries(urlParams.entries()));
      }
    }
  }, []);

  // Handle successful payment verification
  const handlePaymentSuccess = (result) => {
    setIsVerifying(false);
    toast.success(result.message || 'Payment completed successfully!');
    
    if (onPaymentComplete) {
      onPaymentComplete(result);
    }
  };

  // Handle payment verification error
  const handlePaymentError = (error) => {
    console.error('❌ Payment verification failed:', error);
    setIsVerifying(false);
    toast.error(error.message || 'Failed to verify payment');
  };

  // If no signature yet, show waiting message
  if (!transactionSignature) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <p className="text-gray-600 font-semibold">Waiting for Transaction</p>
        <p className="text-gray-500 text-sm text-center max-w-md">
          After scanning the QR code and completing the payment in your wallet,
          you will be redirected back here with the transaction signature.
        </p>
      </div>
    );
  }

  // Show payment verification component
  return (
    <div className="w-full">
      <PaymentVerification
        signature={transactionSignature}
        creatorId={creatorId}
        subscriptionTierId={subscriptionTierId}
        contentId={contentId}
        onSuccess={handlePaymentSuccess}
        onError={handlePaymentError}
        autoVerify={true}
        pollInterval={3000}
        maxPollAttempts={60}
      />
    </div>
  );
}

