'use client';

import { useState } from 'react';
import { useTheme } from '@/app/contexts/ThemeContext';
import { 
  MdAssessment, 
  MdTrendingUp, 
  MdTrendingDown,
  MdDownload,
  MdPrint,
  MdShare,
  MdBarChart,
  MdPieChart,
  MdShowChart
} from 'react-icons/md';
import { PageTemplate } from '@/app/components/ui';

export default function ReportsPage() {
  const { theme } = useTheme();
  const [dateRange, setDateRange] = useState('Last 30 Days');
  const [reportType, setReportType] = useState('Overview');

  // Mock data for demonstration
  const metrics = {
    totalRevenue: 45678,
    totalUsers: 1234,
    activeUsers: 892,
    contentViews: 56789,
    revenueChange: 12.5,
    usersChange: 8.3,
    activeUsersChange: -2.1,
    viewsChange: 15.7
  };

  const monthlyData = [
    { month: 'Jan', revenue: 4200, users: 120, views: 4500 },
    { month: 'Feb', revenue: 5100, users: 150, views: 5200 },
    { month: 'Mar', revenue: 4800, users: 140, views: 4900 },
    { month: 'Apr', revenue: 6200, users: 180, views: 6100 },
    { month: 'May', revenue: 7500, users: 210, views: 7300 },
    { month: 'Jun', revenue: 8900, users: 250, views: 8700 },
  ];

  const topContent = [
    { id: 1, title: 'React Hooks Tutorial', views: 12450, engagement: 85 },
    { id: 2, title: 'TypeScript Best Practices', views: 9876, engagement: 78 },
    { id: 3, title: 'Next.js Guide', views: 8765, engagement: 82 },
    { id: 4, title: 'CSS Grid Mastery', views: 7654, engagement: 75 },
    { id: 5, title: 'API Development', views: 6543, engagement: 71 },
  ];

  const handleExport = (format) => {
    console.log('Export report as:', format);
    // Implement export functionality
  };

  const handlePrint = () => {
    console.log('Print report');
    // Implement print functionality
    window.print();
  };

  const handleShare = () => {
    console.log('Share report');
    // Implement share functionality
  };

  const MetricCard = ({ title, value, change, icon: Icon, color, prefix = '', suffix = '' }) => (
    <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-sm text-gray-600 font-medium">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {prefix}{value.toLocaleString()}{suffix}
          </p>
        </div>
        <div 
          className="w-12 h-12 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}20` }}
        >
          <Icon className="w-6 h-6" style={{ color }} />
        </div>
      </div>
      <div className="flex items-center gap-1">
        {change >= 0 ? (
          <MdTrendingUp className="w-4 h-4 text-green-600" />
        ) : (
          <MdTrendingDown className="w-4 h-4 text-red-600" />
        )}
        <span className={`text-sm font-semibold ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {Math.abs(change)}%
        </span>
        <span className="text-sm text-gray-500">vs last period</span>
      </div>
    </div>
  );

  return (
    <PageTemplate
      title="Reports & Analytics"
      description="View comprehensive reports and analytics"
    >
      <div className="space-y-6">
        {/* Action Bar */}
        <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center bg-white rounded-xl p-4 border border-gray-200">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Report Type */}
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="Overview">Overview</option>
              <option value="Revenue">Revenue</option>
              <option value="Users">Users</option>
              <option value="Content">Content</option>
            </select>

            {/* Date Range */}
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Last 3 Months">Last 3 Months</option>
              <option value="Last Year">Last Year</option>
              <option value="Custom">Custom Range</option>
            </select>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              title="Print"
            >
              <MdPrint className="w-5 h-5 text-gray-600" />
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              title="Share"
            >
              <MdShare className="w-5 h-5 text-gray-600" />
            </button>
            <button
              onClick={() => handleExport('pdf')}
              className="flex items-center gap-2 px-4 py-2 text-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
              style={{
                background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              }}
            >
              <MdDownload className="w-5 h-5" />
              Export
            </button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Total Revenue"
            value={metrics.totalRevenue}
            change={metrics.revenueChange}
            icon={MdBarChart}
            color="#10b981"
            prefix="$"
          />
          <MetricCard
            title="Total Users"
            value={metrics.totalUsers}
            change={metrics.usersChange}
            icon={MdPieChart}
            color="#6366f1"
          />
          <MetricCard
            title="Active Users"
            value={metrics.activeUsers}
            change={metrics.activeUsersChange}
            icon={MdShowChart}
            color="#f59e0b"
          />
          <MetricCard
            title="Content Views"
            value={metrics.contentViews}
            change={metrics.viewsChange}
            icon={MdAssessment}
            color="#8b5cf6"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Trend */}
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend</h3>
            <div className="h-64 flex items-end justify-between gap-2">
              {monthlyData.map((data, index) => {
                const maxRevenue = Math.max(...monthlyData.map(d => d.revenue));
                const height = (data.revenue / maxRevenue) * 100;
                return (
                  <div key={index} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full relative group">
                      <div
                        className="w-full rounded-t-lg transition-all duration-300 hover:opacity-80 cursor-pointer"
                        style={{
                          height: `${height}%`,
                          background: `linear-gradient(180deg, ${theme.primary}, ${theme.secondary})`,
                        }}
                      />
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        ${data.revenue.toLocaleString()}
                      </div>
                    </div>
                    <span className="text-xs text-gray-600">{data.month}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* User Growth */}
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">User Growth</h3>
            <div className="h-64 flex items-end justify-between gap-2">
              {monthlyData.map((data, index) => {
                const maxUsers = Math.max(...monthlyData.map(d => d.users));
                const height = (data.users / maxUsers) * 100;
                return (
                  <div key={index} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full relative group">
                      <div
                        className="w-full rounded-t-lg transition-all duration-300 hover:opacity-80 cursor-pointer"
                        style={{
                          height: `${height}%`,
                          backgroundColor: '#6366f1',
                        }}
                      />
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {data.users.toLocaleString()} users
                      </div>
                    </div>
                    <span className="text-xs text-gray-600">{data.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Top Content */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Top Performing Content</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Rank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Views
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Engagement
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {topContent.map((item, index) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div 
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
                        style={{
                          background: index === 0 ? '#fbbf24' : index === 1 ? '#94a3b8' : index === 2 ? '#cd7f32' : '#e5e7eb'
                        }}
                      >
                        {index + 1}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-medium text-gray-900">{item.title}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                      {item.views.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[100px]">
                          <div
                            className="h-2 rounded-full"
                            style={{
                              width: `${item.engagement}%`,
                              background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
                            }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-700">{item.engagement}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PageTemplate>
  );
}


