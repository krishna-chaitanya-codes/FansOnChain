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
import ExportCSVButton from '@/app/components/ExportCSV/ExportCSVButton';

const adminApi = api.admin;
import {
  MdReceipt,
  MdAttachMoney,
  MdPeople,
  MdPerson,
  MdSupervisorAccount,
  MdGroups,
  MdTrendingUp,
  MdCheckCircle,
  MdRefresh,
  MdCategory,
  MdAccountBalance
} from 'react-icons/md';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';

export default function TransactionStatisticsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  const [stats, setStats] = useState(null);
  const [ledgerStats, setLedgerStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch transaction stats and ledger data
      // Fetch a larger sample to get accurate unique counts
      const [dashboardData, ledgerData] = await Promise.all([
        adminApi.getTransactionStats().catch(() => null),
        adminApi.getLedger({
          transactionStatus: 'success',
          page: 1,
          pageSize: 1000 // Fetch more rows to calculate unique counts accurately
        }).catch(() => null)
      ]);
      setStats(dashboardData || {});
      setLedgerStats(ledgerData || {});
      showSuccess('Transaction statistics loaded');
    } catch (error) {
      console.error('❌ Transaction Stats - Error:', error);
      showError('Failed to load transaction statistics');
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
      <PageTemplate title="Transaction Statistics" subtitle="Loading...">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  const transactionStats = stats || {};
  const summary = ledgerStats?.summary || {};

  // Calculate statistics from ledger if available
  const fanTransactions = ledgerStats?.rows?.filter(row => row.logicalFromRole === 'fan') || [];
  const creatorTransactions = ledgerStats?.rows?.filter(row => row.logicalToRole === 'creator') || [];
  const agentTransactions = ledgerStats?.rows?.filter(row => row.logicalToRole === 'agent') || [];
  const platformTransactions = ledgerStats?.rows?.filter(row => row.logicalToRole === 'platform') || [];

  // Get unique counts
  const uniqueFans = new Set(fanTransactions.map(tx => tx.logicalFromId)).size;
  const uniqueCreators = new Set(creatorTransactions.map(tx => tx.creatorId)).size;
  const uniqueAgents = new Set(agentTransactions.map(tx => tx.agentId).filter(Boolean)).size;

  // Prepare export data
  const exportData = [
    { metric: 'Total Transactions', value: transactionStats.totalTransactions || summary.totalRows || 0 },
    { metric: 'Successful Transactions', value: transactionStats.successfulTransactions || 0 },
    { metric: 'Pending Transactions', value: transactionStats.pendingTransactions || 0 },
    { metric: 'Total Volume (USD)', value: `$${parseFloat(summary.totalAmountUsd || 0).toLocaleString()}` },
    { metric: 'Fans with Transactions', value: uniqueFans },
    { metric: 'Creators with Transactions', value: uniqueCreators },
    { metric: 'Agents with Transactions', value: uniqueAgents },
  ];

  const exportColumns = [
    { key: 'metric', label: 'Metric' },
    { key: 'value', label: 'Value' }
  ];

  // Chart data for transaction type distribution
  const transactionTypeData = [
    { name: 'Subscription', value: transactionStats.subscriptionTransactions || 0, color: '#8b5cf6' },
    { name: 'PPV', value: transactionStats.ppvTransactions || 0, color: '#3b82f6' },
    { name: 'Tip', value: transactionStats.tipTransactions || 0, color: '#10b981' },
  ];

  // Chart data for transaction status
  const transactionStatusData = [
    { name: 'Success', value: transactionStats.successfulTransactions || 0, color: '#10b981' },
    { name: 'Pending', value: transactionStats.pendingTransactions || 0, color: '#f59e0b' },
  ];

  return (
    <PageTemplate 
      title="Transaction Statistics" 
      subtitle="Comprehensive transaction analytics and breakdown by user type"
      icon={MdReceipt}
      actions={
        <div className="flex gap-3 items-center">
          {/* Refresh Button */}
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

          {/* Export Stats Button */}
          <ExportCSVButton
            data={exportData}
            columns={exportColumns}
            filename={`transaction-statistics-${new Date().toISOString().split('T')[0]}`}
            label="Export Stats"
            variant="primary"
            size="md"
            showIcon={true}
          />
        </div>
      }
    >
      <div className="space-y-8">

        {/* Primary Stats - Transaction Counts by User Type */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdPeople className="w-6 h-6" style={{ color: accentHex }} />
            Transactions by User Type
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Total Transactions"
              value={(transactionStats.totalTransactions || summary.totalRows || 0).toLocaleString()}
              icon={MdReceipt}
              variant="blue"
            />
            <StatCard
              title="Fans with Transactions"
              value={uniqueFans.toLocaleString()}
              change={`${fanTransactions.length} total transactions • Click to view details`}
              icon={MdGroups}
              variant="blue"
              onClick={() => router.push('/admin/transactions/by-role/fan')}
            />
            <StatCard
              title="Creators with Transactions"
              value={uniqueCreators.toLocaleString()}
              change={`${creatorTransactions.length} total transactions • Click to view details`}
              icon={MdPerson}
              variant="purple"
              onClick={() => router.push('/admin/transactions/by-role/creator')}
            />
            <StatCard
              title="Agents with Transactions"
              value={uniqueAgents.toLocaleString()}
              change={`${agentTransactions.length} total transactions • Click to view details`}
              icon={MdSupervisorAccount}
              variant="green"
              onClick={() => router.push('/admin/transactions/by-role/agent')}
            />
          </div>
        </div>

        {/* Transaction Status & Type Stats */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdCheckCircle className="w-6 h-6" style={{ color: accentHex }} />
            Transaction Status & Types
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Successful"
              value={(transactionStats.successfulTransactions || 0).toLocaleString()}
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Pending"
              value={(transactionStats.pendingTransactions || 0).toLocaleString()}
              icon={MdReceipt}
              variant="orange"
            />
            <StatCard
              title="Total Volume"
              value={`$${parseFloat(summary.totalAmountUsd || 0).toLocaleString()}`}
              icon={MdAttachMoney}
              variant="blue"
            />
          </div>
        </div>

        {/* Transaction Type Breakdown */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdCategory className="w-6 h-6" style={{ color: accentHex }} />
            Transaction Types
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Subscriptions"
              value={(transactionStats.subscriptionTransactions || 0).toLocaleString()}
              icon={MdReceipt}
              variant="purple"
            />
            <StatCard
              title="PPV"
              value={(transactionStats.ppvTransactions || 0).toLocaleString()}
              icon={MdReceipt}
              variant="blue"
            />
            <StatCard
              title="Tips"
              value={(transactionStats.tipTransactions || 0).toLocaleString()}
              icon={MdReceipt}
              variant="green"
            />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Transaction Type Distribution Chart */}
          <div
            className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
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
                className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                }}
              >
                <MdCategory className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Transaction Type Distribution</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={transactionTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {transactionTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Transaction Status Distribution */}
          <div
            className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
              borderColor: `rgba(${accentRgb}, 0.2)`,
              boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
            }}
          >
            <div
              className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
              style={{
                background: `linear-gradient(90deg, #10b981, #059669)`,
              }}
            />

            <div className="flex items-center gap-3 mb-6">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
                style={{
                  background: `linear-gradient(135deg, #10b981, #059669)`,
                }}
              >
                <MdCheckCircle className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Transaction Status</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={transactionStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {transactionStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

        </div>

        {/* Detailed Breakdown */}
        <div
          className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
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
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
              }}
            >
              <MdAccountBalance className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900">Transaction Breakdown by Role</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <MdGroups className="w-5 h-5 text-blue-600" />
                <div className="text-xs text-blue-700 uppercase font-semibold">Fans</div>
              </div>
              <div className="text-2xl font-bold text-blue-900">{uniqueFans.toLocaleString()}</div>
              <div className="text-xs text-blue-600 mt-1">
                {fanTransactions.length} transactions
              </div>
            </div>

            <div className="p-4 rounded-xl bg-pink-50 border border-pink-200">
              <div className="flex items-center gap-2 mb-2">
                <MdPerson className="w-5 h-5 text-pink-600" />
                <div className="text-xs text-pink-700 uppercase font-semibold">Creators</div>
              </div>
              <div className="text-2xl font-bold text-pink-900">{uniqueCreators.toLocaleString()}</div>
              <div className="text-xs text-pink-600 mt-1">
                {creatorTransactions.length} transactions
              </div>
            </div>

            <div className="p-4 rounded-xl bg-green-50 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <MdSupervisorAccount className="w-5 h-5 text-green-600" />
                <div className="text-xs text-green-700 uppercase font-semibold">Agents</div>
              </div>
              <div className="text-2xl font-bold text-green-900">{uniqueAgents.toLocaleString()}</div>
              <div className="text-xs text-green-600 mt-1">
                {agentTransactions.length} transactions
              </div>
            </div>

            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
              <div className="flex items-center gap-2 mb-2">
                <MdAccountBalance className="w-5 h-5 text-orange-600" />
                <div className="text-xs text-orange-700 uppercase font-semibold">Platform</div>
              </div>
              <div className="text-2xl font-bold text-orange-900">{platformTransactions.length.toLocaleString()}</div>
              <div className="text-xs text-orange-600 mt-1">
                Platform fees collected
              </div>
            </div>
          </div>
        </div>

      </div>
    </PageTemplate>
  );
}
