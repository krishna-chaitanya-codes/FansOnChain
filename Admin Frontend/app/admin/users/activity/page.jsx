'use client';

import { useState, useEffect } from 'react';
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
  MdLocalActivity,
  MdLogin,
  MdLogout,
  MdUpload,
  MdShoppingCart,
  MdSettings,
  MdRefresh,
  MdTrendingUp,
  MdPeople,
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
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line
} from 'recharts';

export default function UserActivityPage() {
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
      const data = await adminApi.getDashboard();
      setStats(data?.userStats || data || {});
      showSuccess('User activity loaded');
    } catch (error) {
      console.error('❌ User Activity - Error:', error);
      showError('Failed to load user activity');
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
      <PageTemplate title="User Activity" subtitle="Loading...">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  const userStats = stats || {};

  // Mock activity data (replace with real API data)
  const activityTypeData = [
    { name: 'Logins', value: (userStats.activeUsers || 0) * 3, color: '#3b82f6' },
    { name: 'Content Upload', value: Math.floor((userStats.totalCreators || 0) * 2.5), color: '#ec4899' },
    { name: 'Purchases', value: Math.floor((userStats.totalFans || 0) * 1.2), color: '#10b981' },
    { name: 'Profile Updates', value: Math.floor((userStats.activeUsers || 0) * 0.8), color: '#f59e0b' },
  ];

  const dailyActivityData = [
    { day: 'Mon', activities: 120 },
    { day: 'Tue', activities: 145 },
    { day: 'Wed', activities: 132 },
    { day: 'Thu', activities: 168 },
    { day: 'Fri', activities: 190 },
    { day: 'Sat', activities: 210 },
    { day: 'Sun', activities: 175 }
  ];

  // Prepare export data
  const exportData = [
    { metric: 'Total Active Users', value: userStats.activeUsers || 0 },
    { metric: 'New Users Today', value: userStats.newUsersToday || 0 },
    { metric: 'New Users This Week', value: userStats.newUsersThisWeek || 0 },
    { metric: 'New Users This Month', value: userStats.newUsersThisMonth || 0 },
    { metric: 'Login Activities', value: activityTypeData[0].value },
    { metric: 'Content Uploads', value: activityTypeData[1].value },
    { metric: 'Purchases', value: activityTypeData[2].value },
    { metric: 'Profile Updates', value: activityTypeData[3].value },
  ];

  const exportColumns = [
    { key: 'metric', label: 'Metric' },
    { key: 'value', label: 'Value' }
  ];

  const totalActivities = activityTypeData.reduce((sum, item) => sum + item.value, 0);

  return (
    <PageTemplate 
      title="User Activity" 
      subtitle="Recent user activity and engagement metrics"
      icon={MdLocalActivity}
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
            filename={`user-activity-${new Date().toISOString().split('T')[0]}`}
            label="Export Stats"
            variant="primary"
            size="md"
            showIcon={true}
          />
        </div>
      }
    >
      <div className="space-y-8">

        {/* Primary Stats - Activity Overview */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdLocalActivity className="w-6 h-6" style={{ color: accentHex }} />
            Activity Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Total Activities"
              value={totalActivities.toLocaleString()}
              change="All time"
              icon={MdLocalActivity}
              variant="blue"
            />
            <StatCard
              title="Active Users"
              value={(userStats.activeUsers || 0).toLocaleString()}
              change="Last 30 days"
              icon={MdPeople}
              variant="green"
            />
            <StatCard
              title="Daily Avg"
              value={Math.floor(totalActivities / 30).toLocaleString()}
              change="Per day average"
              icon={MdTrendingUp}
              variant="purple"
            />
            <StatCard
              title="Peak Activity"
              value={Math.max(...dailyActivityData.map(d => d.activities))}
              change="Highest single day"
              icon={MdTrendingUp}
              variant="orange"
            />
          </div>
        </div>

        {/* Activity Types */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdSettings className="w-6 h-6" style={{ color: accentHex }} />
            Activity Breakdown
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Logins"
              value={activityTypeData[0].value.toLocaleString()}
              icon={MdLogin}
              variant="blue"
            />
            <StatCard
              title="Content Uploads"
              value={activityTypeData[1].value.toLocaleString()}
              icon={MdUpload}
              variant="purple"
            />
            <StatCard
              title="Purchases"
              value={activityTypeData[2].value.toLocaleString()}
              icon={MdShoppingCart}
              variant="green"
            />
            <StatCard
              title="Profile Updates"
              value={activityTypeData[3].value.toLocaleString()}
              icon={MdSettings}
              variant="orange"
            />
          </div>
        </div>

        {/* New User Activity */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdTrendingUp className="w-6 h-6" style={{ color: accentHex }} />
            New User Activity
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Active Today"
              value={`+${(userStats.newUsersToday || 0).toLocaleString()}`}
              icon={MdToday}
              variant="blue"
            />
            <StatCard
              title="Active This Week"
              value={`+${(userStats.newUsersThisWeek || 0).toLocaleString()}`}
              icon={MdDateRange}
              variant="green"
            />
            <StatCard
              title="Active This Month"
              value={`+${(userStats.newUsersThisMonth || 0).toLocaleString()}`}
              icon={MdCalendarMonth}
              variant="purple"
            />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Activity Type Distribution Chart */}
          <div
            className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
              borderColor: `rgba(${accentRgb}, 0.2)`,
              boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
            }}
          >
            {/* Decorative gradient bar */}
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
                <MdLocalActivity className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Activity Type Distribution</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={activityTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {activityTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Daily Activity Trend */}
          <div
            className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
              borderColor: `rgba(${accentRgb}, 0.2)`,
              boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
            }}
          >
            {/* Decorative gradient bar */}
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
                <MdTrendingUp className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Weekly Activity Trend</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyActivityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} />
                <YAxis stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="activities" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  dot={{ fill: '#10b981', r: 5 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

        </div>

        {/* Activity Details Grid */}
        <div
          className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
            boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
          }}
        >
          {/* Decorative gradient bar */}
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
              <MdLocalActivity className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900">Activity Breakdown by Type</h3>
          </div>

          {/* Activity Type Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <MdLogin className="w-5 h-5 text-blue-600" />
                <div className="text-xs text-blue-700 uppercase font-semibold">Logins</div>
              </div>
              <div className="text-2xl font-bold text-blue-900">{activityTypeData[0].value.toLocaleString()}</div>
              <div className="text-xs text-blue-600 mt-1">
                {totalActivities > 0 ? ((activityTypeData[0].value / totalActivities) * 100).toFixed(1) : 0}% of activities
              </div>
            </div>

            <div className="p-4 rounded-xl bg-pink-50 border border-pink-200">
              <div className="flex items-center gap-2 mb-2">
                <MdUpload className="w-5 h-5 text-pink-600" />
                <div className="text-xs text-pink-700 uppercase font-semibold">Content Upload</div>
              </div>
              <div className="text-2xl font-bold text-pink-900">{activityTypeData[1].value.toLocaleString()}</div>
              <div className="text-xs text-pink-600 mt-1">
                {totalActivities > 0 ? ((activityTypeData[1].value / totalActivities) * 100).toFixed(1) : 0}% of activities
              </div>
            </div>

            <div className="p-4 rounded-xl bg-green-50 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <MdShoppingCart className="w-5 h-5 text-green-600" />
                <div className="text-xs text-green-700 uppercase font-semibold">Purchases</div>
              </div>
              <div className="text-2xl font-bold text-green-900">{activityTypeData[2].value.toLocaleString()}</div>
              <div className="text-xs text-green-600 mt-1">
                {totalActivities > 0 ? ((activityTypeData[2].value / totalActivities) * 100).toFixed(1) : 0}% of activities
              </div>
            </div>

            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
              <div className="flex items-center gap-2 mb-2">
                <MdSettings className="w-5 h-5 text-orange-600" />
                <div className="text-xs text-orange-700 uppercase font-semibold">Profile Updates</div>
              </div>
              <div className="text-2xl font-bold text-orange-900">{activityTypeData[3].value.toLocaleString()}</div>
              <div className="text-xs text-orange-600 mt-1">
                {totalActivities > 0 ? ((activityTypeData[3].value / totalActivities) * 100).toFixed(1) : 0}% of activities
              </div>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Total Activities</div>
              <div className="text-2xl font-bold text-zinc-900">{totalActivities.toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Daily Average</div>
              <div className="text-2xl font-bold text-zinc-900">{Math.floor(totalActivities / 30)}</div>
            </div>
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Weekly Peak</div>
              <div className="text-2xl font-bold text-green-600">{Math.max(...dailyActivityData.map(d => d.activities))}</div>
            </div>
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Engagement Rate</div>
              <div className="text-2xl font-bold text-blue-600">
                {userStats.totalUsers > 0 ? ((userStats.activeUsers / userStats.totalUsers) * 100).toFixed(1) : 0}%
              </div>
            </div>
          </div>
        </div>

      </div>
    </PageTemplate>
  );
}
