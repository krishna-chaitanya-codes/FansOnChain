'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  StatCard
} from '@/app/components/ui';
import {
  MdReceipt,
  MdAttachMoney,
  MdPerson,
  MdRefresh,
  MdArrowBack,
  MdArrowForward,
  MdAccountBalance,
  MdSupervisorAccount
} from 'react-icons/md';

const adminApi = api.admin;

export default function TransactionFlowPage() {
  const router = useRouter();
  const params = useParams();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const txHash = params?.txHash;
  const [flowData, setFlowData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    if (!txHash) return;
    
    setLoading(true);
    try {
      const response = await adminApi.getTransactionFlow(txHash);
      setFlowData(response);
      showSuccess('Transaction flow loaded');
    } catch (error) {
      console.error('❌ Transaction Flow - Error:', error);
      showError('Failed to load transaction flow');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txHash]);

  if (loading && !flowData) {
    return (
      <PageTemplate 
        title="Transaction Flow" 
        subtitle="Loading..."
        icon={MdReceipt}
      >
        <div className="space-y-6">
          <div className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          <div className="h-64 bg-gray-100 animate-pulse rounded-xl"></div>
        </div>
      </PageTemplate>
    );
  }

  if (!flowData) {
    return (
      <PageTemplate 
        title="Transaction Flow" 
        subtitle="Transaction not found"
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
            The transaction hash you're looking for doesn't exist
          </p>
        </div>
      </PageTemplate>
    );
  }

  const getRoleIcon = (role) => {
    switch (role) {
      case 'fan':
        return <MdPerson className="w-5 h-5" />;
      case 'creator':
        return <MdPerson className="w-5 h-5" />;
      case 'agent':
        return <MdSupervisorAccount className="w-5 h-5" />;
      case 'platform':
        return <MdAccountBalance className="w-5 h-5" />;
      default:
        return <MdPerson className="w-5 h-5" />;
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'fan':
        return '#3b82f6';
      case 'creator':
        return '#ec4899';
      case 'agent':
        return '#10b981';
      case 'platform':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  return (
    <PageTemplate 
      title="Transaction Flow" 
      subtitle={`Complete money flow for transaction: ${txHash?.substring(0, 16)}...`}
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
          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2.5 rounded-xl transition-all shadow-lg hover:shadow-xl disabled:opacity-50"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.1), rgba(255, 255, 255, 0.95))`,
              border: `2px solid rgba(${accentRgb}, 0.2)`,
            }}
          >
            <MdRefresh className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} style={{ color: accentHex }} />
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        
        {/* Transaction Header */}
        <div
          className="rounded-2xl shadow-xl p-6 border"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StatCard
              title="Transaction Type"
              value={flowData.transactionType?.toUpperCase() || 'N/A'}
              icon={MdReceipt}
              variant="blue"
            />
            <StatCard
              title="Total Amount (Crypto)"
              value={`${flowData.totalAmountCrypto || '0'} ${flowData.flows?.[0]?.amountCrypto?.split(' ')?.[1] || ''}`}
              icon={MdAttachMoney}
              variant="green"
            />
          </div>
          
          <div className="mt-4 pt-4 border-t border-zinc-200">
            <div className="flex items-center gap-2 text-sm text-zinc-600">
              <span className="font-semibold">Transaction Hash:</span>
              <code className="px-2 py-1 bg-zinc-100 rounded text-xs font-mono">
                {flowData.txHash}
              </code>
            </div>
            <div className="flex items-center gap-2 text-sm text-zinc-600 mt-2">
              <span className="font-semibold">Date:</span>
              <span>{new Date(flowData.createdAt).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Flow Diagram */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdArrowForward className="w-6 h-6" style={{ color: accentHex }} />
            Money Flow
          </h2>
          
          <div
            className="rounded-2xl shadow-xl p-6 border space-y-4"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
              borderColor: `rgba(${accentRgb}, 0.2)`,
            }}
          >
            {flowData.flows?.map((flow, index) => {
              const roleColor = getRoleColor(flow.toRole);
              
              return (
                <div key={flow.step} className="relative">
                  {/* Flow Step */}
                  <div className="flex items-center gap-4">
                    {/* From */}
                    <div
                      className="flex-1 p-4 rounded-xl border-2"
                      style={{
                        background: 'white',
                        borderColor: `rgba(${accentRgb}, 0.2)`,
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-white"
                          style={{ backgroundColor: getRoleColor(flow.fromRole || 'fan') }}
                        >
                          {getRoleIcon(flow.fromRole || 'fan')}
                        </div>
                        <div>
                          <p className="font-semibold text-zinc-900 capitalize">
                            {flow.fromName || flow.fromRole || 'N/A'}
                          </p>
                          <p className="text-xs text-zinc-500 capitalize">
                            {flow.fromRole || 'fan'}
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Arrow */}
                    <div className="flex flex-col items-center">
                      <MdArrowForward 
                        className="w-6 h-6" 
                        style={{ color: roleColor }}
                      />
                      <span className="text-xs font-semibold mt-1" style={{ color: roleColor }}>
                        {flow.percentage}%
                      </span>
                    </div>
                    
                    {/* To */}
                    <div
                      className="flex-1 p-4 rounded-xl border-2"
                      style={{
                        background: 'white',
                        borderColor: roleColor + '40',
                        borderWidth: '2px',
                      }}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-white"
                          style={{ backgroundColor: roleColor }}
                        >
                          {getRoleIcon(flow.toRole)}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-zinc-900">
                            {flow.toName || flow.toRole || 'Platform'}
                          </p>
                          <p className="text-xs text-zinc-500 capitalize">
                            {flow.toRole}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-600">
                            {flow.amountCrypto}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Description */}
                  <div className="mt-2 ml-14">
                    <p className="text-sm text-zinc-600 italic">
                      Step {flow.step}: {flow.description}
                    </p>
                  </div>
                  
                  {/* Connector Line (except last) */}
                  {index < flowData.flows.length - 1 && (
                    <div className="flex justify-center my-2">
                      <div className="w-0.5 h-6" style={{ backgroundColor: accentHex + '40' }}></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step-by-Step Table */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdReceipt className="w-6 h-6" style={{ color: accentHex }} />
            Step-by-Step Breakdown
          </h2>
          
          <div
            className="rounded-2xl shadow-xl p-6 border overflow-x-auto"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
              borderColor: `rgba(${accentRgb}, 0.2)`,
            }}
          >
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700">Step</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700">From</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700">To</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-zinc-700">Amount (Crypto)</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-zinc-700">%</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700">Description</th>
                </tr>
              </thead>
              <tbody>
                {flowData.flows?.map((flow) => (
                  <tr key={flow.step} className="border-b border-zinc-100 hover:bg-zinc-50">
                    <td className="py-3 px-4">
                      <span className="font-bold text-zinc-900">{flow.step}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <span className="font-semibold text-zinc-900 capitalize">
                          {flow.fromName || flow.fromRole || 'N/A'}
                        </span>
                        <p className="text-xs text-zinc-500 capitalize">{flow.fromRole || 'fan'}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <span className="font-semibold text-zinc-900 capitalize">
                          {flow.toName || flow.toRole || 'Platform'}
                        </span>
                        <p className="text-xs text-zinc-500 capitalize">{flow.toRole}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-zinc-600">{flow.amountCrypto}</span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-zinc-600">{flow.percentage}%</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-zinc-600">{flow.description}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </PageTemplate>
  );
}

