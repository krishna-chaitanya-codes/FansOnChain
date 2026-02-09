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
import DateRangePicker from '@/app/components/DateRangePicker/DateRangePicker';
import ExportCSVButton from '@/app/components/ExportCSV/ExportCSVButton';
import {
  MdAccountBalance,
  MdAttachMoney,
  MdReceipt,
  MdRefresh,
  MdTrendingUp,
  MdArrowBack,
  MdFilterList,
  MdCalendarToday,
  MdBarChart,
  MdPieChart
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
  CartesianGrid,
  Area,
  AreaChart
} from 'recharts';

const adminApi = api.admin;

const COLORS = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

export default function PlatformFeesPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [feesData, setFeesData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    groupBy: 'day' // 'day' or 'month'
  });
  
  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      params.groupBy = filters.groupBy;
      
      const response = await adminApi.getPlatformFees(params);
      setFeesData(response);
      showSuccess('Platform fees loaded');
    } catch (error) {
      console.error('❌ Platform Fees - Error:', error);
      showError('Failed to load platform fees');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.groupBy]);

  const handleDateRangeChange = (startDate, endDate) => {
    setFilters(prev => ({
      ...prev,
      startDate: startDate || '',
      endDate: endDate || ''
    }));
  };

  const handleGroupByChange = (groupBy) => {
    setFilters(prev => ({ ...prev, groupBy }));
  };

  // Apply date filters
  useEffect(() => {
    if (filters.startDate || filters.endDate) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.startDate, filters.endDate]);

  // Prepare chart data
  const feesByPeriodData = (feesData?.feesByPeriod || []).map(item => ({
    period: item.period,
    fees: parseFloat(item.feeCrypto || '0'), // Use crypto instead of USD
    crypto: parseFloat(item.feeCrypto || '0'),
    count: item.transactionCount
  }));

  const feesByTypeData = (feesData?.feesByType || []).map(item => ({
    name: item.transactionType.toUpperCase(),
    value: parseFloat(item.feeCrypto || '0'), // Use crypto instead of USD
    crypto: parseFloat(item.feeCrypto || '0'),
    count: item.transactionCount
  }));

  // Export data
  const exportColumns = [
    { key: 'period', label: 'Period' },
    { key: 'crypto', label: 'Fees (Crypto)' },
    { key: 'count', label: 'Transaction Count' }
  ];

  const exportData = feesByPeriodData.map(item => ({
    period: item.period,
    crypto: item.crypto.toFixed(8),
    count: item.count
  }));

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div
          className="bg-white p-4 rounded-xl shadow-2xl border-2"
          style={{
            borderColor: `rgba(${accentRgb}, 0.3)`,
            boxShadow: `0 10px 40px rgba(${accentRgb}, 0.2)`
          }}
        >
          <p className="font-bold text-zinc-900 mb-2">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              <span className="font-semibold">{entry.name}:</span>{' '}
              {entry.value.toFixed(8)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading && !feesData) {
    return (
      <PageTemplate 
        title="Platform Revenue" 
        subtitle="Loading..."
        icon={MdAccountBalance}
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
      title="Platform Revenue" 
      subtitle="Total platform fees collected and revenue analytics"
      icon={MdAccountBalance}
      actions={
        <div className="flex gap-3 items-center">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-all flex items-center gap-2 shadow-sm hover:shadow-md"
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
      <div className="space-y-8">
        
        {/* Summary Cards with Enhanced Styling */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Fees (Crypto)"
            value={feesData?.totalFeeCrypto || '0.00000000'}
            icon={MdAttachMoney}
            variant="blue"
            importance="high"
          />
          <StatCard
            title="Total Transactions"
            value={(feesData?.transactionCount || 0).toLocaleString()}
            icon={MdReceipt}
            variant="purple"
            importance="high"
          />
        </div>

        {/* Enhanced Filters Section */}
        <div
          className="rounded-2xl shadow-2xl p-6 border relative overflow-hidden transform transition-all"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
            boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15), 0 0 0 1px rgba(${accentRgb}, 0.1)`,
          }}
        >
          {/* Decorative gradient overlay */}
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
            }}
          />

          {/* Filter Header */}
          <div className="flex items-center gap-3 mb-6 relative z-10">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                boxShadow: `0 8px 20px rgba(${accentRgb}, 0.3)`,
              }}
            >
              <MdFilterList className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Filters & Controls</h3>
              <p className="text-sm text-zinc-600">Customize your revenue analytics view</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-3 flex items-center gap-2">
                <MdCalendarToday className="w-4 h-4" style={{ color: accentHex }} />
                Date Range
              </label>
              <DateRangePicker
                startDate={filters.startDate}
                endDate={filters.endDate}
                onDateChange={handleDateRangeChange}
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-3 flex items-center gap-2">
                <MdBarChart className="w-4 h-4" style={{ color: accentHex }} />
                Group By
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => handleGroupByChange('day')}
                  className={`px-6 py-3 rounded-xl text-sm font-semibold transition-all shadow-md hover:shadow-lg ${
                    filters.groupBy === 'day'
                      ? 'text-white shadow-lg'
                      : 'bg-white text-zinc-700 border-2 border-zinc-200 hover:border-opacity-50'
                  }`}
                  style={
                    filters.groupBy === 'day'
                      ? {
                          background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                          boxShadow: `0 4px 15px rgba(${accentRgb}, 0.4)`,
                        }
                      : {}
                  }
                >
                  Daily
                </button>
                <button
                  onClick={() => handleGroupByChange('month')}
                  className={`px-6 py-3 rounded-xl text-sm font-semibold transition-all shadow-md hover:shadow-lg ${
                    filters.groupBy === 'month'
                      ? 'text-white shadow-lg'
                      : 'bg-white text-zinc-700 border-2 border-zinc-200 hover:border-opacity-50'
                  }`}
                  style={
                    filters.groupBy === 'month'
                      ? {
                          background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                          boxShadow: `0 4px 15px rgba(${accentRgb}, 0.4)`,
                        }
                      : {}
                  }
                >
                  Monthly
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Fees Over Time - Enhanced Chart */}
        {feesByPeriodData.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  }}
                >
                  <MdTrendingUp className="w-6 h-6 text-white" />
                </div>
                Fees Over Time ({filters.groupBy === 'day' ? 'Daily' : 'Monthly'})
              </h2>
              {exportData.length > 0 && (
                <ExportCSVButton
                  data={exportData}
                  columns={exportColumns}
                  filename={`platform-fees-${filters.groupBy}-${new Date().toISOString().split('T')[0]}`}
                  label="Export Data"
                  variant="secondary"
                  size="md"
                  showIcon={true}
                />
              )}
            </div>
            
            <div
              className="rounded-2xl shadow-2xl p-6 border relative overflow-hidden transform transition-all backdrop-blur-xl"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
                borderColor: `rgba(${accentRgb}, 0.2)`,
                boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15), 0 0 0 1px rgba(${accentRgb}, 0.1)`,
              }}
            >
              {/* Decorative gradient overlay */}
              <div
                className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
                style={{
                  background: `linear-gradient(90deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                }}
              />

              <div className="relative z-10">
                <ResponsiveContainer width="100%" height={350}>
                  <AreaChart data={feesByPeriodData}>
                    <defs>
                      <linearGradient id="colorFees" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={accentHex} stopOpacity={0.3}/>
                        <stop offset="95%" stopColor={accentHex} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.5} />
                    <XAxis 
                      dataKey="period" 
                      stroke="#6b7280"
                      style={{ fontSize: '12px', fontWeight: 500 }}
                    />
                    <YAxis 
                      stroke="#6b7280"
                      style={{ fontSize: '12px', fontWeight: 500 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend 
                      wrapperStyle={{ paddingTop: '20px' }}
                      iconType="circle"
                    />
                    <Area
                      type="monotone"
                      dataKey="fees"
                      stroke={accentHex}
                      strokeWidth={3}
                      fill="url(#colorFees)"
                      name="Fees (Crypto)"
                      dot={{ fill: accentHex, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Fees by Transaction Type - Enhanced Pie Chart */}
        {feesByTypeData.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-6 text-zinc-900 flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                }}
              >
                <MdPieChart className="w-6 h-6 text-white" />
              </div>
              Fees by Transaction Type
            </h2>
            
            <div
              className="rounded-2xl shadow-2xl p-6 border relative overflow-hidden transform transition-all backdrop-blur-xl"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
                borderColor: `rgba(${accentRgb}, 0.2)`,
                boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15), 0 0 0 1px rgba(${accentRgb}, 0.1)`,
              }}
            >
              {/* Decorative gradient overlay */}
              <div
                className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
                style={{
                  background: `linear-gradient(90deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                }}
              />

              <div className="relative z-10">
                <ResponsiveContainer width="100%" height={350}>
                  <PieChart>
                    <Pie
                      data={feesByTypeData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent, value }) => 
                        `${name}\n${(percent * 100).toFixed(1)}% ($${value.toFixed(2)})`
                      }
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      animationBegin={0}
                      animationDuration={800}
                    >
                      {feesByTypeData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={COLORS[index % COLORS.length]}
                          stroke={COLORS[index % COLORS.length]}
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value) => `${value.toFixed(8)}`}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: `2px solid rgba(${accentRgb}, 0.2)`,
                        borderRadius: '12px',
                        boxShadow: `0 10px 40px rgba(${accentRgb}, 0.2)`
                      }}
                    />
                    <Legend 
                      wrapperStyle={{ paddingTop: '20px' }}
                      iconType="circle"
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Breakdown Table */}
        {feesByPeriodData.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-6 text-zinc-900 flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                }}
              >
                <MdReceipt className="w-6 h-6 text-white" />
              </div>
              Detailed Breakdown
            </h2>
            
            <div
              className="rounded-2xl shadow-2xl border overflow-hidden"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
                borderColor: `rgba(${accentRgb}, 0.2)`,
                boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
              }}
            >
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr
                      style={{
                        background: `linear-gradient(135deg, rgba(${accentRgb}, 0.1), rgba(${accentRgb}, 0.05))`,
                      }}
                    >
                      <th className="px-6 py-4 text-left text-sm font-bold text-zinc-900">Period</th>
                      <th className="px-6 py-4 text-right text-sm font-bold text-zinc-900">Fees (Crypto)</th>
                      <th className="px-6 py-4 text-right text-sm font-bold text-zinc-900">Transactions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feesByPeriodData.map((item, index) => (
                      <tr
                        key={item.period}
                        className={`border-t border-zinc-100 hover:bg-white transition-colors ${
                          index % 2 === 0 ? 'bg-white/50' : 'bg-transparent'
                        }`}
                      >
                        <td className="px-6 py-4 text-sm font-semibold text-zinc-900">
                          {item.period}
                        </td>
                        <td className="px-6 py-4 text-right text-sm font-bold text-green-600">
                          {item.crypto.toFixed(8)}
                        </td>
                        <td className="px-6 py-4 text-right text-sm text-zinc-600">
                          {item.count.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Enhanced Empty State */}
        {!loading && (!feesData || feesData.transactionCount === 0) && (
          <div
            className="rounded-2xl shadow-xl p-12 border text-center"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.05) 0%, rgba(255, 255, 255, 0.95) 100%)`,
              borderColor: `rgba(${accentRgb}, 0.2)`,
            }}
          >
            <div
              className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-6"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.1), rgba(${accentRgb}, 0.05))`,
              }}
            >
              <MdAccountBalance className="w-10 h-10" style={{ color: accentHex }} />
            </div>
            <h3 className="text-2xl font-bold text-zinc-900 mb-3">
              No platform fees found
            </h3>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">
              Platform fees will appear here once transactions are processed. Check back later or adjust your date range filters.
            </p>
          </div>
        )}

      </div>
    </PageTemplate>
  );
}
