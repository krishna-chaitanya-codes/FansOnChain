'use client';

import { useState, useEffect } from 'react';
import { api } from '@/app/api';
import { useAlert } from '@/app/contexts/AlertContext';
import { useTheme } from '@/app/contexts/ThemeContext';
import {
  PageTemplate,
  StatCard
} from '@/app/components/ui';
import ExportCSVButton from '@/app/components/ExportCSV/ExportCSVButton';

const adminApi = api.admin;
import { 
  MdTrendingUp, 
  MdAttachMoney, 
  MdCalendarToday,
  MdShowChart
} from 'react-icons/md';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

export default function RevenueTrendsPage() {
  const { showSuccess, showError } = useAlert();
  const { theme } = useTheme();
  const [trends, setTrends] = useState([]);
  const [period, setPeriod] = useState('monthly');
  const [loading, setLoading] = useState(true);

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getRevenueTrends(period);
      const trendsArray = Array.isArray(data) ? data : [];
      setTrends(trendsArray);
      showSuccess(`Revenue trends loaded (${period})`);
    } catch (error) {
      console.error('❌ Revenue Trends - Error:', error);
      showError('Failed to load revenue trends');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const totalRevenue = trends.reduce((sum, t) => sum + (t.revenue || 0), 0);
  const totalPlatformFee = trends.reduce((sum, t) => sum + (t.platformFee || 0), 0);
  const totalTransactions = trends.reduce((sum, t) => sum + (t.transactions || 0), 0);

  const exportColumns = [
    { key: 'date', label: 'Date' },
    { key: 'revenue', label: 'Revenue' },
    { key: 'platformFee', label: 'Platform Fee' },
    { key: 'transactions', label: 'Transactions' }
  ];

  return (
    <PageTemplate 
      title="Revenue Trends" 
      subtitle="Track revenue performance over time"
      icon={MdTrendingUp}
      actions={
        <div className="flex gap-3 items-center">
          {/* Period Selector with Icon */}
          <div className="relative">
            <MdCalendarToday 
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 transition-colors"
              style={{ color: accentHex }}
            />
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="pl-10 pr-4 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg cursor-pointer appearance-none hover:shadow-xl"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.1), rgba(255, 255, 255, 0.95))`,
                border: `2px solid rgba(${accentRgb}, 0.2)`,
                color: accentHex,
                outline: 'none'
              }}
            >
              <option value="daily">📅 Daily (Last 30 Days)</option>
              <option value="weekly">📊 Weekly (Last 12 Weeks)</option>
              <option value="monthly">📈 Monthly (Last 12 Months)</option>
            </select>
            <svg
              className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors"
              style={{ color: accentHex }}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
          
          {/* Data Points Counter */}
          <div 
            className="px-4 py-2 rounded-xl font-semibold text-sm shadow-md"
            style={{
              background: `rgba(${accentRgb}, 0.08)`,
              color: accentHex
            }}
          >
            <MdShowChart className="w-4 h-4 inline mr-1" />
            {trends.length} data points
          </div>
          
          {/* Export Button */}
          {trends.length > 0 && (
            <ExportCSVButton
              data={trends}
              columns={exportColumns}
              filename={`revenue-trends-${period}-${new Date().toISOString().split('T')[0]}`}
              label="Export CSV"
              variant="primary"
              size="md"
              showIcon={true}
            />
          )}
        </div>
      }
    >
      <div className="space-y-6">

        {/* Beautiful Chart Container with Glass Morphism */}
        <div
          className="rounded-2xl shadow-2xl p-6 transform transition-all backdrop-blur-xl border relative overflow-hidden"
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

          {/* Chart Title with Icon */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  boxShadow: `0 8px 20px rgba(${accentRgb}, 0.3)`,
                }}
              >
                <MdShowChart className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-zinc-900">Revenue Over Time</h3>
                <p className="text-sm text-zinc-600">
                  {period === 'daily' && 'Daily trends for the last 30 days'}
                  {period === 'weekly' && 'Weekly trends for the last 12 weeks'}
                  {period === 'monthly' && 'Monthly trends for the last 12 months'}
                </p>
              </div>
            </div>
            
            {/* Period Badge */}
            <div 
              className="px-4 py-2 rounded-xl font-bold text-sm shadow-md"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                color: 'white'
              }}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </div>
          </div>
          
          {loading ? (
            <div className="h-96 flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
            </div>
          ) : trends.length === 0 ? (
            <div className="h-96 flex items-center justify-center">
              <p className="text-lg font-semibold text-gray-500">No revenue data available</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={trends}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorPlatformFee" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} />
                <YAxis stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
                  }}
                />
                <Legend />
                <Area type="monotone" dataKey="revenue" name="Total Revenue" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                <Area type="monotone" dataKey="platformFee" name="Platform Fee" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorPlatformFee)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Revenue"
            value={`$${totalRevenue.toLocaleString()}`}
            icon={MdAttachMoney}
            variant="blue"
          />

          <StatCard
            title="Total Platform Fees"
            value={`$${totalPlatformFee.toLocaleString()}`}
            icon={MdAttachMoney}
            variant="green"
          />

          <StatCard
            title="Total Transactions"
            value={totalTransactions.toLocaleString()}
            icon={MdTrendingUp}
            variant="purple"
          />
        </div>
      </div>
    </PageTemplate>
  );
}
