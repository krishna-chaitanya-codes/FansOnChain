'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, getUserRole } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  StatCard
} from '@/app/components/ui';

const adminApi = api.admin;
import {
  MdArrowBack,
  MdNote,
  MdCheckCircle,
  MdRefresh,
  MdAttachMoney,
  MdPerson,
  MdCalendarToday,
  MdInfo,
  MdArrowForward,
  MdAccountBalance,
  MdSupervisorAccount,
  MdEmail,
  MdReceipt,
  MdLink,
  MdContentCopy,
  MdWarning,
  MdBuild
} from 'react-icons/md';

export default function TransactionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  const [transaction, setTransaction] = useState(null);
  const [transactionFlow, setTransactionFlow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flowLoading, setFlowLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);
  
  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';
  
  // Check if user is admin
  const userRole = getUserRole();
  const userIsAdmin = userRole?.toLowerCase() === 'admin';

  useEffect(() => {
    if (params.id) {
      fetchTransactionDetail();
    }
  }, [params.id]);

  const fetchTransactionDetail = async () => {
    setLoading(true);
    try {
      const response = await adminApi.getTransactionById(params.id);
      const txData = response.data || response;
      setTransaction(txData);
      
      // Fetch money flow if transaction has a hash
      if (txData?.txHash) {
        fetchTransactionFlow(txData.txHash);
      }
      showSuccess('Transaction details loaded');
    } catch (error) {
      console.error('Error fetching transaction:', error);
      showError('Failed to load transaction details');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransactionFlow = async (txHash) => {
    if (!txHash) return;
    
    setFlowLoading(true);
    try {
      const flowData = await adminApi.getTransactionFlow(txHash);
      setTransactionFlow(flowData);
    } catch (error) {
      console.error('Error fetching transaction flow:', error);
    } finally {
      setFlowLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    
    setActionLoading(true);
    try {
      await adminApi.addTransactionNote(params.id, noteText);
      showSuccess('Note added successfully');
      setNoteText('');
      setShowNoteModal(false);
      fetchTransactionDetail();
    } catch (error) {
      showError('Failed to add note');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolve = async () => {
    if (!confirm('Are you sure you want to resolve this transaction?')) return;
    
    setActionLoading(true);
    try {
      await adminApi.resolveTransaction(params.id, {});
      showSuccess('Transaction resolved successfully');
      fetchTransactionDetail();
    } catch (error) {
      showError('Failed to resolve transaction');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetry = async () => {
    if (!confirm('Are you sure you want to retry this transaction?')) return;
    
    setActionLoading(true);
    try {
      await adminApi.retryTransaction(params.id);
      showSuccess('Transaction retry initiated');
      fetchTransactionDetail();
    } catch (error) {
      showError('Failed to retry transaction');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRefund = async () => {
    if (!userIsAdmin) {
      showError('Only admins can refund transactions');
      return;
    }
    
    if (!confirm('⚠️ WARNING: Are you absolutely sure you want to refund this transaction? This action cannot be undone.')) return;
    
    setActionLoading(true);
    try {
      await adminApi.refundTransaction(params.id, {});
      showSuccess('Transaction refunded successfully');
      fetchTransactionDetail();
    } catch (error) {
      showError('Failed to refund transaction');
    } finally {
      setActionLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedHash(true);
    showSuccess('Copied to clipboard');
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'success':
        return { bg: 'bg-green-500/20', text: 'text-green-700', border: 'border-green-500/30' };
      case 'pending':
        return { bg: 'bg-yellow-500/20', text: 'text-yellow-700', border: 'border-yellow-500/30' };
      case 'processing':
        return { bg: 'bg-blue-500/20', text: 'text-blue-700', border: 'border-blue-500/30' };
      case 'refunded':
        return { bg: 'bg-purple-500/20', text: 'text-purple-700', border: 'border-purple-500/30' };
      default:
        return { bg: 'bg-red-500/20', text: 'text-red-700', border: 'border-red-500/30' };
    }
  };

  if (loading) {
    return (
      <PageTemplate 
        title="Transaction Details" 
        subtitle="Loading..."
        icon={MdReceipt}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  if (!transaction) {
    return (
      <PageTemplate 
        title="Transaction Not Found" 
        subtitle="The transaction you're looking for doesn't exist"
        icon={MdReceipt}
        actions={
          <button
            onClick={() => router.back()}
            className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-all flex items-center gap-2"
          >
            <MdArrowBack className="w-4 h-4" />
            Back
          </button>
        }
      >
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mb-4">
            <MdReceipt className="w-8 h-8 text-zinc-400" />
          </div>
          <h3 className="text-xl font-semibold text-zinc-900 mb-2">
            Transaction not found
          </h3>
          <p className="text-sm text-zinc-500">
            The transaction with ID {params.id} could not be found
          </p>
        </div>
      </PageTemplate>
    );
  }

  const statusColors = getStatusColor(transaction.status);

  return (
    <PageTemplate 
      title={`Transaction #${transaction.id}`}
      subtitle="Detailed transaction information and management"
      icon={MdReceipt}
      actions={
        <div className="flex gap-3 items-center">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-all flex items-center gap-2"
          >
            <MdArrowBack className="w-4 h-4" />
            Back
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        
        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setShowNoteModal(true)}
            disabled={actionLoading}
            className="px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl disabled:opacity-50 flex items-center gap-2"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.1), rgba(255, 255, 255, 0.95))`,
              border: `2px solid rgba(${accentRgb}, 0.2)`,
              color: accentHex
            }}
          >
            <MdNote className="w-5 h-5" />
            Add Note
          </button>
          <button
            onClick={handleResolve}
            disabled={actionLoading}
            className="px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl disabled:opacity-50 flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white"
          >
            <MdCheckCircle className="w-5 h-5" />
            Resolve
          </button>
          <button
            onClick={handleRetry}
            disabled={actionLoading}
            className="px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl disabled:opacity-50 flex items-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white"
          >
            <MdRefresh className="w-5 h-5" />
            Retry
          </button>
          {userIsAdmin && (
            <button
              onClick={handleRefund}
              disabled={actionLoading}
              className="px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl disabled:opacity-50 flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white"
            >
              <MdAttachMoney className="w-5 h-5" />
              Refund (Admin Only)
            </button>
          )}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Amount (Crypto)"
            value={`${transaction.totalAmountCrypto || 0} ${transaction.cryptoSymbol || ''}`}
            icon={MdAttachMoney}
            variant="green"
          />
          <StatCard
            title="Status"
            value={transaction.status?.toUpperCase() || 'N/A'}
            icon={MdCheckCircle}
            variant={transaction.status === 'success' ? 'green' : transaction.status === 'pending' ? 'orange' : 'red'}
          />
          <StatCard
            title="Type"
            value={transaction.transactionType?.toUpperCase() || 'N/A'}
            icon={MdReceipt}
            variant="blue"
          />
        </div>

        {/* Transaction Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Basic Information Card */}
          <div
            className="rounded-2xl shadow-xl p-6 border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
              borderColor: `rgba(${accentRgb}, 0.2)`,
              boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
            }}
          >
            <div
              className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
              style={{
                background: `linear-gradient(90deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
              }}
            />
            
            <div className="flex items-center gap-3 mb-6">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                }}
              >
                <MdInfo className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">Basic Information</h2>
                <p className="text-sm text-zinc-600">Transaction core details</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2">
                  <MdReceipt className="w-5 h-5 text-zinc-500" />
                  <span className="text-sm font-semibold text-zinc-600">Transaction ID</span>
                </div>
                <span className="font-mono font-bold text-zinc-900">#{transaction.id}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2">
                  <MdAttachMoney className="w-5 h-5 text-green-500" />
                  <span className="text-sm font-semibold text-zinc-600">Amount (Crypto)</span>
                </div>
                <span className="font-bold text-green-600 text-lg">
                  {transaction.totalAmountCrypto || 0} {transaction.cryptoSymbol || ''}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2">
                  <MdCheckCircle className="w-5 h-5" style={{ color: accentHex }} />
                  <span className="text-sm font-semibold text-zinc-600">Status</span>
                </div>
                <span className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize border ${statusColors.bg} ${statusColors.text} ${statusColors.border}`}>
                  {transaction.status}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2">
                  <MdReceipt className="w-5 h-5 text-purple-500" />
                  <span className="text-sm font-semibold text-zinc-600">Type</span>
                </div>
                <span className="font-semibold text-zinc-900 capitalize">{transaction.transactionType || 'N/A'}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2">
                  <MdBuild className="w-5 h-5 text-orange-500" />
                  <span className="text-sm font-semibold text-zinc-600">Network</span>
                </div>
                <span className="font-semibold text-zinc-900 capitalize">{transaction.chainNetwork || 'N/A'}</span>
              </div>

              <div className="p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2 mb-2">
                  <MdLink className="w-5 h-5 text-blue-500" />
                  <span className="text-sm font-semibold text-zinc-600">TX Hash</span>
                </div>
                <div className="flex items-center gap-2">
                  <p className="font-mono text-xs text-zinc-900 break-all flex-1">
                    {transaction.txHash || 'N/A'}
                  </p>
                  {transaction.txHash && (
                    <button
                      onClick={() => copyToClipboard(transaction.txHash)}
                      className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
                      title="Copy hash"
                    >
                      <MdContentCopy className={`w-4 h-4 ${copiedHash ? 'text-green-500' : 'text-zinc-500'}`} />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2">
                  <MdCalendarToday className="w-5 h-5 text-pink-500" />
                  <span className="text-sm font-semibold text-zinc-600">Date</span>
                </div>
                <span className="text-sm font-semibold text-zinc-900">
                  {transaction.createdAt ? new Date(transaction.createdAt).toLocaleString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* From User Card */}
          <div
            className="rounded-2xl shadow-xl p-6 border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(59, 130, 246, 0.05) 100%)`,
              borderColor: `rgba(59, 130, 246, 0.2)`,
              boxShadow: `0 20px 60px rgba(59, 130, 246, 0.15)`,
            }}
          >
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r from-blue-500 to-blue-600" />
            
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-br from-blue-500 to-blue-600">
                <MdPerson className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">From User</h2>
                <p className="text-sm text-zinc-600">Transaction sender details</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2 mb-1">
                  <MdPerson className="w-4 h-4 text-zinc-500" />
                  <span className="text-xs font-semibold text-zinc-600">Name</span>
                </div>
                <p className="font-semibold text-zinc-900">
                  {transaction.fromUser?.fullName || transaction.fromUser?.username || 'N/A'}
                </p>
              </div>
              <div className="p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2 mb-1">
                  <MdEmail className="w-4 h-4 text-zinc-500" />
                  <span className="text-xs font-semibold text-zinc-600">Email</span>
                </div>
                <p className="font-semibold text-zinc-900">{transaction.fromUser?.email || 'N/A'}</p>
              </div>
              <div className="p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2 mb-1">
                  <MdPerson className="w-4 h-4 text-zinc-500" />
                  <span className="text-xs font-semibold text-zinc-600">Role</span>
                </div>
                <p className="font-semibold text-zinc-900 capitalize">{transaction.fromUser?.role || 'N/A'}</p>
              </div>
              <div className="p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2 mb-1">
                  <MdInfo className="w-4 h-4 text-zinc-500" />
                  <span className="text-xs font-semibold text-zinc-600">User ID</span>
                </div>
                <p className="font-mono font-semibold text-zinc-900">{transaction.fromId || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* To User Card */}
          <div
            className="rounded-2xl shadow-xl p-6 border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(236, 72, 153, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(236, 72, 153, 0.05) 100%)`,
              borderColor: `rgba(236, 72, 153, 0.2)`,
              boxShadow: `0 20px 60px rgba(236, 72, 153, 0.15)`,
            }}
          >
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r from-pink-500 to-pink-600" />
            
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-br from-pink-500 to-pink-600">
                <MdPerson className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">To User</h2>
                <p className="text-sm text-zinc-600">Transaction recipient details</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2 mb-1">
                  <MdPerson className="w-4 h-4 text-zinc-500" />
                  <span className="text-xs font-semibold text-zinc-600">Name</span>
                </div>
                <p className="font-semibold text-zinc-900">
                  {transaction.toUser?.fullName || transaction.toUser?.username || 'N/A'}
                </p>
              </div>
              <div className="p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2 mb-1">
                  <MdEmail className="w-4 h-4 text-zinc-500" />
                  <span className="text-xs font-semibold text-zinc-600">Email</span>
                </div>
                <p className="font-semibold text-zinc-900">{transaction.toUser?.email || 'N/A'}</p>
              </div>
              <div className="p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2 mb-1">
                  <MdPerson className="w-4 h-4 text-zinc-500" />
                  <span className="text-xs font-semibold text-zinc-600">Role</span>
                </div>
                <p className="font-semibold text-zinc-900 capitalize">{transaction.toUser?.role || 'N/A'}</p>
              </div>
              <div className="p-3 bg-white/60 rounded-xl border border-zinc-200/50">
                <div className="flex items-center gap-2 mb-1">
                  <MdInfo className="w-4 h-4 text-zinc-500" />
                  <span className="text-xs font-semibold text-zinc-600">User ID</span>
                </div>
                <p className="font-mono font-semibold text-zinc-900">{transaction.toId || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Admin Notes Section */}
        <div
          className="rounded-2xl shadow-xl p-6 border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
            boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
          }}
        >
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
            }}
          />
          
          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
              }}
            >
              <MdNote className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-900">Admin Notes</h2>
              <p className="text-sm text-zinc-600">Internal notes and comments</p>
            </div>
          </div>

          {transaction.adminNotes ? (
            <div className="space-y-3">
              {transaction.adminNotes.split('\n\n').map((note, index) => (
                <div key={index} className="p-4 bg-white/60 rounded-xl border border-zinc-200/50">
                  <p className="text-zinc-900 whitespace-pre-wrap">{note}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 bg-white/40 rounded-xl border border-zinc-200/50 text-center">
              <MdNote className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
              <p className="text-zinc-500 font-medium">No notes yet</p>
            </div>
          )}
        </div>

        {/* Money Flow Section */}
        {transactionFlow && transactionFlow.flows && transactionFlow.flows.length > 0 && (
          <div
            className="rounded-2xl shadow-xl p-6 border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(16, 185, 129, 0.05) 100%)`,
              borderColor: `rgba(16, 185, 129, 0.2)`,
              boxShadow: `0 20px 60px rgba(16, 185, 129, 0.15)`,
            }}
          >
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r from-green-500 to-green-600" />
            
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-br from-green-500 to-green-600">
                <MdAccountBalance className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">Money Flow Breakdown</h2>
                <p className="text-sm text-zinc-600">Step-by-step breakdown of how money moved</p>
              </div>
            </div>
            
            <div className="space-y-4">
              {transactionFlow.flows.map((flow, index) => (
                <div
                  key={index}
                  className="bg-white/60 rounded-xl p-5 border border-zinc-200/50 shadow-sm hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-green-600 text-white flex items-center justify-center text-sm font-bold shadow-lg">
                        {flow.step || index + 1}
                      </div>
                      <div>
                        <span className="font-bold text-zinc-900 text-lg">{flow.description}</span>
                        {flow.percentage > 0 && (
                          <span className="ml-2 text-sm text-zinc-500">({flow.percentage}%)</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-green-600 text-lg">
                        {flow.amountCrypto || '0.00000000'} {transactionFlow.totalAmountCrypto?.split(' ')[1] || transaction.cryptoSymbol || ''}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 pt-4 border-t border-zinc-200/50">
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-zinc-500 mb-2 uppercase">From</div>
                      <div className="flex items-center gap-2">
                        {flow.fromRole === 'fan' && <MdPerson className="w-5 h-5 text-blue-500" />}
                        {flow.fromRole === 'creator' && <MdPerson className="w-5 h-5 text-pink-500" />}
                        <span className="font-semibold text-zinc-900">
                          {flow.fromName || flow.fromId || 'Unknown'}
                        </span>
                        <span className="text-xs text-zinc-500 capitalize px-2 py-0.5 bg-zinc-100 rounded-full">({flow.fromRole})</span>
                      </div>
                    </div>
                    
                    <MdArrowForward className="w-6 h-6 text-zinc-400" />
                    
                    <div className="flex-1 text-right">
                      <div className="text-xs font-semibold text-zinc-500 mb-2 uppercase">To</div>
                      <div className="flex items-center justify-end gap-2">
                        {flow.toRole === 'platform' && <MdAccountBalance className="w-5 h-5 text-orange-500" />}
                        {flow.toRole === 'agent' && <MdSupervisorAccount className="w-5 h-5 text-green-500" />}
                        {flow.toRole === 'creator' && <MdPerson className="w-5 h-5 text-pink-500" />}
                        <span className="font-semibold text-zinc-900">
                          {flow.toName || flow.toId || (flow.toRole === 'platform' ? 'Platform' : 'Unknown')}
                        </span>
                        <span className="text-xs text-zinc-500 capitalize px-2 py-0.5 bg-zinc-100 rounded-full">({flow.toRole})</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-white/60 rounded-xl border border-zinc-200/50">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-700 text-lg">Total Transaction Amount:</span>
                <span className="text-2xl font-bold text-green-600">
                  {transactionFlow.totalAmountCrypto || transaction.totalAmountCrypto || '0.00000000'} {transaction.cryptoSymbol || ''}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Additional Info Sections */}
        {transaction.failureReason && (
          <div
            className="rounded-2xl shadow-xl p-6 border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(239, 68, 68, 0.05) 100%)`,
              borderColor: `rgba(239, 68, 68, 0.2)`,
              boxShadow: `0 20px 60px rgba(239, 68, 68, 0.15)`,
            }}
          >
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r from-red-500 to-red-600" />
            
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-br from-red-500 to-red-600">
                <MdWarning className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-red-900">Failure Reason</h2>
                <p className="text-sm text-red-700">Transaction failure details</p>
              </div>
            </div>
            <p className="text-red-700 font-medium">{transaction.failureReason}</p>
          </div>
        )}

        {transaction.resolvedAt && (
          <div
            className="rounded-2xl shadow-xl p-6 border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(59, 130, 246, 0.05) 100%)`,
              borderColor: `rgba(59, 130, 246, 0.2)`,
              boxShadow: `0 20px 60px rgba(59, 130, 246, 0.15)`,
            }}
          >
            <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl bg-gradient-to-r from-blue-500 to-blue-600" />
            
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-br from-blue-500 to-blue-600">
                <MdCheckCircle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-blue-900">Resolution Info</h2>
                <p className="text-sm text-blue-700">Transaction resolution details</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-blue-700">
                <strong>Resolved At:</strong> {new Date(transaction.resolvedAt).toLocaleString()}
              </p>
              {transaction.resolutionType && (
                <p className="text-sm text-blue-700">
                  <strong>Type:</strong> {transaction.resolutionType}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Add Note Modal */}
        {showNoteModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div
              className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border"
              style={{
                borderColor: `rgba(${accentRgb}, 0.2)`,
              }}
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  }}
                >
                  <MdNote className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-zinc-900">Add Note</h3>
              </div>
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Enter your note here..."
                className="w-full p-4 border-2 rounded-xl focus:outline-none focus:ring-2 resize-none"
                style={{
                  borderColor: `rgba(${accentRgb}, 0.2)`,
                  focusRingColor: accentHex
                }}
                rows={4}
              />
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => {
                    setShowNoteModal(false);
                    setNoteText('');
                  }}
                  className="flex-1 px-4 py-2.5 border-2 border-zinc-200 text-zinc-700 font-semibold rounded-xl hover:bg-zinc-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddNote}
                  disabled={!noteText.trim() || actionLoading}
                  className="flex-1 px-4 py-2.5 font-semibold rounded-xl transition-all disabled:opacity-50 text-white"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  }}
                >
                  {actionLoading ? 'Adding...' : 'Add Note'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTemplate>
  );
}
