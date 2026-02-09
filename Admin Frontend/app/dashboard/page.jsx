'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  MdDashboard, 
  MdOpenInNew, 
  MdPeople, 
  MdPending, 
  MdAttachMoney, 
  MdGroup, 
  MdReceipt, 
  MdArticle, 
  MdSubscriptions, 
  MdTrendingUp, 
  MdTrendingDown,
  MdWarning, 
  MdError, 
  MdCheckCircle,
  MdRefresh
} from 'react-icons/md';
import { PageHeader } from '../components/ui';
import { api, getUserRole, API_ROUTES } from '../api';
import { useTheme } from '../contexts/ThemeContext';
import { useAlert } from '../contexts/AlertContext';

export default function DashboardPage() {
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  const router = useRouter();
  
  const [userRole, setUserRole] = useState(null);
  const [adminDashboard, setAdminDashboard] = useState(null);
  const [revenueTrends, setRevenueTrends] = useState([]);
  const [agentOverview, setAgentOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);

  // Check user role
  useEffect(() => {
    const role = getUserRole();
    setUserRole(role);
  }, []);

  // Fetch data function
  const fetchData = async () => {
    if (!userRole) return;

    setRefreshing(true);
    try {
      if (userRole === 'admin' || userRole === 'sub_admin') {
        // Use centralized API with proper CORS handling
        const [dashboardData, trendsData] = await Promise.all([
          api.admin.getDashboard(),
          api.admin.getRevenueTrends('daily')
        ]);

        if (dashboardData) {
          setAdminDashboard(dashboardData);
          setLastUpdated(new Date(dashboardData.lastUpdated || new Date()));
        }

        if (trendsData) {
          setRevenueTrends(Array.isArray(trendsData) ? trendsData.slice(-30) : []);
        }

        showSuccess('Dashboard data loaded successfully');
      } else if (userRole === 'agent') {
        const response = await api.getAgentOverview();
        setAgentOverview(response);
        showSuccess('Agent overview loaded successfully');
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      showError('Failed to load dashboard data. Please check if the backend is running on port 3000.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchData();
    
    // Auto-refresh every 5 minutes
    const interval = setInterval(fetchData, 300000);
    return () => clearInterval(interval);
  }, [userRole]);

  // Compact Premium KPI Card
  const KPICard = ({ title, value, subtitle, icon: Icon, baseColor }) => (
    <div 
      className="group relative rounded-2xl p-5 overflow-hidden transition-all duration-400 cursor-pointer"
      style={{
        background: `linear-gradient(135deg, ${baseColor}10 0%, ${theme.primary}06 100%), linear-gradient(to bottom right, #ffffff, #fafafa)`,
        border: `2px solid ${baseColor}25`,
        boxShadow: `0 8px 24px ${baseColor}18, inset 0 1px 0 rgba(255,255,255,0.9)`
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
        e.currentTarget.style.boxShadow = `0 20px 50px ${baseColor}35`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0) scale(1)';
        e.currentTarget.style.boxShadow = `0 8px 24px ${baseColor}18, inset 0 1px 0 rgba(255,255,255,0.9)`;
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1200" />
      <div className="absolute -bottom-6 -right-6 w-28 h-28 rounded-full blur-2xl opacity-[0.1] transition-all duration-500 group-hover:opacity-[0.18]" style={{ background: baseColor }} />
      
      <div className="relative z-10">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-xs font-black uppercase tracking-widest mb-3 opacity-85" style={{ color: baseColor }}>
              {title}
            </p>
            <p className="text-4xl font-black leading-none mb-2 transition-all duration-300 group-hover:scale-105 text-gray-900">
              {value}
            </p>
            {subtitle && (
              <p className="text-sm font-semibold text-gray-600">{subtitle}</p>
            )}
          </div>
          <div 
            className="w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-500 group-hover:rotate-[18deg] group-hover:scale-110"
            style={{
              background: `linear-gradient(135deg, ${baseColor}, ${theme.primary})`,
              boxShadow: `0 10px 28px ${baseColor}45`
            }}
          >
            <Icon className="w-8 h-8 text-white drop-shadow-lg transition-all duration-300 group-hover:scale-110" />
          </div>
        </div>
      </div>
    </div>
  );

  // ADMIN DASHBOARD
  if (userRole === 'admin' || userRole === 'sub_admin') {
    if (loading) {
      return (
        <div className="space-y-6">
          <PageHeader
            breadcrumbs={[{ label: 'Dashboard', href: '/dashboard', icon: MdDashboard }]}
            title="Loading Dashboard..."
            subtitle="Fetching real-time data from backend"
            icon={MdDashboard}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-200 animate-pulse h-40">
                <div className="h-4 bg-gray-200 rounded w-32 mb-4"></div>
                <div className="h-10 bg-gray-300 rounded w-40 mb-3"></div>
                <div className="h-3 bg-gray-200 rounded w-24"></div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    const userStats = adminDashboard?.userStats || {};
    const agentStats = adminDashboard?.agentStats || {};
    const financialStats = adminDashboard?.financialStats || {};
    const contentStats = adminDashboard?.contentStats || {};
    const subscriptionStats = adminDashboard?.subscriptionStats || {};

    return (
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex justify-between items-start">
          <PageHeader
            breadcrumbs={[{ label: 'Admin Dashboard', href: '/dashboard', icon: MdDashboard }]}
            title={userRole === 'admin' ? '🎯 Admin Dashboard' : '📊 Sub-Admin Dashboard'}
            subtitle="Real-time platform analytics and performance metrics"
            icon={MdDashboard}
          />
          <button
            onClick={fetchData}
            disabled={refreshing}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all duration-300 disabled:opacity-50 shadow-lg hover:shadow-2xl"
            style={{
              background: refreshing ? '#e5e7eb' : `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              color: refreshing ? '#6b7280' : 'white'
            }}
            onMouseEnter={(e) => {
              if (!refreshing) {
                e.currentTarget.style.transform = 'translateY(-2px) scale(1.05)';
                e.currentTarget.style.boxShadow = `0 15px 40px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.4)` : 'rgba(59, 130, 246, 0.4)'}`;
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0) scale(1)';
              e.currentTarget.style.boxShadow = '0 10px 15px -3px rgb(0 0 0 / 0.1)';
            }}
          >
            <MdRefresh className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {/* 1. TOP SUMMARY CARDS (8 Big KPIs) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <KPICard
            title="Total Volume"
            value={`$${(financialStats.totalTransactionVolume || 0).toLocaleString()}`}
            subtitle="All-time transaction volume"
            icon={MdAttachMoney}
            baseColor="#10b981"
          />
          <KPICard
            title="Platform Earnings"
            value={`$${(financialStats.totalPlatformRevenue || 0).toLocaleString()}`}
            subtitle="Your platform commission"
            icon={MdAttachMoney}
            baseColor="#3b82f6"
          />
          <KPICard
            title="Active Subscriptions (FANS)"
            value={(subscriptionStats.activeSubscriptions || 0).toLocaleString()}
            subtitle={`${subscriptionStats.newSubscriptionsToday || 0} new today`}
            icon={MdSubscriptions}
            baseColor="#8b5cf6"
          />
          <KPICard
            title="Total Users (Agent, Creator, Fan)"
            value={(userStats.totalUsers || 0).toLocaleString()}
            subtitle={`${userStats.newUsersToday || 0} new today`}
            icon={MdPeople}
            baseColor="#6366f1"
          />
          <KPICard
            title="Total Creators"
            value={(userStats.totalCreators || 0).toLocaleString()}
            subtitle="Content creators on platform"
            icon={MdGroup}
            baseColor="#ec4899"
          />
          <KPICard
            title="Total Fans"
            value={(userStats.totalFans || 0).toLocaleString()}
            subtitle="Subscribed users"
            icon={MdGroup}
            baseColor="#22c55e"
          />
          <KPICard
            title="Active Agents"
            value={(agentStats.totalAgents || 0).toLocaleString()}
            subtitle="Managing creators"
            icon={MdGroup}
            baseColor="#f59e0b"
          />
          <KPICard
            title="Creators Under Agents"
            value={(agentStats.totalCreatorsUnderAgents || 0).toLocaleString()}
            subtitle="Agent-managed creators"
            icon={MdGroup}
            baseColor="#a855f7"
          />
        </div>

        {/* 2. REVENUE OVERVIEW */}
        <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
          {/* Revenue Cards - Premium Design */}
          <div className="lg:col-span-3 grid grid-cols-1 gap-4">
            {[
              { label: 'Today', value: financialStats.revenueToday, fee: financialStats.platformFeeToday, color: '#10b981' },
              { label: 'This Week', value: financialStats.revenueThisWeek, fee: financialStats.platformFeeThisWeek, color: theme.primary },
              { label: 'This Month', value: financialStats.revenueThisMonth, fee: financialStats.platformFeeThisMonth, color: '#8b5cf6' }
            ].map((item, i) => (
              <div 
                key={i}
                className="group relative rounded-2xl p-6 transition-all duration-400 hover:-translate-y-3 cursor-pointer overflow-hidden"
                style={{
                  background: `
                    linear-gradient(135deg, ${item.color}10 0%, ${theme.primary}06 100%),
                    linear-gradient(to bottom right, #ffffff, #fafafa)
                  `,
                  border: `2px solid ${item.color}30`,
                  boxShadow: `0 8px 24px ${item.color}18, inset 0 1px 0 rgba(255,255,255,0.8)`
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = `0 20px 50px ${item.color}40`;
                  e.currentTarget.style.background = `linear-gradient(135deg, ${item.color}18 0%, ${theme.primary}12 100%), linear-gradient(to bottom right, #ffffff, #fefefe)`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = `0 8px 24px ${item.color}18, inset 0 1px 0 rgba(255,255,255,0.8)`;
                  e.currentTarget.style.background = `linear-gradient(135deg, ${item.color}10 0%, ${theme.primary}06 100%), linear-gradient(to bottom right, #ffffff, #fafafa)`;
                }}
              >
                <div className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full blur-2xl opacity-[0.08] transition-all duration-500 group-hover:opacity-[0.15]" style={{ background: item.color }} />
                
                <div className="relative z-10 flex items-center gap-4">
                  <div 
                    className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl transition-all duration-400 group-hover:rotate-[15deg] group-hover:scale-110"
                    style={{ 
                      background: `linear-gradient(135deg, ${item.color}, ${theme.primary})`,
                      boxShadow: `0 12px 30px ${item.color}40`
                    }}
                  >
                    <MdAttachMoney className="w-7 h-7 text-white drop-shadow-sm" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                      Revenue {item.label}
                    </p>
                    <p className="text-3xl font-black leading-tight mb-1 transition-all duration-300 group-hover:scale-105 text-gray-900">
                      ${(item.value || 0).toLocaleString()}
                    </p>
                    <p className="text-xs font-semibold opacity-75" style={{ color: item.color }}>
                      Platform Fee: ${(item.fee || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Mini Chart */}
          {revenueTrends.length > 0 && (
            <div className="lg:col-span-4 bg-white rounded-xl p-6 border-2 border-gray-200 shadow-md hover:shadow-xl transition-all duration-300">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-bold text-gray-900">📈 Revenue Trend (30 Days)</h3>
                <button
                  onClick={() => router.push('/admin/dashboard/revenue-trends')}
                  className="text-sm font-semibold flex items-center gap-1 transition-all duration-200 hover:gap-2"
                  style={{ color: theme.primary }}
                >
                  Details <MdOpenInNew className="w-4 h-4" />
                </button>
              </div>
              <div className="h-40 flex items-end justify-between gap-0.5">
                {revenueTrends.map((data, index) => {
                  const maxRevenue = Math.max(...revenueTrends.map(d => d.revenue || 0));
                  const height = maxRevenue > 0 ? (data.revenue / maxRevenue) * 100 : 0;
                  return (
                    <div key={index} className="flex-1 group/bar relative">
                      <div
                        className="w-full rounded-t-sm transition-all duration-300 cursor-pointer"
                        style={{
                          height: `${height}%`,
                          background: `linear-gradient(180deg, ${theme.primary} 0%, ${theme.secondary} 100%)`,
                          minHeight: '3px',
                          opacity: 0.9
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.opacity = '1';
                          e.currentTarget.style.transform = 'scaleY(1.05)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.opacity = '0.9';
                          e.currentTarget.style.transform = 'scaleY(1)';
                        }}
                      />
                      <div className="absolute -top-14 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded-lg opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-20 shadow-lg">
                        <p className="font-bold">${data.revenue?.toLocaleString() || 0}</p>
                        <p className="text-gray-300">{data.transactions} txns</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 3. USER GROWTH */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[
            { label: 'New Today', value: userStats.newUsersToday, icon: MdPeople },
            { label: 'New This Week', value: userStats.newUsersThisWeek, icon: MdPeople },
            { label: 'New This Month', value: userStats.newUsersThisMonth, icon: MdPeople },
            { label: 'Active Users', value: userStats.activeUsers, icon: MdCheckCircle }
          ].map((item, i) => (
            <div 
              key={i}
              className="group relative rounded-xl p-6 border-2 overflow-hidden transition-all duration-300 hover:-translate-y-2 cursor-pointer"
              style={{
                background: `linear-gradient(135deg, ${theme.primary}10 0%, ${theme.secondary}05 100%)`,
                borderColor: `${theme.primary}30`,
                boxShadow: `0 6px 20px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.12)` : 'rgba(59, 130, 246, 0.12)'}`
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = `0 15px 35px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.3)` : 'rgba(59, 130, 246, 0.3)'}`;
                e.currentTarget.style.background = `linear-gradient(135deg, ${theme.primary}18 0%, ${theme.secondary}12 100%)`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = `0 6px 20px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.12)` : 'rgba(59, 130, 246, 0.12)'}`;
                e.currentTarget.style.background = `linear-gradient(135deg, ${theme.primary}10 0%, ${theme.secondary}05 100%)`;
              }}
            >
              <div className="absolute top-0 right-0 w-24 h-24 rounded-bl-full opacity-5 transition-all duration-500 group-hover:opacity-12 group-hover:scale-110" style={{ background: theme.primary }} />
              
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <div 
                    className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl transition-all duration-300 group-hover:rotate-12 group-hover:scale-110"
                    style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}
                  >
                    <item.icon className="w-7 h-7 text-white transition-all duration-300 group-hover:scale-110" />
                  </div>
                </div>
                <p className="text-sm font-bold text-gray-600 mb-2">{item.label}</p>
                <p className="text-4xl font-black transition-all duration-300 group-hover:scale-105 text-gray-900">
                  {(item.value || 0).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* 4. CONTENT & MODERATION */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: 'Total Content', value: contentStats.totalContent || 0, subtitle: `${contentStats.approvedContent || 0} approved`, icon: MdArticle, color: '#06b6d4', bg: ['#ecfeff', '#f0fdfa'] },
            { title: 'Pending Moderation', value: contentStats.pendingContent || 0, subtitle: (contentStats.pendingContent || 0) > 50 ? '⚠️ Critical!' : 'All clear', icon: MdWarning, color: '#f59e0b', bg: ['#fef3c7', '#fffbeb'], critical: (contentStats.pendingContent || 0) > 50 },
            { title: 'Approved Today', value: contentStats.contentToday || 0, subtitle: 'Content items', icon: MdCheckCircle, color: '#10b981', bg: ['#d1fae5', '#f0fdf4'] }
          ].map((card, i) => (
            <div 
              key={i}
              className={`group relative rounded-2xl p-7 transition-all duration-400 cursor-pointer overflow-hidden ${card.critical ? 'animate-pulse' : ''}`}
              style={{
                background: card.critical ? 'linear-gradient(135deg, #fee2e2, #fecaca)' : `linear-gradient(135deg, ${card.bg[0]}, ${card.bg[1]})`,
                border: `2px solid ${card.critical ? '#ef4444' : card.color}35`,
                boxShadow: card.critical ? `0 15px 40px #ef444435, inset 0 1px 0 rgba(255,255,255,0.9)` : `0 12px 35px ${card.color}22, inset 0 1px 0 rgba(255,255,255,0.95)`
              }}
              onClick={() => card.critical && router.push('/admin/content/pending')}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-10px) scale(1.03)';
                e.currentTarget.style.boxShadow = card.critical ? `0 30px 70px #ef444445` : `0 30px 70px ${card.color}35`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = card.critical ? `0 15px 40px #ef444435, inset 0 1px 0 rgba(255,255,255,0.9)` : `0 12px 35px ${card.color}22, inset 0 1px 0 rgba(255,255,255,0.95)`;
              }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1200" />
              <div className="absolute -bottom-10 -right-10 w-36 h-36 rounded-full blur-3xl opacity-[0.15] transition-all duration-600 group-hover:opacity-[0.25] group-hover:scale-125" style={{ background: card.critical ? '#ef4444' : card.color }} />
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-5">
                  <div 
                    className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl transition-all duration-500 group-hover:rotate-[22deg] group-hover:scale-[1.18]"
                    style={{ 
                      background: card.critical ? 'linear-gradient(135deg, #ef4444, #dc2626)' : `linear-gradient(135deg, ${card.color}, ${theme.primary})`,
                      boxShadow: `0 18px 45px ${card.critical ? '#ef4444' : card.color}55`
                    }}
                  >
                    <card.icon className={`w-9 h-9 text-white drop-shadow-lg transition-all duration-400 group-hover:scale-[1.12] ${card.critical ? 'animate-pulse' : ''}`} />
                  </div>
                  <div className="flex-1 text-right">
                    <p className={`text-xs font-black uppercase tracking-[0.12em] mb-3 ${card.critical ? 'text-red-700' : 'opacity-85'}`} style={{ color: card.critical ? '#ef4444' : card.color }}>
                      {card.title}
                    </p>
                    <p className={`text-5xl font-black leading-none mb-2 transition-all duration-300 group-hover:scale-[1.08] ${card.critical ? 'text-red-900' : 'text-gray-900'}`}>
                      {card.value.toLocaleString()}
                    </p>
                    <p className={`text-sm font-semibold ${card.critical ? 'text-red-700 font-bold' : 'text-gray-600'}`}>
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>


        {/* 6. HEALTH ALERTS */}
        {((financialStats.pendingTransactions || 0) > 50 || 
          (contentStats.pendingContent || 0) > 100 || 
          (agentStats.pendingAgentRequests || 0) > 10) && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              ⚠️ Health Alerts
            </h3>

            {(financialStats.pendingTransactions || 0) > 50 && (
              <div 
                className="bg-gradient-to-r from-orange-50 to-orange-100 border-2 border-orange-400 rounded-2xl p-5 flex items-center gap-4 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer group"
                onClick={() => router.push('/admin/transactions?status=pending')}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                <div className="w-14 h-14 bg-orange-500 rounded-2xl flex items-center justify-center shadow-lg group-hover:rotate-12 transition-transform duration-300">
                  <MdWarning className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-extrabold text-orange-900 text-xl">
                    {financialStats.pendingTransactions} Pending Transactions
                  </p>
                  <p className="text-sm font-medium text-orange-700">Need immediate review and processing</p>
                </div>
                <div className="px-6 py-3 bg-orange-500 text-white font-bold rounded-xl hover:bg-orange-600 transition-colors shadow-md">
                  Review →
                </div>
              </div>
            )}


            {(contentStats.pendingContent || 0) > 100 && (
              <div 
                className="bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-400 rounded-2xl p-5 flex items-center gap-4 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer group"
                onClick={() => router.push('/admin/content/pending')}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                <div className="w-14 h-14 bg-red-500 rounded-2xl flex items-center justify-center shadow-lg group-hover:rotate-12 transition-transform duration-300">
                  <MdArticle className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-extrabold text-red-900 text-xl">
                    {contentStats.pendingContent} Contents Awaiting Moderation
                  </p>
                  <p className="text-sm font-medium text-red-700">High volume requires urgent moderation</p>
                </div>
                <div className="px-6 py-3 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-colors shadow-md">
                  Moderate →
                </div>
              </div>
            )}

            {(agentStats.pendingAgentRequests || 0) > 10 && (
              <div 
                className="bg-gradient-to-r from-yellow-50 to-yellow-100 border-2 border-yellow-400 rounded-2xl p-5 flex items-center gap-4 shadow-xl hover:shadow-2xl transition-all duration-300 cursor-pointer group"
                onClick={() => router.push('/admin/agents/relationships')}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
              >
                <div className="w-14 h-14 bg-yellow-500 rounded-2xl flex items-center justify-center shadow-lg group-hover:rotate-12 transition-transform duration-300">
                  <MdPending className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-extrabold text-yellow-900 text-xl">
                    {agentStats.pendingAgentRequests} Agent Requests
                  </p>
                  <p className="text-sm font-medium text-yellow-700">New relationship requests pending approval</p>
                </div>
                <div className="px-6 py-3 bg-yellow-500 text-white font-bold rounded-xl hover:bg-yellow-600 transition-colors shadow-md">
                  Review →
                </div>
              </div>
            )}
          </div>
        )}

        {/* Transaction Status Breakdown - With Icons */}
        <div 
          className="group rounded-3xl p-7 border-2 transition-all duration-400 overflow-hidden relative"
          style={{
            background: `linear-gradient(135deg, ${theme.primary}10 0%, transparent 100%), linear-gradient(to bottom right, #ffffff, #fafafa)`,
            borderColor: `${theme.primary}35`,
            boxShadow: `0 15px 45px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.2)` : 'rgba(59, 130, 246, 0.2)'}, inset 0 1px 0 rgba(255,255,255,0.95)`
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.boxShadow = `0 25px 60px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.3)` : 'rgba(59, 130, 246, 0.3)'}`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = `0 15px 45px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.2)` : 'rgba(59, 130, 246, 0.2)'}, inset 0 1px 0 rgba(255,255,255,0.95)`;
          }}
        >
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full blur-3xl opacity-[0.08] transition-all duration-700 group-hover:opacity-[0.15]" style={{ background: theme.primary }} />
          
          <div className="relative z-10">
            <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-3">
              <span className="text-3xl">💳</span>
              <span>Transaction Status Breakdown</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                { label: 'Total', value: financialStats.totalTransactions, icon: MdReceipt, color: '#6b7280', bg: ['#f9fafb', '#ffffff'] },
                { label: 'Successful', value: financialStats.successfulTransactions, icon: MdCheckCircle, color: '#10b981', bg: ['#d1fae5', '#ecfdf5'], showPercent: true },
                { label: 'Pending', value: financialStats.pendingTransactions, icon: MdPending, color: '#f59e0b', bg: ['#fef3c7', '#fffbeb'] }
              ].map((item, i) => (
                <div 
                  key={i}
                  className="group/tx relative rounded-2xl p-6 border-2 transition-all duration-400 hover:-translate-y-3 cursor-pointer overflow-hidden"
                  style={{ 
                    background: `linear-gradient(135deg, ${item.bg[0]}, ${item.bg[1]})`,
                    borderColor: item.color + '30',
                    boxShadow: `0 12px 32px ${item.color}25, inset 0 1px 0 rgba(255,255,255,0.95)`
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-12px) scale(1.05)';
                    e.currentTarget.style.boxShadow = `0 30px 70px ${item.color}45`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0) scale(1)';
                    e.currentTarget.style.boxShadow = `0 12px 32px ${item.color}25, inset 0 1px 0 rgba(255,255,255,0.95)`;
                  }}
                >
                  {/* Shimmer */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent -translate-x-full group-hover/tx:translate-x-full transition-transform duration-1200" />
                  
                  {/* Corner glow */}
                  <div 
                    className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full blur-3xl opacity-[0.2] transition-all duration-500 group-hover/tx:opacity-[0.35] group-hover/tx:scale-125" 
                    style={{ background: item.color }} 
                  />
                  
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-4">
                      <div 
                        className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl transition-all duration-500 group-hover/tx:rotate-[20deg] group-hover/tx:scale-[1.2]"
                        style={{
                          background: `linear-gradient(135deg, ${item.color}, ${theme.primary})`,
                          boxShadow: `0 18px 45px ${item.color}55`
                        }}
                      >
                        <item.icon className="w-9 h-9 text-white drop-shadow-lg transition-all duration-400 group-hover/tx:scale-[1.15]" />
                      </div>
                    </div>
                    <p className="text-xs font-black uppercase tracking-[0.15em] mb-3 text-center" style={{ color: item.color }}>
                      {item.label}
                    </p>
                    <p className="text-5xl font-black text-gray-900 leading-none text-center mb-2 transition-all duration-300 group-hover/tx:scale-110">
                      {(item.value || 0).toLocaleString()}
                    </p>
                    {item.showPercent && financialStats.totalTransactions > 0 && (
                      <p className="text-xs font-extrabold text-green-700 text-center mt-2">
                        {Math.round((item.value / financialStats.totalTransactions) * 100)}% rate
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 7. LAST UPDATED */}
        <div className="flex justify-end">
          <div 
            className="bg-white rounded-xl px-5 py-3 border-2 shadow-md transition-all duration-300 hover:shadow-lg"
            style={{ borderColor: theme.primary + '30' }}
          >
            <p className="text-sm font-medium text-gray-700">
              ⏰ Last updated: <span className="font-bold text-gray-900">
                {lastUpdated.toLocaleTimeString()}
              </span> <span className="text-gray-500">
                ({Math.floor((new Date() - lastUpdated) / 60000)} min ago)
              </span>
            </p>
          </div>
      </div>
    </div>
  );
  }

  // AGENT DASHBOARD  
  if (userRole === 'agent') {
  return (
    <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Creator Hub', href: '/dashboard', icon: MdDashboard }]}
          title="Creator Hub"
          subtitle="Manage your creator relationships and track commission earnings 💕"
          icon={MdDashboard}
        />

        {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-200 animate-pulse h-44">
                <div className="h-4 bg-gray-200 rounded w-32 mb-4"></div>
                <div className="h-12 bg-gray-300 rounded w-28"></div>
              </div>
            ))}
              </div>
            ) : agentOverview ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: 'Active Creators', value: agentOverview.activeCreatorsCount, subtitle: 'Currently managed', icon: MdPeople, gradient: ['#e9d5ff', '#c4b5fd'], color: '#8b5cf6' },
              { title: 'Pending Approvals', value: agentOverview.pendingCreatorsCount, subtitle: 'Awaiting action', icon: MdPending, gradient: ['#fed7aa', '#fdba74'], color: '#f59e0b' },
              { title: 'Total Commission', value: `${agentOverview.currency} ${agentOverview.totalCommissionEarned.toFixed(2)}`, subtitle: 'Lifetime earnings', icon: MdAttachMoney, gradient: ['#d1fae5', '#a7f3d0'], color: '#10b981' }
            ].map((card, i) => (
              <div 
                key={i}
                className="group relative rounded-2xl p-7 border-2 shadow-lg overflow-hidden transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 cursor-pointer"
                style={{
                  background: `linear-gradient(135deg, ${card.gradient[0]} 0%, ${card.gradient[1]} 100%)`,
                  borderColor: card.color + '40'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = `0 25px 50px ${card.color}30`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 10px 15px -3px rgb(0 0 0 / 0.1)';
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div 
                      className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl transition-all duration-300 group-hover:rotate-12 group-hover:scale-110"
                      style={{ background: `linear-gradient(135deg, ${card.color}, ${card.color}dd)` }}
                    >
                      <card.icon className="w-8 h-8 text-white transition-all duration-300 group-hover:scale-125" />
                    </div>
                    <h3 className="text-sm font-bold uppercase tracking-wide" style={{ color: card.color }}>
                      {card.title}
                    </h3>
                  </div>
                  <p className="text-5xl font-extrabold text-gray-900 mb-2 transition-all duration-300 group-hover:scale-105">
                    {typeof card.value === 'number' ? card.value.toLocaleString() : card.value}
                  </p>
                  <p className="text-sm font-semibold text-gray-700">{card.subtitle}</p>
                </div>
              </div>
            ))}
              </div>
            ) : null}
      </div>
    );
  }

  // DEFAULT
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard', icon: MdDashboard }]}
        title="Dashboard"
        subtitle="Welcome to your dashboard"
        icon={MdDashboard}
      />
      </div>
  );
}
