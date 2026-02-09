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
  MdArticle,
  MdCheckCircle,
  MdPending,
  MdWarning,
  MdRefresh,
  MdCancel,
  MdToday,
  MdDateRange,
  MdCalendarMonth
} from 'react-icons/md';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip
} from 'recharts';

export default function ContentStatisticsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError, showWarning } = useAlert();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    setLoading(true);
    try {
      // apiData returns response.data directly
      const data = await adminApi.getContent();
      
      setStats(data || {});
      
      if ((data?.pendingContent || 0) > 50) {
        showWarning(`${data.pendingContent} items pending moderation`);
      } else {
        showSuccess('Content statistics loaded');
      }
    } catch (error) {
      console.error('❌ Content Stats - Error:', error);
      showError('Failed to load content statistics');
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
      <PageTemplate title="Content Statistics" subtitle="Loading...">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  const contentStats = stats || {};

  // Prepare export data
  const exportData = [
    { metric: 'Total Content', value: contentStats.totalContent || 0 },
    { metric: 'Approved Content', value: contentStats.approvedContent || 0 },
    { metric: 'Pending Content', value: contentStats.pendingContent || 0 },
    { metric: 'Rejected Content', value: contentStats.rejectedContent || 0 },
    { metric: 'Content Today', value: contentStats.contentToday || 0 },
    { metric: 'Content This Week', value: contentStats.contentThisWeek || 0 },
    { metric: 'Content This Month', value: contentStats.contentThisMonth || 0 },
  ];

  const exportColumns = [
    { key: 'metric', label: 'Metric' },
    { key: 'value', label: 'Value' }
  ];

  // Chart data
  const contentStatusData = [
    { name: 'Approved', value: contentStats.approvedContent || 0, color: '#10b981' },
    { name: 'Pending', value: contentStats.pendingContent || 0, color: '#f59e0b' },
    { name: 'Rejected', value: contentStats.rejectedContent || 0, color: '#ef4444' }
  ];

  return (
    <PageTemplate 
      title="Content Statistics" 
      subtitle="Platform content analytics and moderation status"
      icon={MdArticle}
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
            filename={`content-statistics-${new Date().toISOString().split('T')[0]}`}
            label="Export Stats"
            variant="primary"
            size="md"
            showIcon={true}
          />
        </div>
      }
    >
      <div className="space-y-8">

        {/* Alert Banner for High Pending Count */}
        {(contentStats.pendingContent || 0) > 50 && (
          <div
            className="p-6 rounded-xl border-l-4 shadow-md cursor-pointer hover:shadow-xl transition-all"
            style={{
              background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.08), rgba(255, 255, 255, 0.95))',
              borderColor: '#f59e0b'
            }}
            onClick={() => router.push('/admin/content/pending')}
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-orange-500 flex items-center justify-center">
                <MdWarning className="w-9 h-9 text-white animate-pulse" />
              </div>
              <div className="flex-1">
                <h4 className="font-extrabold text-2xl text-orange-900 mb-1">
                  {contentStats.pendingContent} Items Pending Moderation
                </h4>
                <p className="text-sm font-semibold text-orange-700">
                  High volume - Review needed
                </p>
              </div>
              <div className="px-6 py-3 bg-orange-500 rounded-xl font-extrabold text-white hover:bg-orange-600 transition-colors">
                Review Now →
              </div>
            </div>
          </div>
        )}

        {/* Primary Stats - Content Overview */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdArticle className="w-6 h-6" style={{ color: accentHex }} />
            Content Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Total Content"
              value={(contentStats.totalContent || 0).toLocaleString()}
              change="All platform content"
              icon={MdArticle}
              variant="blue"
            />
            <StatCard
              title="Approved"
              value={(contentStats.approvedContent || 0).toLocaleString()}
              change={`${contentStats.totalContent > 0 ? (((contentStats.approvedContent || 0) / contentStats.totalContent) * 100).toFixed(0) : 0}% approval rate`}
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Pending Review"
              value={(contentStats.pendingContent || 0).toLocaleString()}
              change="Awaiting moderation"
              icon={MdPending}
              variant="orange"
              onClick={() => router.push('/admin/content/pending')}
            />
            <StatCard
              title="Rejected"
              value={(contentStats.rejectedContent || 0).toLocaleString()}
              change={`${contentStats.totalContent > 0 ? (((contentStats.rejectedContent || 0) / contentStats.totalContent) * 100).toFixed(0) : 0}% rejection rate`}
              icon={MdCancel}
              variant="rose"
            />
          </div>
        </div>

        {/* New Content Trend */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdArticle className="w-6 h-6" style={{ color: accentHex }} />
            New Content Uploads
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Uploaded Today"
              value={`+${(contentStats.contentToday || 0).toLocaleString()}`}
              icon={MdToday}
              variant="blue"
            />
            <StatCard
              title="This Week"
              value={`+${(contentStats.contentThisWeek || 0).toLocaleString()}`}
              icon={MdDateRange}
              variant="green"
            />
            <StatCard
              title="This Month"
              value={`+${(contentStats.contentThisMonth || 0).toLocaleString()}`}
              icon={MdCalendarMonth}
              variant="purple"
            />
          </div>
        </div>

        {/* Content Status Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Status Distribution */}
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
                <MdArticle className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Content Status Distribution</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={contentStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {contentStatusData.map((entry, index) => (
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
              <h3 className="text-lg font-bold text-zinc-900">Content Breakdown</h3>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-green-50 border border-green-200">
                <div className="flex items-center gap-2 mb-2">
                  <MdCheckCircle className="w-5 h-5 text-green-600" />
                  <div className="text-xs text-green-700 uppercase font-semibold">Approved</div>
                </div>
                <div className="text-2xl font-bold text-green-900">{(contentStats.approvedContent || 0).toLocaleString()}</div>
                <div className="text-xs text-green-600 mt-1">
                  {contentStats.totalContent > 0 ? (((contentStats.approvedContent || 0) / contentStats.totalContent) * 100).toFixed(1) : 0}% of total
                </div>
              </div>

              <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
                <div className="flex items-center gap-2 mb-2">
                  <MdPending className="w-5 h-5 text-orange-600" />
                  <div className="text-xs text-orange-700 uppercase font-semibold">Pending</div>
                </div>
                <div className="text-2xl font-bold text-orange-900">{(contentStats.pendingContent || 0).toLocaleString()}</div>
                <div className="text-xs text-orange-600 mt-1">
                  {contentStats.totalContent > 0 ? (((contentStats.pendingContent || 0) / contentStats.totalContent) * 100).toFixed(1) : 0}% of total
                </div>
              </div>

              <div className="p-4 rounded-xl bg-red-50 border border-red-200">
                <div className="flex items-center gap-2 mb-2">
                  <MdCancel className="w-5 h-5 text-red-600" />
                  <div className="text-xs text-red-700 uppercase font-semibold">Rejected</div>
                </div>
                <div className="text-2xl font-bold text-red-900">{(contentStats.rejectedContent || 0).toLocaleString()}</div>
                <div className="text-xs text-red-600 mt-1">
                  {contentStats.totalContent > 0 ? (((contentStats.rejectedContent || 0) / contentStats.totalContent) * 100).toFixed(1) : 0}% of total
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </PageTemplate>
  );
}
