'use client';

/**
 * Example: How to integrate QrTransactionModal into subscription flow
 * 
 * This is a reference implementation showing how to use the QR transaction modal
 * in your subscription modals (like in CreatorsViewAll.jsx or profile-page.jsx)
 */

import { useState } from 'react';
import QrTransactionModal from './QrTransactionModal';
import { api } from '@/lib/api/services';
import toast from 'react-hot-toast';

export function QrTransactionExample() {
  const [showQrModal, setShowQrModal] = useState(false);
  const [transactionParams, setTransactionParams] = useState(null);
  const [paymentInfo, setPaymentInfo] = useState(null);
  const [confirmParams, setConfirmParams] = useState(null);

  /**
   * Handle subscription with QR payment
   * This function should be called when user clicks "Subscribe" and selects QR payment method
   */
  const handleSubscribeWithQr = async (creatorId, tierId, coin = 'SOL') => {
    try {
      // Step 1: Get payment information
      const paymentInfoData = await api.getPaymentInfo({
        creatorId: String(creatorId),
        subscriptionTierId: String(tierId),
        coin: coin,
      });


      // Step 2: Prepare transaction parameters for QR generation
      const txParams = {
        creatorId: String(creatorId),
        subscriptionTierId: String(tierId),
        coin: coin,
      };

      // Step 3: Prepare confirmation parameters (used after transaction is confirmed)
      const confirmData = {
        creatorId: Number(creatorId),
        tierId: Number(tierId),
        autoRenew: true,
        payments: {
          creator: {
            id: Number(creatorId),
            walletAddress: paymentInfoData.creator.walletAddress,
            amount: paymentInfoData.creator.amount,
            coin: paymentInfoData.creator.coin,
          },
          admin: {
            id: null,
            walletAddress: paymentInfoData.admin.walletAddress,
            amount: paymentInfoData.admin.amount,
            coin: paymentInfoData.admin.coin,
          },
          ...(paymentInfoData.agent ? {
            agent: {
              id: null,
              walletAddress: paymentInfoData.agent.walletAddress,
              amount: paymentInfoData.agent.amount,
              coin: paymentInfoData.agent.coin,
            },
          } : {}),
        },
      };

      // Step 4: Set state and open modal
      setPaymentInfo(paymentInfoData);
      setTransactionParams(txParams);
      setConfirmParams(confirmData);
      setShowQrModal(true);
    } catch (error) {
      console.error('Failed to initialize QR transaction:', error);
      toast.error(error.message || 'Failed to initialize payment');
    }
  };

  /**
   * Handle QR transaction success
   */
  const handleQrSuccess = (result) => {
    toast.success('🎉 Subscription successful!');
    
    // Close modal
    setShowQrModal(false);
    
    // Refresh data or navigate
    // router.refresh();
    // router.push('/fan/dashboard?tab=subscriptions');
  };

  /**
   * Handle QR transaction error
   */
  const handleQrError = (error) => {
    console.error('QR transaction error:', error);
    // Error is already handled by the modal, but you can add custom handling here
  };

  return (
    <>
      {/* Example button to trigger QR payment */}
      <button
        onClick={() => handleSubscribeWithQr('123', '456', 'SOL')}
        className="px-4 py-2 bg-purple-600 text-white rounded-lg"
      >
        Subscribe with QR Code
      </button>

      {/* QR Transaction Modal */}
      <QrTransactionModal
        open={showQrModal}
        onOpenChange={setShowQrModal}
        transactionParams={transactionParams}
        paymentInfo={paymentInfo}
        confirmParams={confirmParams}
        onSuccess={handleQrSuccess}
        onError={handleQrError}
        title="Subscribe with QR Code"
      />
    </>
  );
}

/**
 * Integration in existing subscription modal:
 * 
 * 1. Add state for QR modal:
 *    const [showQrModal, setShowQrModal] = useState(false);
 *    const [qrTransactionParams, setQrTransactionParams] = useState(null);
 *    const [qrPaymentInfo, setQrPaymentInfo] = useState(null);
 *    const [qrConfirmParams, setQrConfirmParams] = useState(null);
 * 
 * 2. When user selects "QR Code" payment method:
 *    const handleQrPayment = async () => {
 *      // Get payment info
 *      const paymentInfo = await api.getPaymentInfo({
 *        creatorId: String(creator.creatorId),
 *        subscriptionTierId: String(selectedTier.id),
 *        coin: selectedToken || 'SOL',
 *      });
 * 
 *      // Set transaction params
 *      setQrTransactionParams({
 *        creatorId: String(creator.creatorId),
 *        subscriptionTierId: String(selectedTier.id),
 *        coin: selectedToken || 'SOL',
 *      });
 * 
 *      // Set payment info for display
 *      setQrPaymentInfo(paymentInfo);
 * 
 *      // Set confirm params
 *      setQrConfirmParams({
 *        creatorId: Number(creator.creatorId),
 *        tierId: Number(selectedTier.id),
 *        autoRenew: true,
 *        payments: {
 *          creator: { ...paymentInfo.creator },
 *          admin: { ...paymentInfo.admin },
 *          ...(paymentInfo.agent ? { agent: { ...paymentInfo.agent } } : {}),
 *        },
 *      });
 * 
 *      // Open QR modal
 *      setShowQrModal(true);
 *    };
 * 
 * 3. Add QR modal component:
 *    <QrTransactionModal
 *      open={showQrModal}
 *      onOpenChange={setShowQrModal}
 *      transactionParams={qrTransactionParams}
 *      paymentInfo={qrPaymentInfo}
 *      confirmParams={qrConfirmParams}
 *      onSuccess={(result) => {
 *        setIsSubscribed(true);
 *        setPaymentSuccess(true);
 *        toast.success('Subscribed successfully!');
 *        setTimeout(() => {
 *          setShowPaymentModal(false);
 *          setShowQrModal(false);
 *        }, 2000);
 *      }}
 *      onError={(error) => {
 *        setPaymentError(error.message);
 *      }}
 *      title="Subscribe with QR Code"
 *    />
 */

