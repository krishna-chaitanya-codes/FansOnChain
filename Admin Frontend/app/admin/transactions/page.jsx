'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
  MdPeople,
  MdTrendingUp,
  MdCheckCircle,
  MdRefresh,
  MdArrowForward,
  MdAccountBalance,
  MdSupervisorAccount,
  MdPerson
} from 'react-icons/md';

const adminApi = api.admin;

export default function TransactionsDashboardPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recentTransactions, setRecentTransactions] = useState([]);
  
  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch dashboard stats and recent transactions
      const [dashboardData, ledgerData, platformFeesData] = await Promise.all([
        adminApi.getDashboard().catch(() => null),
        adminApi.getLedger({ 
          page: 1, 
          pageSize: 10,
          transactionStatus: 'success'
        }).catch(() => null),
        adminApi.getPlatformFees({}).catch(() => null)
      ]);

      const financialStats = dashboardData?.financialStats || {};
      const transactionStats = dashboardData?.transactionStats || {};
      
      // Calculate totals from ledger
      const totalTransactions = ledgerData?.total || transactionStats.totalTransactions || 0;
      const totalPlatformRevenue = platformFeesData?.totalFeeUsd 
        ? parseFloat(platformFeesData.totalFeeUsd) 
        : financialStats.platformRevenue || 0;
      
      // Get top agent and creator from ledger data
      let topAgent = null;
      let topCreator = null;
      
      // Aggregate from ledger rows to find top earners
      if (ledgerData?.rows) {
        const agentEarnings = new Map();
        const creatorEarnings = new Map();
        
        ledgerData.rows.forEach(row => {
          if (row.logicalToRole === 'agent' && row.agentId) {
            const current = agentEarnings.get(row.agentId) || 0;
            agentEarnings.set(row.agentId, current + parseFloat(row.amountCrypto || '0'));
          }
          if (row.logicalToRole === 'creator' && row.creatorId) {
            const current = creatorEarnings.get(row.creatorId) || 0;
            creatorEarnings.set(row.creatorId, current + parseFloat(row.amountCrypto || '0'));
          }
        });
        
        // Find top agent
        if (agentEarnings.size > 0) {
          const topAgentEntry = Array.from(agentEarnings.entries())
            .sort((a, b) => b[1] - a[1])[0];
          topAgent = {
            id: topAgentEntry[0],
            earnings: topAgentEntry[1]
          };
        }
        
        // Find top creator
        if (creatorEarnings.size > 0) {
          const topCreatorEntry = Array.from(creatorEarnings.entries())
            .sort((a, b) => b[1] - a[1])[0];
          topCreator = {
            id: topCreatorEntry[0],
            earnings: topCreatorEntry[1]
          };
        }
      }
      
      setStats({
        totalTransactions,
        totalPlatformRevenue,
        topAgent,
        topCreator,
        successfulTransactions: transactionStats.successfulTransactions || 0,
        pendingTransactions: transactionStats.pendingTransactions || 0
      });
      
      // Set recent transactions
      setRecentTransactions(ledgerData?.rows?.slice(0, 10) || []);
      
      showSuccess('Transaction dashboard loaded');
    } catch (error) {
      console.error('❌ Transaction Dashboard - Error:', error);
      showError('Failed to load transaction dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <PageTemplate 
        title="Transaction Management" 
        subtitle="Loading dashboard..."
        icon={MdReceipt}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  const transactionStats = stats || {};

  return (
    <PageTemplate 
      title="Transaction Management" 
      subtitle="Complete transaction analytics and money flow tracking"
      icon={MdReceipt}
      actions={
        <div className="flex gap-3 items-center">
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
      <div className="space-y-8">
        
        {/* Primary Stats - Transaction Overview */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdReceipt className="w-6 h-6" style={{ color: accentHex }} />
            Transaction Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Total Transactions"
              value={(transactionStats.totalTransactions || 0).toLocaleString()}
              change="Click to view detailed ledger"
              icon={MdReceipt}
              variant="blue"
              onClick={() => router.push('/admin/transactions/ledger')}
            />
            <StatCard
              title="Platform Revenue"
              value={`$${(transactionStats.totalPlatformRevenue || 0).toFixed(2)}`}
              change="Total fees collected • Click to view details"
              icon={MdAccountBalance}
              variant="purple"
              onClick={() => router.push('/admin/transactions/platform-fees')}
            />
            <StatCard
              title="Top Agent Earnings"
              value={transactionStats.topAgent 
                ? `${(transactionStats.topAgent.earnings || 0).toFixed(8)}`
                : '0.00000000'
              }
              change={transactionStats.topAgent 
                ? "Click to view agent details"
                : "No agent earnings yet"
              }
              icon={MdSupervisorAccount}
              variant="green"
              onClick={transactionStats.topAgent 
                ? () => router.push(`/admin/transactions/agents/${transactionStats.topAgent.id}/earnings`)
                : undefined
              }
            />
            <StatCard
              title="Top Creator Earnings"
              value={transactionStats.topCreator 
                ? `${(transactionStats.topCreator.earnings || 0).toFixed(8)}`
                : '0.00000000'
              }
              change={transactionStats.topCreator 
                ? "Click to view creator details"
                : "No creator earnings yet"
              }
              icon={MdPerson}
              variant="orange"
              onClick={transactionStats.topCreator 
                ? () => router.push(`/admin/transactions/creators/${transactionStats.topCreator.id}/earnings`)
                : undefined
              }
            />
          </div>
        </div>

        {/* Transaction Status Stats */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdCheckCircle className="w-6 h-6" style={{ color: accentHex }} />
            Transaction Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StatCard
              title="Successful"
              value={(transactionStats.successfulTransactions || 0).toLocaleString()}
              change={`${transactionStats.totalTransactions > 0 
                ? Math.round((transactionStats.successfulTransactions / transactionStats.totalTransactions) * 100) 
                : 0}% success rate`}
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Pending"
              value={(transactionStats.pendingTransactions || 0).toLocaleString()}
              change="Click to view pending transactions"
              icon={MdTrendingUp}
              variant="orange"
              onClick={() => router.push('/admin/transactions?status=pending')}
            />
          </div>
        </div>

        {/* Recent Transactions */}
        {recentTransactions.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
                <MdReceipt className="w-6 h-6" style={{ color: accentHex }} />
                Recent Transactions
              </h2>
              <button
                onClick={() => router.push('/admin/transactions/ledger')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-all"
                style={{
                  borderColor: `rgba(${accentRgb}, 0.2)`,
                }}
              >
                View All
                <MdArrowForward className="w-4 h-4" />
              </button>
            </div>
            <div
              className="rounded-2xl shadow-xl p-6 border"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
                borderColor: `rgba(${accentRgb}, 0.2)`,
              }}
            >
              <div className="space-y-3">
                {recentTransactions.slice(0, 10).map((row, index) => (
                  <div
                    key={`${row.transactionId}-${index}`}
                    className="flex items-center justify-between p-4 bg-white rounded-xl border border-zinc-200 hover:shadow-md transition-all"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
                        style={{
                          background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                        }}
                      >
                        {row.logicalToRole === 'creator' ? 'C' : row.logicalToRole === 'agent' ? 'A' : 'P'}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-zinc-900">
                          {row.logicalFromRole === 'fan' ? 'Fan' : row.logicalFromRole === 'creator' ? 'Creator' : 'N/A'} 
                          {' → '}
                          {row.logicalToRole === 'creator' ? 'Creator' : row.logicalToRole === 'agent' ? 'Agent' : 'Platform'}
                        </p>
                        <p className="text-sm text-zinc-600">
                          {row.transactionType} • {new Date(row.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">
                        {row.amountCrypto} {row.cryptoSymbol}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdTrendingUp className="w-6 h-6" style={{ color: accentHex }} />
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => router.push('/admin/transactions/ledger')}
              className="p-6 rounded-xl border-2 border-zinc-200 bg-white hover:bg-zinc-50 transition-all text-left group"
              style={{
                borderColor: `rgba(${accentRgb}, 0.2)`,
              }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  }}
                >
                  <MdReceipt className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900">View Full Ledger</h3>
              </div>
              <p className="text-sm text-zinc-600">
                See all transaction flows: Fan → Creator → Platform → Agent
              </p>
            </button>
            
            <button
              onClick={() => router.push('/admin/transactions/platform-fees')}
              className="p-6 rounded-xl border-2 border-zinc-200 bg-white hover:bg-zinc-50 transition-all text-left group"
              style={{
                borderColor: `rgba(${accentRgb}, 0.2)`,
              }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  }}
                >
                  <MdAccountBalance className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900">Platform Revenue</h3>
              </div>
              <p className="text-sm text-zinc-600">
                View platform fees breakdown by period and type
              </p>
            </button>
            
            <button
              onClick={() => router.push('/admin/transactions/stats')}
              className="p-6 rounded-xl border-2 border-zinc-200 bg-white hover:bg-zinc-50 transition-all text-left group"
              style={{
                borderColor: `rgba(${accentRgb}, 0.2)`,
              }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  }}
                >
                  <MdTrendingUp className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900">Transaction Statistics</h3>
              </div>
              <p className="text-sm text-zinc-600">
                View detailed transaction analytics and trends
              </p>
            </button>
          </div>
        </div>

      </div>
    </PageTemplate>
  );
}
