'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  DataTable,
  StatCard
} from '@/app/components/ui';
import DateRangePicker from '@/app/components/DateRangePicker/DateRangePicker';
import {
  MdSupervisorAccount,
  MdAttachMoney,
  MdReceipt,
  MdPerson,
  MdRefresh,
  MdArrowBack,
  MdTrendingUp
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

const adminApi = api.admin;

const COLORS = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6'];

export default function AgentEarningsPage() {
  const router = useRouter();
  const params = useParams();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const agentId = params?.agentId;
  const [earningsData, setEarningsData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Date filters
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  
  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    if (!agentId) return;
    
    setLoading(true);
    try {
      const params = {};
      if (dateRange.startDate) params.startDate = dateRange.startDate;
      if (dateRange.endDate) params.endDate = dateRange.endDate;
      
      const response = await adminApi.getAgentEarnings(agentId, params);
      setEarningsData(response);
      showSuccess('Agent earnings loaded');
    } catch (error) {
      console.error('❌ Agent Earnings - Error:', error);
      showError('Failed to load agent earnings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentId, dateRange.startDate, dateRange.endDate]);

  const handleDateRangeChange = (startDate, endDate) => {
    setDateRange({
      startDate: startDate || '',
      endDate: endDate || ''
    });
  };

  // Prepare chart data
  const earningsByCreatorData = (earningsData?.earningsByCreator || []).map(item => ({
    name: item.creatorName || 'Unknown',
    value: parseFloat(item.earningsCrypto || '0'), // Use crypto instead of USD
    crypto: parseFloat(item.earningsCrypto || '0')
  }));

  const earningsByTypeData = (earningsData?.earningsByType || []).map(item => ({
    name: item.transactionType.toUpperCase(),
    value: parseFloat(item.earningsCrypto || '0'), // Use crypto instead of USD
    crypto: parseFloat(item.earningsCrypto || '0'),
    count: item.transactionCount
  }));

  // Prepare table data for earnings by creator
  const creatorTableData = (earningsData?.earningsByCreator || []).map((item, index) => ({
    id: `${item.creatorId}-${index}`,
    creatorName: item.creatorName || 'Unknown',
    creatorId: item.creatorId,
    earningsCrypto: parseFloat(item.earningsCrypto || '0'),
    earningsUsd: parseFloat(item.earningsUsd || '0'),
    transactionCount: item.transactionCount,
    rawItem: item
  }));

  if (loading && !earningsData) {
    return (
      <PageTemplate 
        title="Agent Earnings" 
        subtitle="Loading..."
        icon={MdSupervisorAccount}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  return (
    <PageTemplate 
      title={`Agent Earnings: ${earningsData?.agentName || 'Loading...'}`}
      subtitle="Detailed earnings breakdown by creator and transaction type"
      icon={MdSupervisorAccount}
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
        
        {/* Agent Info Header */}
        <div
          className="rounded-2xl shadow-xl p-6 border"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center text-white font-bold text-2xl"
                style={{
                  background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                }}
              >
                <MdSupervisorAccount className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-zinc-900">
                  {earningsData?.agentName || 'Unknown Agent'}
                </h3>
                <p className="text-sm text-zinc-600">Agent ID: {agentId}</p>
              </div>
            </div>
            
            {/* Date Range Filter */}
            <div className="flex items-center gap-4">
              <DateRangePicker
                startDate={dateRange.startDate}
                endDate={dateRange.endDate}
                onDateChange={handleDateRangeChange}
              />
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <StatCard
            title="Total Earnings (Crypto)"
            value={earningsData?.totalEarningsCrypto || '0.00000000'}
            icon={MdAttachMoney}
            variant="blue"
          />
          <StatCard
            title="Total Transactions"
            value={(earningsData?.transactionCount || 0).toLocaleString()}
            icon={MdReceipt}
            variant="purple"
          />
        </div>

        {/* Earnings by Creator */}
        {earningsByCreatorData.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
              <MdPerson className="w-6 h-6" style={{ color: accentHex }} />
              Earnings by Creator
            </h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart */}
              <div
                className="rounded-2xl shadow-xl p-6 border"
                style={{
                  background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
                  borderColor: `rgba(${accentRgb}, 0.2)`,
                }}
              >
                <h3 className="text-lg font-bold text-zinc-900 mb-4">Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={earningsByCreatorData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {earningsByCreatorData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value.toFixed(8)}`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              
              {/* Table */}
              <div
                className="rounded-2xl shadow-xl p-6 border"
                style={{
                  background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
                  borderColor: `rgba(${accentRgb}, 0.2)`,
                }}
              >
                <h3 className="text-lg font-bold text-zinc-900 mb-4">Details</h3>
                <DataTable
                  data={creatorTableData}
                  showSerialNumber={false}
                  selectable={false}
                  columns={[
                    {
                      key: 'creatorName',
                      label: 'CREATOR',
                      render: (row) => (
                        <div>
                          <span className="font-semibold text-zinc-900">{row.creatorName}</span>
                          <p className="text-xs text-zinc-500">ID: {row.creatorId}</p>
                        </div>
                      )
                    },
                    {
                      key: 'earningsCrypto',
                      label: 'EARNINGS (CRYPTO)',
                      render: (row) => (
                        <span className="font-bold text-green-600">
                          {row.earningsCrypto.toFixed(8)}
                        </span>
                      )
                    },
                    {
                      key: 'transactionCount',
                      label: 'TRANSACTIONS',
                      render: (row) => (
                        <span className="text-zinc-600">{row.transactionCount}</span>
                      )
                    },
                    {
                      key: 'actions',
                      label: 'ACTIONS',
                      render: (row) => (
                        <button
                          onClick={() => router.push(`/admin/transactions/creators/${row.creatorId}/earnings`)}
                          className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold transition-all"
                        >
                          View Creator
                        </button>
                      )
                    }
                  ]}
                />
              </div>
            </div>
          </div>
        )}

        {/* Earnings by Type */}
        {earningsByTypeData.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
              <MdTrendingUp className="w-6 h-6" style={{ color: accentHex }} />
              Earnings by Transaction Type
            </h2>
            
            <div
              className="rounded-2xl shadow-xl p-6 border"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
                borderColor: `rgba(${accentRgb}, 0.2)`,
              }}
            >
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={earningsByTypeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
                  <Legend />
                  <Bar dataKey="value" fill={accentHex} name="Earnings (Crypto)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && (!earningsData || earningsData.transactionCount === 0) && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mb-4">
              <MdSupervisorAccount className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-xl font-semibold text-zinc-900 mb-2">
              No earnings found
            </h3>
            <p className="text-sm text-zinc-500">
              This agent has not earned any commissions yet
            </p>
          </div>
        )}

      </div>
    </PageTemplate>
  );
}

