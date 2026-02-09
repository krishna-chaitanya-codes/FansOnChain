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
  MdSubscriptions,
  MdCheckCircle,
  MdCancel,
  MdAttachMoney,
  MdTrendingUp,
  MdRefresh,
  MdToday,
  MdDateRange,
  MdCalendarMonth,
  MdBlock
} from 'react-icons/md';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip
} from 'recharts';

export default function SubscriptionStatisticsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    setLoading(true);
    try {
      // apiData returns response.data directly
      const data = await adminApi.getSubscriptions();
      setStats(data || {});
      showSuccess('Subscription statistics loaded');
    } catch (error) {
      console.error('❌ Subscription Stats - Error:', error);
      showError('Failed to load subscription statistics');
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
      <PageTemplate title="Subscription Statistics" subtitle="Loading...">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  const subStats = stats || {};

  // Prepare export data
  const exportData = [
    { metric: 'Total Subscriptions', value: subStats.totalSubscriptions || 0 },
    { metric: 'Active Subscriptions', value: subStats.activeSubscriptions || 0 },
    { metric: 'Expired Subscriptions', value: subStats.expiredSubscriptions || 0 },
    { metric: 'Cancelled Subscriptions', value: subStats.cancelledSubscriptions || 0 },
    { metric: 'New Today', value: subStats.newSubscriptionsToday || 0 },
    { metric: 'New This Week', value: subStats.newSubscriptionsThisWeek || 0 },
    { metric: 'New This Month', value: subStats.newSubscriptionsThisMonth || 0 },
    { metric: 'Average Value', value: `$${subStats.averageSubscriptionValue || 0}` },
  ];

  const exportColumns = [
    { key: 'metric', label: 'Metric' },
    { key: 'value', label: 'Value' }
  ];

  // Chart data for subscription status
  const subscriptionStatusData = [
    { name: 'Active', value: subStats.activeSubscriptions || 0, color: '#10b981' },
    { name: 'Expired', value: subStats.expiredSubscriptions || 0, color: '#f59e0b' },
    { name: 'Cancelled', value: subStats.cancelledSubscriptions || 0, color: '#ef4444' }
  ];

  return (
    <PageTemplate 
      title="Subscription Statistics" 
      subtitle="Platform subscription analytics and revenue"
      icon={MdSubscriptions}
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
            filename={`subscription-statistics-${new Date().toISOString().split('T')[0]}`}
            label="Export Stats"
            variant="primary"
            size="md"
            showIcon={true}
          />
        </div>
      }
    >
      <div className="space-y-8">

        {/* Primary Stats - Subscription Overview */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdSubscriptions className="w-6 h-6" style={{ color: accentHex }} />
            Subscription Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Total Subscriptions"
              value={(subStats.totalSubscriptions || 0).toLocaleString()}
              change="All time"
              icon={MdSubscriptions}
              variant="blue"
            />
            <StatCard
              title="Active"
              value={(subStats.activeSubscriptions || 0).toLocaleString()}
              change={`${subStats.totalSubscriptions > 0 ? ((subStats.activeSubscriptions / subStats.totalSubscriptions) * 100).toFixed(0) : 0}% active rate`}
              icon={MdCheckCircle}
              variant="green"
              onClick={() => router.push('/admin/subscriptions/active')}
            />
            <StatCard
              title="Expired"
              value={(subStats.expiredSubscriptions || 0).toLocaleString()}
              change={`${subStats.totalSubscriptions > 0 ? ((subStats.expiredSubscriptions / subStats.totalSubscriptions) * 100).toFixed(0) : 0}% expired`}
              icon={MdCancel}
              variant="orange"
              onClick={() => router.push('/admin/subscriptions/expired')}
            />
            <StatCard
              title="Cancelled"
              value={(subStats.cancelledSubscriptions || 0).toLocaleString()}
              change="User cancellations"
              icon={MdBlock}
              variant="rose"
            />
          </div>
        </div>

        {/* New Subscriptions Trend */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdTrendingUp className="w-6 h-6" style={{ color: accentHex }} />
            New Subscriptions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="New Today"
              value={`+${(subStats.newSubscriptionsToday || 0).toLocaleString()}`}
              icon={MdToday}
              variant="blue"
            />
            <StatCard
              title="New This Week"
              value={`+${(subStats.newSubscriptionsThisWeek || 0).toLocaleString()}`}
              icon={MdDateRange}
              variant="green"
            />
            <StatCard
              title="New This Month"
              value={`+${(subStats.newSubscriptionsThisMonth || 0).toLocaleString()}`}
              icon={MdCalendarMonth}
              variant="purple"
            />
          </div>
        </div>

        {/* Revenue Metric */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdAttachMoney className="w-6 h-6" style={{ color: accentHex }} />
            Subscription Revenue
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
            <StatCard
              title="Average Subscription Value"
              value={`$${(subStats.averageSubscriptionValue || 0).toFixed(2)}`}
              change="Per subscription"
              icon={MdAttachMoney}
              variant="green"
            />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Subscription Status Distribution */}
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
                <MdSubscriptions className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Status Distribution</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={subscriptionStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {subscriptionStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Detailed Statistics */}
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
              <h3 className="text-lg font-bold text-zinc-900">Subscription Breakdown</h3>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-green-50 border border-green-200">
                <div className="flex items-center gap-2 mb-2">
                  <MdCheckCircle className="w-5 h-5 text-green-600" />
                  <div className="text-xs text-green-700 uppercase font-semibold">Active</div>
                </div>
                <div className="text-2xl font-bold text-green-900">{(subStats.activeSubscriptions || 0).toLocaleString()}</div>
                <div className="text-xs text-green-600 mt-1">
                  {subStats.totalSubscriptions > 0 ? (((subStats.activeSubscriptions || 0) / subStats.totalSubscriptions) * 100).toFixed(1) : 0}% of total
                </div>
              </div>

              <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
                <div className="flex items-center gap-2 mb-2">
                  <MdCancel className="w-5 h-5 text-orange-600" />
                  <div className="text-xs text-orange-700 uppercase font-semibold">Expired</div>
                </div>
                <div className="text-2xl font-bold text-orange-900">{(subStats.expiredSubscriptions || 0).toLocaleString()}</div>
                <div className="text-xs text-orange-600 mt-1">
                  {subStats.totalSubscriptions > 0 ? (((subStats.expiredSubscriptions || 0) / subStats.totalSubscriptions) * 100).toFixed(1) : 0}% of total
                </div>
              </div>

              <div className="p-4 rounded-xl bg-red-50 border border-red-200">
                <div className="flex items-center gap-2 mb-2">
                  <MdBlock className="w-5 h-5 text-red-600" />
                  <div className="text-xs text-red-700 uppercase font-semibold">Cancelled</div>
                </div>
                <div className="text-2xl font-bold text-red-900">{(subStats.cancelledSubscriptions || 0).toLocaleString()}</div>
                <div className="text-xs text-red-600 mt-1">
                  {subStats.totalSubscriptions > 0 ? (((subStats.cancelledSubscriptions || 0) / subStats.totalSubscriptions) * 100).toFixed(1) : 0}% of total
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Summary Statistics Grid */}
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
              <MdAttachMoney className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900">Key Metrics</h3>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Total Subs</div>
              <div className="text-2xl font-bold text-zinc-900">{(subStats.totalSubscriptions || 0).toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Active Rate</div>
              <div className="text-2xl font-bold text-green-600">
                {subStats.totalSubscriptions > 0 ? (((subStats.activeSubscriptions || 0) / subStats.totalSubscriptions) * 100).toFixed(0) : 0}%
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Avg Value</div>
              <div className="text-2xl font-bold text-blue-600">${(subStats.averageSubscriptionValue || 0).toFixed(2)}</div>
            </div>
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Monthly MRR</div>
              <div className="text-2xl font-bold text-purple-600">
                ${((subStats.activeSubscriptions || 0) * (subStats.averageSubscriptionValue || 0)).toFixed(2)}
              </div>
            </div>
          </div>
        </div>

      </div>
    </PageTemplate>
  );
}
