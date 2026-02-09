'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  TrendingUp, Download, Calendar, DollarSign,
  BarChart3, ArrowUp, ArrowDown, RefreshCw
} from 'lucide-react';
import { api } from '@/app/api';

const adminApi = api.admin;

const RevenueTrends = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [revenueData, setRevenueData] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState('daily');
  const [chartType, setChartType] = useState('gross'); // gross, split, subscription
  const [stats, setStats] = useState({
    avgDailyRevenue: 0,
    growthPercent: 0,
    peakDay: '',
    peakAmount: 0
  });

  // Fetch revenue trends
  const fetchRevenueTrends = async (period = 'daily') => {
    try {
      setLoading(true);
      const response = await adminApi.getRevenueTrends(period);

      // Transform data for charts
      const data = response.data.trends || [];
      setRevenueData(data);
      
      // Calculate stats
      if (data.length > 0) {
        const totalRevenue = data.reduce((sum, item) => sum + (item.grossRevenue || 0), 0);
        const avgRevenue = totalRevenue / data.length;
        
        const firstValue = data[0]?.grossRevenue || 0;
        const lastValue = data[data.length - 1]?.grossRevenue || 0;
        const growth = firstValue > 0 ? ((lastValue - firstValue) / firstValue) * 100 : 0;
        
        const peakData = data.reduce((max, item) => 
          (item.grossRevenue || 0) > (max.grossRevenue || 0) ? item : max
        );

        setStats({
          avgDailyRevenue: avgRevenue,
          growthPercent: growth,
          peakDay: peakData.date || peakData.period || '',
          peakAmount: peakData.grossRevenue || 0
        });
      }
      
      setError(null);
    } catch (err) {
      console.error('Error fetching revenue trends:', err);
      setError(err.response?.data?.message || 'Failed to load revenue trends');
      
      // Use mock data for demo
      const mockData = generateMockData(period);
      setRevenueData(mockData);
      
      if (err.response?.status === 401) {
        router.push('/admin/login');
      }
    } finally {
      setLoading(false);
    }
  };

  // Generate mock data for demo
  const generateMockData = (period) => {
    const days = period === 'daily' ? 30 : period === 'weekly' ? 12 : 12;
    const data = [];
    
    for (let i = 0; i < days; i++) {
      const baseRevenue = 10000 + Math.random() * 5000;
      data.push({
        date: period === 'daily' 
          ? `Day ${i + 1}` 
          : period === 'weekly' 
          ? `Week ${i + 1}` 
          : `Month ${i + 1}`,
        grossRevenue: Math.round(baseRevenue),
        platformFee: Math.round(baseRevenue * 0.2),
        subscriptionRevenue: Math.round(baseRevenue * 0.6),
        ppvRevenue: Math.round(baseRevenue * 0.25),
        tipRevenue: Math.round(baseRevenue * 0.15)
      });
    }
    
    return data;
  };

  useEffect(() => {
    fetchRevenueTrends(selectedPeriod);
  }, [selectedPeriod]);

  // Export to CSV
  const exportToCSV = () => {
    if (revenueData.length === 0) return;

    const headers = ['Date', 'Gross Revenue', 'Platform Fee', 'Subscription', 'PPV', 'Tips'];
    const rows = revenueData.map(item => [
      item.date || item.period,
      item.grossRevenue || 0,
      item.platformFee || 0,
      item.subscriptionRevenue || 0,
      item.ppvRevenue || 0,
      item.tipRevenue || 0
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-trends-${selectedPeriod}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-12 bg-gray-300 rounded w-80 mb-8"></div>
            <div className="h-96 bg-gray-300 rounded-3xl mb-6"></div>
            <div className="grid grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-300 rounded-2xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-black text-gray-900 mb-2">📈 Revenue Trends</h1>
            <p className="text-gray-600">Deep-dive revenue analytics with interactive charts</p>
          </div>
          <button
            onClick={exportToCSV}
            className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 flex items-center gap-2"
          >
            <Download className="w-5 h-5" />
            Export CSV
          </button>
        </div>

        {/* Period Tabs */}
        <div className="flex flex-wrap gap-3 mb-8">
          {['daily', 'weekly', 'monthly'].map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-6 py-3 rounded-xl font-bold transition-all duration-300 ${
                selectedPeriod === period
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg scale-105'
                  : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-blue-400 hover:scale-105'
              }`}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>

        {/* Chart Type Toggle */}
        <div className="bg-white rounded-2xl p-6 mb-6 shadow-lg border-2 border-gray-100">
          <div className="flex flex-wrap gap-3 mb-6">
            <button
              onClick={() => setChartType('gross')}
              className={`px-5 py-2 rounded-lg font-semibold transition-all ${
                chartType === 'gross'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Gross vs Platform Fee
            </button>
            <button
              onClick={() => setChartType('split')}
              className={`px-5 py-2 rounded-lg font-semibold transition-all ${
                chartType === 'split'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Revenue Split
            </button>
          </div>

          {/* Main Chart */}
          <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-2xl">
            <ResponsiveContainer width="100%" height={400}>
              {chartType === 'gross' ? (
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="colorGross" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorPlatform" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
                    }}
                    formatter={(value) => `$${value.toLocaleString()}`}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="grossRevenue"
                    name="Gross Revenue"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorGross)"
                  />
                  <Area
                    type="monotone"
                    dataKey="platformFee"
                    name="Platform Fee"
                    stroke="#10b981"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorPlatform)"
                  />
                </AreaChart>
              ) : (
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="colorSub" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorPPV" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorTip" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ec4899" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '2px solid #e5e7eb',
                      borderRadius: '12px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
                    }}
                    formatter={(value) => `$${value.toLocaleString()}`}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="subscriptionRevenue"
                    name="Subscriptions"
                    stackId="1"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    fill="url(#colorSub)"
                  />
                  <Area
                    type="monotone"
                    dataKey="ppvRevenue"
                    name="PPV"
                    stackId="1"
                    stroke="#06b6d4"
                    strokeWidth={2}
                    fill="url(#colorPPV)"
                  />
                  <Area
                    type="monotone"
                    dataKey="tipRevenue"
                    name="Tips"
                    stackId="1"
                    stroke="#ec4899"
                    strokeWidth={2}
                    fill="url(#colorTip)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Average Daily Revenue */}
          <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-6 shadow-2xl transform hover:scale-105 transition-all duration-300">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
                <DollarSign className="w-7 h-7 text-white" />
              </div>
              <p className="text-white/90 text-sm font-bold">Avg Daily Revenue</p>
            </div>
            <p className="text-4xl font-black text-white">
              ${Math.round(stats.avgDailyRevenue).toLocaleString()}
            </p>
          </div>

          {/* Growth Percentage */}
          <div className={`bg-gradient-to-br ${stats.growthPercent >= 0 ? 'from-green-600 to-green-700' : 'from-red-600 to-red-700'} rounded-3xl p-6 shadow-2xl transform hover:scale-105 transition-all duration-300`}>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
                {stats.growthPercent >= 0 ? (
                  <ArrowUp className="w-7 h-7 text-white" />
                ) : (
                  <ArrowDown className="w-7 h-7 text-white" />
                )}
              </div>
              <p className="text-white/90 text-sm font-bold">Growth %</p>
            </div>
            <p className="text-4xl font-black text-white">
              {stats.growthPercent >= 0 ? '+' : ''}{stats.growthPercent.toFixed(1)}%
            </p>
          </div>

          {/* Peak Day */}
          <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-3xl p-6 shadow-2xl transform hover:scale-105 transition-all duration-300">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center">
                <TrendingUp className="w-7 h-7 text-white" />
              </div>
              <p className="text-white/90 text-sm font-bold">Peak Day</p>
            </div>
            <p className="text-2xl font-black text-white mb-1">{stats.peakDay}</p>
            <p className="text-lg font-bold text-white/80">
              ${Math.round(stats.peakAmount).toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RevenueTrends;

