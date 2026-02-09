'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AutoPageHeader, StatCard } from '@/app/components/ui';
import { api } from '@/app/api';
import { useAlert } from '@/app/contexts/AlertContext';
import { useTheme } from '@/app/contexts/ThemeContext';
import ReferralShareBox from '@/app/components/agent/ReferralShareBox';
import {
  MdDashboard,
  MdPeople,
  MdPending,
  MdAttachMoney,
  MdLock,
  MdShare,
  MdRefresh,
  MdPersonAdd,
  MdPerson,
  MdTrendingUp,
  MdCheckCircle,
} from 'react-icons/md';

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.message ||
  err?.apiError?.data?.message ||
  err?.apiError?.message ||
  err?.response?.data?.error ||
  err?.message ||
  fallback;

export default function AgentDashboardPage() {
  const router = useRouter();
  const { showSuccess, showError } = useAlert();
  const { theme } = useTheme();
  
  const [referralData, setReferralData] = useState(null);
  const [creators, setCreators] = useState([]);
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [refData, creatorsData, pendingData] = await Promise.all([
        api.getAgentReferralLink().catch(() => null),
        api.getAgentCreators().catch(() => []),
        api.getAgentPendingCreators().catch(() => []),
      ]);
      
      setReferralData(refData);
      setCreators(Array.isArray(creatorsData) ? creatorsData : []);
      setPending(Array.isArray(pendingData) ? pendingData : []);
    } catch (err) {
      showError('Unable to load dashboard', getErrorMessage(err, 'Please try again later.'));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Calculate stats
  const activeLockCount = creators.filter(c => c.validUntil && new Date(c.validUntil) > new Date()).length;
  const totalCommission = creators.reduce((sum, c) => sum + parseFloat(c.commissionPercent || 0), 0);
  const avgCommission = creators.length > 0 ? (totalCommission / creators.length).toFixed(2) : '0.00';

  const recentActivity = [...pending]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const accentHex = theme?.primary || 'var(--theme-primary)';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';
  const cardBorder = `1px solid rgba(${accentRgb}, 0.12)`;
  const cardShadow = `0 25px 55px -25px rgba(${accentRgb}, 0.35)`;
  const surfaceBg = `linear-gradient(135deg, rgba(${accentRgb}, 0.035), rgba(255, 255, 255, 0.95))`;

  const getCreatorDisplayName = (rel) => {
    if (!rel.creator) return 'Unknown Creator';
    const firstName = rel.creator.firstName || '';
    const lastName = rel.creator.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim();
    return fullName || rel.creator.username || rel.creator.email || 'Unknown Creator';
  };

  const getTimeAgo = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const handleCopyLink = async () => {
    if (!referralData?.referralLink) {
      showError('No referral link', 'Referral link not available');
      return;
    }

    try {
      await navigator.clipboard.writeText(referralData.referralLink);
      showSuccess('Copied!', 'Referral link copied to clipboard');
    } catch {
      showError('Failed to copy', 'Could not copy referral link');
    }
  };

  return (
    <div className="space-y-6">
      <AutoPageHeader
        title="Agent Dashboard"
        subtitle="Manage your creator relationships and monitor your growth"
        icon={MdDashboard}
        actions={
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/70 bg-white/80 px-4 py-2 text-sm font-semibold text-zinc-700 shadow-sm transition-all hover:-translate-y-0.5 disabled:opacity-50"
          >
            <MdRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} style={{ color: accentHex }} />
            Refresh
          </button>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Active Creators"
          value={loading ? '...' : creators.length}
          icon={<MdPeople className="w-6 h-6" />}
          variant="blue"
          importance="high"
          change={creators.length > 0 ? `${creators.length} total` : null}
          trend="neutral"
          onClick={() => router.push('/features/approved-creators')}
        />
        
        <StatCard
          title="Pending Requests"
          value={loading ? '...' : pending.length}
          icon={<MdPending className="w-6 h-6" />}
          variant="orange"
          importance="high"
          change={pending.length > 0 ? 'Needs action' : 'All caught up'}
          trend={pending.length > 0 ? 'up' : 'neutral'}
          onClick={() => router.push('/features/requests/pending')}
        />
        
        <StatCard
          title="Avg Commission"
          value={loading ? '...' : `${avgCommission}%`}
          icon={<MdAttachMoney className="w-6 h-6" />}
          variant="green"
          importance="medium"
          change={creators.length > 0 ? `Across ${creators.length} creators` : null}
          trend="neutral"
        />
        
        <StatCard
          title="Active Locks"
          value={loading ? '...' : activeLockCount}
          icon={<MdLock className="w-6 h-6" />}
          variant="purple"
          importance="medium"
          change={activeLockCount > 0 ? `${activeLockCount} active` : 'No active locks'}
          trend="neutral"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Referral Link Card - Takes 2 columns */}
        <div className="lg:col-span-2">
          <section
            className="rounded-[32px] border backdrop-blur-2xl shadow-2xl transition-shadow h-full"
            style={{
              background: surfaceBg,
              border: cardBorder,
              boxShadow: cardShadow,
            }}
          >
            <div
              className="p-6 sm:p-8 border-b"
              style={{ borderColor: `rgba(${accentRgb}, 0.12)` }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary))`,
                  }}
                >
                  <MdShare className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-zinc-900 tracking-tight">Your Referral Link</h3>
                  <p className="text-sm text-zinc-600/90 mt-0.5">
                    Share this link to invite creators
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div
                    className="w-8 h-8 rounded-full border-2 border-dashed animate-spin"
                    style={{ borderColor: `rgba(${accentRgb}, 0.35)` }}
                  />
                </div>
              ) : referralData ? (
                <ReferralShareBox
                  referralLink={referralData.referralLink}
                  referralCode={referralData.referralCode}
                  showTitle={false}
                />
              ) : (
                <div className="text-center py-8">
                  <p className="text-sm text-zinc-500">Unable to load referral link</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Recent Activity - Takes 1 column */}
        <div className="lg:col-span-1">
          <section
            className="rounded-[32px] border backdrop-blur-2xl shadow-2xl transition-shadow h-full"
            style={{
              background: surfaceBg,
              border: cardBorder,
              boxShadow: cardShadow,
            }}
          >
            <div
              className="p-6 border-b"
              style={{ borderColor: `rgba(${accentRgb}, 0.12)` }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary))`,
                  }}
                >
                  <MdTrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-zinc-900 tracking-tight">Recent Activity</h3>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-3 max-h-96 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div
                    className="w-6 h-6 rounded-full border-2 border-dashed animate-spin"
                    style={{ borderColor: `rgba(${accentRgb}, 0.35)` }}
                  />
                </div>
              ) : recentActivity.length === 0 ? (
                <div className="text-center py-8">
                  <MdCheckCircle className="w-12 h-12 mx-auto mb-2 text-zinc-300" />
                  <p className="text-sm text-zinc-500">No recent activity</p>
                </div>
              ) : (
                recentActivity.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3 p-3 rounded-xl hover:bg-zinc-50 transition-colors cursor-pointer"
                    onClick={() => router.push('/features/requests/pending')}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        background: `rgba(${accentRgb}, 0.12)`,
                        color: accentHex,
                      }}
                    >
                      {activity.relationshipType === 'referral' ? (
                        <MdPersonAdd className="w-4 h-4" />
                      ) : (
                        <MdPerson className="w-4 h-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-zinc-900 font-medium truncate">
                        {getCreatorDisplayName(activity)}
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">
                        {activity.relationshipType === 'referral'
                          ? 'Signed up via referral'
                          : `Requested ${activity.proposedCommissionPercent}%, ${activity.proposedLockPeriodMonths}mo`}
                      </p>
                      <p className="text-[10px] text-zinc-400 mt-1">
                        {getTimeAgo(activity.createdAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {recentActivity.length > 0 && (
              <div
                className="p-4 border-t"
                style={{ borderColor: `rgba(${accentRgb}, 0.12)` }}
              >
                <button
                  onClick={() => router.push('/features/requests/pending')}
                  className="w-full text-center text-sm font-semibold py-2 rounded-lg hover:bg-zinc-50 transition-colors"
                  style={{ color: accentHex }}
                >
                  View All Pending ({pending.length})
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Quick Actions */}
      <section
        className="rounded-[32px] border backdrop-blur-2xl shadow-2xl transition-shadow"
        style={{
          background: surfaceBg,
          border: cardBorder,
          boxShadow: cardShadow,
        }}
      >
        <div
          className="p-6 sm:p-8 border-b"
          style={{ borderColor: `rgba(${accentRgb}, 0.12)` }}
        >
          <h3 className="text-lg font-semibold text-zinc-900 tracking-tight">Quick Actions</h3>
        </div>
        
        <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            onClick={() => router.push('/features/requests/pending')}
            className="p-6 rounded-2xl border-2 bg-white hover:bg-zinc-50 transition-all hover:-translate-y-1 text-left group"
            style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg mb-4 group-hover:scale-110 transition-transform"
              style={{
                background: 'linear-gradient(135deg, #f59e0b, #d97706)',
              }}
            >
              <MdPending className="w-6 h-6" />
            </div>
            <h4 className="font-semibold text-zinc-900 mb-1">Review Pending</h4>
            <p className="text-sm text-zinc-600">Approve or reject creator requests</p>
            {pending.length > 0 && (
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-600">
                {pending.length} waiting
              </div>
            )}
          </button>

          <button
            onClick={() => router.push('/features/approved-creators')}
            className="p-6 rounded-2xl border-2 bg-white hover:bg-zinc-50 transition-all hover:-translate-y-1 text-left group"
            style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg mb-4 group-hover:scale-110 transition-transform"
              style={{
                background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
              }}
            >
              <MdPeople className="w-6 h-6" />
            </div>
            <h4 className="font-semibold text-zinc-900 mb-1">Manage Creators</h4>
            <p className="text-sm text-zinc-600">View all your active creators</p>
            {creators.length > 0 && (
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                {creators.length} active
              </div>
            )}
          </button>

          <button
            onClick={handleCopyLink}
            className="p-6 rounded-2xl border-2 bg-white hover:bg-zinc-50 transition-all hover:-translate-y-1 text-left group"
            style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg mb-4 group-hover:scale-110 transition-transform"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary))`,
              }}
            >
              <MdShare className="w-6 h-6" />
            </div>
            <h4 className="font-semibold text-zinc-900 mb-1">Share Referral Link</h4>
            <p className="text-sm text-zinc-600">Invite creators to join you</p>
          </button>
        </div>
      </section>
    </div>
  );
}
