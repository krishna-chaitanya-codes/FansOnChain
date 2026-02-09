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
  MdPeople,
  MdPerson,
  MdGroups,
  MdTrendingUp,
  MdCheckCircle,
  MdPersonAdd,
  MdRefresh,
  MdSupervisorAccount,
  MdBlock,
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
  CartesianGrid
} from 'recharts';

export default function UserStatisticsPage() {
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
      const data = await adminApi.getDashboard();
      setStats(data?.userStats || data || {});
      showSuccess('User statistics loaded');
    } catch (error) {
      console.error('❌ User Stats - Error:', error);
      showError('Failed to load user statistics');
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
      <PageTemplate title="User Statistics" subtitle="Loading...">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  const userStats = stats || {};

  // Prepare export data
  const exportData = [
    { metric: 'Total Users', value: userStats.totalUsers || 0 },
    { metric: 'Total Fans', value: userStats.totalFans || 0 },
    { metric: 'Total Creators', value: userStats.totalCreators || 0 },
    { metric: 'Total Agents', value: userStats.totalAgents || 0 },
    { metric: 'Total Admins', value: userStats.totalAdmins || 0 },
    { metric: 'Total Sub-Admins', value: userStats.totalSubAdmins || 0 },
    { metric: 'Active Users', value: userStats.activeUsers || 0 },
    { metric: 'Suspended Users', value: userStats.suspendedUsers || 0 },
    { metric: 'New Today', value: userStats.newUsersToday || 0 },
    { metric: 'New This Week', value: userStats.newUsersThisWeek || 0 },
    { metric: 'New This Month', value: userStats.newUsersThisMonth || 0 },
  ];

  const exportColumns = [
    { key: 'metric', label: 'Metric' },
    { key: 'value', label: 'Value' }
  ];

  // Chart data for user type distribution
  const userTypeChartData = [
    { name: 'Fans', value: userStats.totalFans || 0, color: '#3b82f6' },
    { name: 'Creators', value: userStats.totalCreators || 0, color: '#ec4899' },
    { name: 'Agents', value: userStats.totalAgents || 0, color: '#10b981' },
    { name: 'Admins', value: (userStats.totalAdmins || 0) + (userStats.totalSubAdmins || 0), color: '#f59e0b' }
  ];

  // Chart data for user status
  const userStatusChartData = [
    { name: 'Active', value: userStats.activeUsers || 0, color: '#10b981' },
    { name: 'Suspended', value: userStats.suspendedUsers || 0, color: '#ef4444' }
  ];

  // New users trend data
  const newUsersTrendData = [
    { name: 'Today', users: userStats.newUsersToday || 0 },
    { name: 'This Week', users: userStats.newUsersThisWeek || 0 },
    { name: 'This Month', users: userStats.newUsersThisMonth || 0 }
  ];

  return (
    <PageTemplate 
      title="User Statistics" 
      subtitle="Comprehensive user analytics and demographics"
      icon={MdPeople}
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
            filename={`user-statistics-${new Date().toISOString().split('T')[0]}`}
            label="Export Stats"
            variant="primary"
            size="md"
            showIcon={true}
          />
        </div>
      }
    >
      <div className="space-y-8">

        {/* Primary Stats - User Counts */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdPeople className="w-6 h-6" style={{ color: accentHex }} />
            User Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Total Users"
              value={(userStats.totalUsers || 0).toLocaleString()}
              icon={MdPeople}
              variant="blue"
            />
            <StatCard
              title="Total Fans"
              value={(userStats.totalFans || 0).toLocaleString()}
              change={`${userStats.totalUsers > 0 ? ((userStats.totalFans / userStats.totalUsers) * 100).toFixed(0) : 0}% of users • Click to view all`}
              icon={MdGroups}
              variant="blue"
              onClick={() => router.push('/admin/users/list?role=fan&status=all')}
            />
            <StatCard
              title="Total Creators"
              value={(userStats.totalCreators || 0).toLocaleString()}
              change={`${userStats.totalUsers > 0 ? ((userStats.totalCreators / userStats.totalUsers) * 100).toFixed(0) : 0}% of users • Click to view all`}
              icon={MdPerson}
              variant="purple"
              onClick={() => router.push('/admin/users/list?role=creator&status=all')}
            />
            <StatCard
              title="Total Agents"
              value={(userStats.totalAgents || 0).toLocaleString()}
              change="Click to view all agents"
              icon={MdSupervisorAccount}
              variant="green"
              onClick={() => router.push('/admin/users/list?role=agent&status=all')}
            />
          </div>
        </div>

        {/* Admin & Status Stats */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdCheckCircle className="w-6 h-6" style={{ color: accentHex }} />
            User Status & Roles
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Active Users"
              value={(userStats.activeUsers || 0).toLocaleString()}
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Suspended Users"
              value={(userStats.suspendedUsers || 0).toLocaleString()}
              icon={MdBlock}
              variant="rose"
            />
            <StatCard
              title="Total Admins"
              value={(userStats.totalAdmins || 0).toLocaleString()}
              icon={MdSupervisorAccount}
              variant="orange"
            />
            <StatCard
              title="Sub-Admins"
              value={(userStats.totalSubAdmins || 0).toLocaleString()}
              icon={MdSupervisorAccount}
              variant="orange"
            />
          </div>
        </div>

        {/* New Users Trend */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdPersonAdd className="w-6 h-6" style={{ color: accentHex }} />
            New User Growth
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="New Today"
              value={`+${(userStats.newUsersToday || 0).toLocaleString()}`}
              icon={MdToday}
              variant="blue"
            />
            <StatCard
              title="New This Week"
              value={`+${(userStats.newUsersThisWeek || 0).toLocaleString()}`}
              icon={MdDateRange}
              variant="green"
            />
            <StatCard
              title="New This Month"
              value={`+${(userStats.newUsersThisMonth || 0).toLocaleString()}`}
              icon={MdCalendarMonth}
              variant="purple"
            />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* User Type Distribution Chart */}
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
                <MdPeople className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">User Type Distribution</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={userTypeChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {userTypeChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* User Status Distribution */}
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
                <MdCheckCircle className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">User Status</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={userStatusChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {userStatusChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

        </div>

        {/* New Users Growth Chart */}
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
              <MdPersonAdd className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900">New User Registrations</h3>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={newUsersTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} />
              <YAxis stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
                }}
              />
              <Bar dataKey="users" fill={accentHex} radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Detailed Statistics Grid */}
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
              <MdPeople className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900">Detailed Breakdown</h3>
          </div>

          {/* User Type Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <MdGroups className="w-5 h-5 text-blue-600" />
                <div className="text-xs text-blue-700 uppercase font-semibold">Fans</div>
              </div>
              <div className="text-2xl font-bold text-blue-900">{(userStats.totalFans || 0).toLocaleString()}</div>
              <div className="text-xs text-blue-600 mt-1">
                {userStats.totalUsers > 0 ? (((userStats.totalFans || 0) / userStats.totalUsers) * 100).toFixed(1) : 0}% of total
              </div>
            </div>

            <div className="p-4 rounded-xl bg-pink-50 border border-pink-200">
              <div className="flex items-center gap-2 mb-2">
                <MdPerson className="w-5 h-5 text-pink-600" />
                <div className="text-xs text-pink-700 uppercase font-semibold">Creators</div>
              </div>
              <div className="text-2xl font-bold text-pink-900">{(userStats.totalCreators || 0).toLocaleString()}</div>
              <div className="text-xs text-pink-600 mt-1">
                {userStats.totalUsers > 0 ? (((userStats.totalCreators || 0) / userStats.totalUsers) * 100).toFixed(1) : 0}% of total
              </div>
            </div>

            <div className="p-4 rounded-xl bg-green-50 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <MdSupervisorAccount className="w-5 h-5 text-green-600" />
                <div className="text-xs text-green-700 uppercase font-semibold">Agents</div>
              </div>
              <div className="text-2xl font-bold text-green-900">{(userStats.totalAgents || 0).toLocaleString()}</div>
              <div className="text-xs text-green-600 mt-1">Managing creators</div>
            </div>

            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
              <div className="flex items-center gap-2 mb-2">
                <MdSupervisorAccount className="w-5 h-5 text-orange-600" />
                <div className="text-xs text-orange-700 uppercase font-semibold">Admins</div>
              </div>
              <div className="text-2xl font-bold text-orange-900">
                {((userStats.totalAdmins || 0) + (userStats.totalSubAdmins || 0)).toLocaleString()}
              </div>
              <div className="text-xs text-orange-600 mt-1">
                {userStats.totalAdmins || 0} admins, {userStats.totalSubAdmins || 0} sub-admins
              </div>
            </div>
          </div>
        </div>

      </div>
    </PageTemplate>
  );
}
