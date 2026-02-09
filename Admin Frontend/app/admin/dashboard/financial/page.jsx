'use client';

import { useState, useEffect } from 'react';
import { api } from '@/app/api';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  StatCard
} from '@/app/components/ui';

const adminApi = api.admin;
import {
  MdAttachMoney,
  MdPeople,
  MdGroups,
  MdSubscriptions,
  MdImageAspectRatio,
  MdCardGiftcard,
  MdTrendingUp
} from 'react-icons/md';

export default function FinancialOverviewPage() {
  const { showSuccess, showError } = useAlert();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      // apiData returns response.data directly, so no need to access .data again
      const data = await adminApi.getDashboard();
      
      setStats(data);
      
      if (data?.financialStats) {
        showSuccess('Financial data loaded successfully');
      } else {
        showError('No financial data available');
      }
    } catch (error) {
      console.error('❌ Financial page - Error:', error);
      showError('Failed to load financial data');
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
      <PageTemplate title="Financial Overview" description="Loading...">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  const financialStats = stats?.financialStats || {};

  return (
    <PageTemplate 
      title="Financial Overview" 
      subtitle="Complete financial statistics and revenue breakdown"
      icon={MdAttachMoney}
    >
      <div className="space-y-8">

        {/* Top 4 KPI Cards - Using existing StatCard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Transaction Volume"
            value={`$${(financialStats.totalTransactionVolume || 0).toLocaleString()}`}
            icon={MdTrendingUp}
            variant="blue"
          />
          
          <StatCard
            title="Platform Revenue"
            value={`$${(financialStats.totalPlatformRevenue || 0).toLocaleString()}`}
            icon={MdAttachMoney}
            variant="green"
          />
          
          <StatCard
            title="Creator Earnings"
            value={`$${(financialStats.totalCreatorEarnings || 0).toLocaleString()}`}
            icon={MdPeople}
            variant="purple"
          />
          
          <StatCard
            title="Agent Earnings"
            value={`$${(financialStats.totalAgentEarnings || 0).toLocaleString()}`}
            icon={MdGroups}
            variant="orange"
          />
        </div>

        {/* Revenue by Transaction Type */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900">
            Revenue by Transaction Type
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Subscription Revenue"
              value={`$${(financialStats.totalSubscriptionRevenue || 0).toLocaleString()}`}
              icon={MdSubscriptions}
              variant="purple"
            />

            <StatCard
              title="PPV Revenue"
              value={`$${(financialStats.totalPpvRevenue || 0).toLocaleString()}`}
              icon={MdImageAspectRatio}
              variant="emerald"
            />

            <StatCard
              title="Tip Revenue"
              value={`$${(financialStats.totalTipRevenue || 0).toLocaleString()}`}
              icon={MdCardGiftcard}
              variant="orange"
            />
          </div>
        </div>

        {/* Revenue Breakdown */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900">
            Revenue Breakdown
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Today"
              value={`$${(financialStats.revenueToday || 0).toLocaleString()}`}
              change={`Fee: $${(financialStats.platformFeeToday || 0).toLocaleString()}`}
              variant="green"
            />

            <StatCard
              title="This Week"
              value={`$${(financialStats.revenueThisWeek || 0).toLocaleString()}`}
              change={`Fee: $${(financialStats.platformFeeThisWeek || 0).toLocaleString()}`}
              variant="blue"
            />

            <StatCard
              title="This Month"
              value={`$${(financialStats.revenueThisMonth || 0).toLocaleString()}`}
              change={`Fee: $${(financialStats.platformFeeThisMonth || 0).toLocaleString()}`}
              variant="purple"
            />
          </div>
        </div>
      </div>
    </PageTemplate>
  );
}
