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
import DateRangePicker from '@/app/components/DateRangePicker/DateRangePicker';
import {
  MdPerson,
  MdAttachMoney,
  MdReceipt,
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
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';

const adminApi = api.admin;

const COLORS = ['#3b82f6', '#ec4899', '#10b981'];

export default function CreatorEarningsPage() {
  const router = useRouter();
  const params = useParams();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const creatorId = params?.creatorId;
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
    if (!creatorId) return;
    
    setLoading(true);
    try {
      const params = {};
      if (dateRange.startDate) params.startDate = dateRange.startDate;
      if (dateRange.endDate) params.endDate = dateRange.endDate;
      
      const response = await adminApi.getCreatorEarnings(creatorId, params);
      setEarningsData(response);
      showSuccess('Creator earnings loaded');
    } catch (error) {
      console.error('❌ Creator Earnings - Error:', error);
      showError('Failed to load creator earnings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creatorId, dateRange.startDate, dateRange.endDate]);

  const handleDateRangeChange = (startDate, endDate) => {
    setDateRange({
      startDate: startDate || '',
      endDate: endDate || ''
    });
  };

  // Prepare chart data
  const earningsByTypeData = (earningsData?.earningsByType || []).map(item => ({
    name: item.transactionType.toUpperCase(),
    value: parseFloat(item.earningsCrypto || '0'), // Use crypto instead of USD
    crypto: parseFloat(item.earningsCrypto || '0'),
    count: item.transactionCount
  }));

  const earningsByPeriodData = (earningsData?.earningsByPeriod || []).map(item => ({
    period: item.period,
    earnings: parseFloat(item.earningsCrypto || '0'), // Use crypto instead of USD
    crypto: parseFloat(item.earningsCrypto || '0'),
    count: item.transactionCount
  }));

  if (loading && !earningsData) {
    return (
      <PageTemplate 
        title="Creator Earnings" 
        subtitle="Loading..."
        icon={MdPerson}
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
      title={`Creator Earnings: ${earningsData?.creatorName || 'Loading...'}`}
      subtitle="Detailed earnings breakdown by type and time period"
      icon={MdPerson}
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
        
        {/* Creator Info Header */}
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
                <MdPerson className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-zinc-900">
                  {earningsData?.creatorName || 'Unknown Creator'}
                </h3>
                <p className="text-sm text-zinc-600">Creator ID: {creatorId}</p>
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
                <PieChart>
                  <Pie
                    data={earningsByTypeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {earningsByTypeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                    <Tooltip formatter={(value) => `${value.toFixed(8)}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Monthly Earnings Trend */}
        {earningsByPeriodData.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
              <MdTrendingUp className="w-6 h-6" style={{ color: accentHex }} />
              Monthly Earnings Trend
            </h2>
            
            <div
              className="rounded-2xl shadow-xl p-6 border"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
                borderColor: `rgba(${accentRgb}, 0.2)`,
              }}
            >
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={earningsByPeriodData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                    <Tooltip formatter={(value) => `${value.toFixed(8)}`} />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="earnings" 
                    stroke={accentHex} 
                    strokeWidth={2}
                    name="Earnings (Crypto)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && (!earningsData || earningsData.transactionCount === 0) && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mb-4">
              <MdPerson className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-xl font-semibold text-zinc-900 mb-2">
              No earnings found
            </h3>
            <p className="text-sm text-zinc-500">
              This creator has not received any payments yet
            </p>
          </div>
        )}

      </div>
    </PageTemplate>
  );
}

