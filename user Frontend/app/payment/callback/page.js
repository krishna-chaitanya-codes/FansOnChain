'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '@/lib/api/services';
import { toast } from 'react-hot-toast';
import { encryptCreatorId } from '@/lib/utils/encryptCreatorId';

/**
 * Payment Callback Page
 * 
 * This page handles the redirect from Phantom wallet after QR code payment.
 * Phantom redirects here with transaction signature in URL params.
 * 
 * Flow:
 * 1. User scans QR code → Phantom opens
 * 2. User approves transaction → Phantom sends transaction
 * 3. Phantom redirects to this page with ?signature=...&account=...
 * 4. This page extracts signature and calls confirm-payment API
 * 5. Backend verifies transaction and creates subscription
 */
export default function PaymentCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState('processing'); // 'processing' | 'success' | 'error'
  const [error, setError] = useState(null);

  useEffect(() => {
    const handlePaymentCallback = async () => {
      try {
        // Extract parameters from URL
        const signature = searchParams.get('signature');
        const account = searchParams.get('account'); // User's wallet address
        const paymentId = searchParams.get('paymentId');
        const creatorId = searchParams.get('creatorId');
        const tierId = searchParams.get('tierId');

        

        // Validate required parameters
        if (!signature) {
          throw new Error('Transaction signature not found in URL');
        }

        if (!paymentId || !creatorId || !tierId) {
          throw new Error('Missing payment parameters. Please try again from the subscription page.');
        }

        // Get payment info to reconstruct payment data
        // Backend endpoint: POST /transactions/payment-info
        // Backend returns: { totalPriceUsd, amount, coin, creator: { walletAddress, amount, coin, percentage }, admin: {...}, agent?: {...} }
        const paymentInfo = await api.getPaymentInfo({
          creatorId: String(creatorId),
          subscriptionTierId: String(tierId),
        });


        // Extract amounts from backend response
        // Backend uses 'amount' field (not 'amountSol')
        const creatorAmount = paymentInfo.creator?.amount || 0;
        const adminAmount = paymentInfo.admin?.amount || 0;
        const agentAmount = paymentInfo.agent?.amount || 0;
        
        // Get coin type from backend response (defaults to 'sol' if not provided)
        const coin = (paymentInfo.coin || 'sol').toUpperCase();

        // Call confirm-payment API
        // Backend endpoint: POST /transactions/confirm-payment
        // Backend expects ConfirmPaymentDto structure
        const confirmPaymentData = {
          creatorId: Number(creatorId),
          tierId: Number(tierId),
          autoRenew: true,
          paymentMethod: 'solana', // PaymentMethod enum: 'evm' | 'solana'
          transactionHash: signature,
          payments: {
            creator: {
              id: Number(creatorId), // Backend expects number or null
              walletAddress: paymentInfo.creator?.walletAddress,
              amount: creatorAmount,
              coin: coin, // CoinType enum: 'SOL' | 'USDT' | 'USDC'
            },
            admin: {
              id: null, // Admin doesn't have an ID in backend
              walletAddress: paymentInfo.admin?.walletAddress,
              amount: adminAmount,
              coin: coin,
            },
            ...(paymentInfo.agent && paymentInfo.agent.walletAddress && agentAmount > 0 ? {
              agent: {
                id: null, // Agent ID not needed in payments DTO
                walletAddress: paymentInfo.agent.walletAddress,
                amount: agentAmount,
                coin: coin,
              }
            } : {})
          }
        };


        const result = await api.confirmPayment(confirmPaymentData);


        // Success!
        setStatus('success');
        toast.success(result.message || 'Payment confirmed successfully!');

        // Redirect to dashboard after 2 seconds with encrypted creatorId
        setTimeout(() => {
          const encryptedId = encryptCreatorId(creatorId);
          router.push(`/fan/dashboard?tab=subscriptions&creatorId=${encryptedId}`);
        }, 2000);

      } catch (error) {
        console.error('Payment callback error:', error);
        setStatus('error');
        const errorMessage = error.response?.data?.message || error.message || 'Failed to confirm payment';
        setError(errorMessage);
        toast.error(errorMessage);

        // Redirect back to discover page after 3 seconds
        setTimeout(() => {
          router.push('/fan/dashboard/discover');
        }, 3000);
      }
    };

    // Only run once when component mounts
    if (searchParams) {
      handlePaymentCallback();
    }
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 flex items-center justify-center p-4">
      <div className="bg-white/5 backdrop-blur-xl border border-purple-500/20 rounded-2xl p-8 max-w-md w-full shadow-2xl">
        {status === 'processing' && (
          <div className="text-center space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-purple-400 mx-auto" />
            <h2 className="text-xl font-bold text-white">Processing Payment...</h2>
            <p className="text-[#D8B4FE] text-sm">
              Verifying your transaction on the blockchain
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-10 w-10 text-green-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Payment Successful!</h2>
            <p className="text-[#D8B4FE] text-sm">
              Your subscription has been confirmed. Redirecting...
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center mx-auto">
              <XCircle className="h-10 w-10 text-red-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Payment Failed</h2>
            <p className="text-[#D8B4FE] text-sm">
              {error || 'An error occurred while processing your payment'}
            </p>
            <p className="text-[#D8B4FE] text-xs mt-2">
              Redirecting back to discover page...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

