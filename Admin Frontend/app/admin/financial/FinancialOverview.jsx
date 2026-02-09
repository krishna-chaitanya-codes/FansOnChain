'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import {
  DollarSign, TrendingUp, Users, Wallet,
  CreditCard, Gift, RefreshCw, Calendar
} from 'lucide-react';
import { api } from '@/app/api';

const adminApi = api.admin;

const FinancialOverview = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [financialStats, setFinancialStats] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Theme context (dark/light)
  const [theme, setTheme] = useState({
    primary: '#3b82f6',
    secondary: '#8b5cf6',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    isDark: false
  });

  // Fetch financial data
  const fetchFinancialData = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getDashboard();
      
      setFinancialStats(response.data.financialStats || {});
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      console.error('Error fetching financial data:', err);
      setError(err.response?.data?.message || 'Failed to load financial data');
      
      if (err.response?.status === 401) {
        router.push('/admin/login');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinancialData();
    
    // Auto-refresh every 5 minutes
    const interval = setInterval(fetchFinancialData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Calculate totals
  const totalTransactionVolume = financialStats?.totalRevenue || 0;
  const platformRevenue = financialStats?.platformEarnings || 0;
  const creatorEarnings = financialStats?.creatorEarnings || 0;
  const agentEarnings = financialStats?.agentEarnings || 0;
  const subscriptionRevenue = financialStats?.subscriptionRevenue || 0;
  const ppvTipRevenue = (financialStats?.ppvRevenue || 0) + (financialStats?.tipRevenue || 0);

  // KPI Cards Configuration
  const kpiCards = [
    {
      title: 'Total Transaction Volume',
      value: `$${totalTransactionVolume.toLocaleString()}`,
      subtitle: 'All-time revenue',
      icon: DollarSign,
      color: '#3b82f6',
      gradient: ['#3b82f6', '#2563eb']
    },
    {
      title: 'Platform Revenue',
      value: `$${platformRevenue.toLocaleString()}`,
      subtitle: 'Your commission earnings',
      icon: TrendingUp,
      color: '#10b981',
      gradient: ['#10b981', '#059669']
    },
    {
      title: 'Creator Earnings',
      value: `$${creatorEarnings.toLocaleString()}`,
      subtitle: 'Total creator payouts',
      icon: Users,
      color: '#8b5cf6',
      gradient: ['#8b5cf6', '#7c3aed']
    },
    {
      title: 'Agent Earnings',
      value: `$${agentEarnings.toLocaleString()}`,
      subtitle: 'Agent commissions',
      icon: Wallet,
      color: '#f59e0b',
      gradient: ['#f59e0b', '#d97706']
    },
    {
      title: 'Subscription Revenue',
      value: `$${subscriptionRevenue.toLocaleString()}`,
      subtitle: 'Recurring subscriptions',
      icon: CreditCard,
      color: '#06b6d4',
      gradient: ['#06b6d4', '#0891b2']
    },
    {
      title: 'PPV + Tip Revenue',
      value: `$${ppvTipRevenue.toLocaleString()}`,
      subtitle: 'One-time payments',
      icon: Gift,
      color: '#ec4899',
      gradient: ['#ec4899', '#db2777']
    }
  ];

  // Pie Chart Data - Revenue by Type
  const revenueByTypeData = [
    { name: 'Subscriptions', value: subscriptionRevenue, color: '#06b6d4' },
    { name: 'PPV', value: financialStats?.ppvRevenue || 0, color: '#8b5cf6' },
    { name: 'Tips', value: financialStats?.tipRevenue || 0, color: '#ec4899' }
  ].filter(item => item.value > 0);

  // Pie Chart Data - Earnings Distribution
  const earningsDistributionData = [
    { name: 'Platform', value: platformRevenue, color: '#10b981' },
    { name: 'Creators', value: creatorEarnings, color: '#3b82f6' },
    { name: 'Agents', value: agentEarnings, color: '#f59e0b' }
  ].filter(item => item.value > 0);

  // Pie Chart Data - Transaction Status
  const transactionStatusData = [
    { name: 'Successful', value: financialStats?.successfulTransactions || 0, color: '#10b981' },
    { name: 'Pending', value: financialStats?.pendingTransactions || 0, color: '#f59e0b' },
    { name: 'Refunded', value: financialStats?.refundedTransactions || 0, color: '#6b7280' }
  ].filter(item => item.value > 0);

  // Today's Summary Data
  const todaySummaryData = [
    { name: 'Revenue Today', value: financialStats?.todayRevenue || 0 },
    { name: 'Platform Fee Today', value: financialStats?.todayPlatformFee || 0 },
    { name: 'Transactions Today', value: financialStats?.todayTransactions || 0 }
  ];

  // Loading Skeleton
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-10 bg-gray-300 rounded w-64 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-40 bg-gray-300 rounded-2xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 shadow-xl max-w-md">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">⚠️</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Error Loading Data</h3>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={fetchFinancialData}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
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
            <h1 className="text-4xl font-black text-gray-900 mb-2">💰 Financial Overview</h1>
            <p className="text-gray-600 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          </div>
          <button
            onClick={fetchFinancialData}
            disabled={loading}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 flex items-center gap-2"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {kpiCards.map((card, index) => (
            <div
              key={index}
              className="group relative rounded-3xl p-7 overflow-hidden cursor-pointer transition-all duration-500 hover:-translate-y-3 hover:scale-105"
              style={{
                background: `linear-gradient(135deg, ${card.color}08 0%, ${card.color}03 100%), linear-gradient(to bottom right, #ffffff, #fafafa)`,
                border: `2px solid ${card.color}20`,
                boxShadow: `0 10px 30px ${card.color}15, inset 0 1px 0 rgba(255,255,255,0.9)`
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = `0 30px 80px ${card.color}35`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = `0 10px 30px ${card.color}15, inset 0 1px 0 rgba(255,255,255,0.9)`;
              }}
            >
              {/* Shimmer effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1500" />
              
              {/* Corner glow */}
              <div 
                className="absolute -bottom-8 -right-8 w-36 h-36 rounded-full blur-3xl opacity-10 group-hover:opacity-20 transition-all duration-500"
                style={{ background: card.color }}
              />

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <p className="text-xs font-black uppercase tracking-wider mb-3 opacity-75" style={{ color: card.color }}>
                      {card.title}
                    </p>
                    <p className="text-5xl font-black text-gray-900 mb-2 group-hover:scale-110 transition-transform duration-300">
                      {card.value}
                    </p>
                    <p className="text-sm font-semibold text-gray-600">{card.subtitle}</p>
                  </div>
                  <div
                    className="w-20 h-20 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:rotate-[15deg] group-hover:scale-110"
                    style={{
                      background: `linear-gradient(135deg, ${card.gradient[0]}, ${card.gradient[1]})`,
                      boxShadow: `0 15px 40px ${card.color}50`
                    }}
                  >
                    <card.icon className="w-10 h-10 text-white drop-shadow-lg" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pie Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
          {/* Revenue by Type */}
          <div className="bg-white rounded-3xl p-6 shadow-xl border-2 border-gray-100">
            <h3 className="text-xl font-black text-gray-900 mb-6 text-center">Revenue by Type</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={revenueByTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={90}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {revenueByTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Earnings Distribution */}
          <div className="bg-white rounded-3xl p-6 shadow-xl border-2 border-gray-100">
            <h3 className="text-xl font-black text-gray-900 mb-6 text-center">Earnings Split</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={earningsDistributionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={90}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {earningsDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Transaction Status */}
          <div className="bg-white rounded-3xl p-6 shadow-xl border-2 border-gray-100">
            <h3 className="text-xl font-black text-gray-900 mb-6 text-center">Transaction Status</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={transactionStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={90}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {transactionStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Today's Summary Bar */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl p-8 shadow-2xl">
          <h3 className="text-2xl font-black text-white mb-6 flex items-center gap-3">
            <Calendar className="w-7 h-7" />
            Today's Summary
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {todaySummaryData.map((item, index) => (
              <div key={index} className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                <p className="text-white/80 text-sm font-bold mb-2">{item.name}</p>
                <p className="text-4xl font-black text-white">
                  {item.name.includes('Transactions') ? item.value.toLocaleString() : `$${item.value.toLocaleString()}`}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinancialOverview;

