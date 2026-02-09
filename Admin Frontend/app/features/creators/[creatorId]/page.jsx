'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { StatCard, PageHeader } from '@/app/components/ui';
import { api } from '@/app/api';
import { useAlert } from '@/app/contexts/AlertContext';
import { useTheme } from '@/app/contexts/ThemeContext';
import styles from '@/app/components/ui/DataTable/TradingTable.module.css';
import {
  MdArrowBack,
  MdPerson,
  MdAttachMoney,
  MdPeople,
  MdVisibility,
  MdStar,
  MdImage,
  MdVideoLibrary,
  MdArticle,
  MdThumbUp,
  MdComment,
  MdShare,
  MdEmail,
  MdDashboard,
} from 'react-icons/md';

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.message ||
  err?.apiError?.data?.message ||
  err?.apiError?.message ||
  err?.response?.data?.error ||
  err?.message ||
  fallback;

export default function CreatorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { showError } = useAlert();
  const { theme } = useTheme();
  
  const creatorId = params.creatorId;
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  
  // Creator relationship data
  const [creatorRelationship, setCreatorRelationship] = useState(null);
  
  // Analytics data
  const [dashboard, setDashboard] = useState(null);
  const [content, setContent] = useState([]);
  const [contentAnalytics, setContentAnalytics] = useState(null);
  const [earnings, setEarnings] = useState(null);
  const [subscribers, setSubscribers] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // First get all creators to find this specific one
        const myCreators = await api.getAgentCreators().catch((err) => {
          console.error('Failed to fetch creators:', err);
          // If network error, show user-friendly message
          if (err.message === 'Network Error' || err.code === 'ERR_NETWORK') {
            showError('Network Error', 'Unable to connect to the server. Please check your connection and try again.');
          } else {
            showError('Failed to load creators', getErrorMessage(err, 'Please try again'));
          }
          return [];
        });
        
        if (!Array.isArray(myCreators) || myCreators.length === 0) {
          // If no creators returned, don't show error if it was already shown above
          if (Array.isArray(myCreators)) {
            showError('No Creators Found', 'You don\'t have any creators under your agency yet.');
          }
          router.push('/features/approved-creators');
          return;
        }
        
        const relationship = myCreators.find(rel => rel.creatorId === creatorId);
        
        if (!relationship) {
          showError('Creator Not Found', 'This creator is not under your agency');
          router.push('/features/approved-creators');
          return;
        }
        
        setCreatorRelationship(relationship);

        // Try to fetch analytics data
        // Note: These endpoints currently return 403 because they require CREATOR role
        // Backend needs to add agent-specific endpoints like:
        // GET /agent/creator/:creatorId/dashboard
        // GET /agent/creator/:creatorId/content
        // etc.
        const [dashData, contentData, analyticsData, earningsData, subsData] = await Promise.all([
          api.getCreatorDashboard(creatorId).catch((err) => {
            // Only log non-network errors to avoid console spam
            if (err.message !== 'Network Error' && err.code !== 'ERR_NETWORK') {
              console.warn('Creator dashboard not accessible:', err.message);
            }
            return null;
          }),
          api.getCreatorContent(creatorId).catch((err) => {
            if (err.message !== 'Network Error' && err.code !== 'ERR_NETWORK') {
              console.warn('Creator content not accessible:', err.message);
            }
            return [];
          }),
          api.getCreatorContentAnalytics(creatorId).catch((err) => {
            if (err.message !== 'Network Error' && err.code !== 'ERR_NETWORK') {
              console.warn('Creator analytics not accessible:', err.message);
            }
            return null;
          }),
          api.getCreatorEarningsSummary(creatorId).catch((err) => {
            if (err.message !== 'Network Error' && err.code !== 'ERR_NETWORK') {
              console.warn('Earnings not accessible:', err.message);
            }
            return null;
          }),
          api.getCreatorSubscribers(creatorId, 1, 10).catch((err) => {
            if (err.message !== 'Network Error' && err.code !== 'ERR_NETWORK') {
              console.warn('Subscribers not accessible:', err.message);
            }
            return null;
          }),
        ]);

        setDashboard(dashData);
        setContent(Array.isArray(contentData) ? contentData : []);
        setContentAnalytics(analyticsData);
        setEarnings(earningsData);
        setSubscribers(subsData);
      } catch (err) {
        // Handle unexpected errors
        const errorMsg = getErrorMessage(err, 'Please try again');
        if (err.message === 'Network Error' || err.code === 'ERR_NETWORK') {
          showError('Network Error', 'Unable to connect to the server. Please check your connection and try again.');
        } else {
          showError('Failed to load creator data', errorMsg);
        }
      } finally {
        setLoading(false);
      }
    };

    if (creatorId) {
      fetchData();
    }
  }, [creatorId, router, showError]);

  // Calculate agent earnings
  const calculateAgentEarnings = (creatorEarnings, commissionPercent) => {
    if (!creatorEarnings || !commissionPercent) return null;
    const rate = parseFloat(commissionPercent) / 100;
    return {
      total: ((creatorEarnings.totalEarnings || 0) * rate) || 0,
      monthly: ((creatorEarnings.monthlyEarnings || 0) * rate) || 0,
      weekly: ((creatorEarnings.weeklyEarnings || 0) * rate) || 0,
      daily: ((creatorEarnings.dailyEarnings || 0) * rate) || 0,
    };
  };

  // Use agentEarnings from API response if available, otherwise calculate
  const agentEarnings = useMemo(() => {
    // Check if API response includes agentEarnings directly
    if (earnings?.agentEarnings) {
      const agentEarningsData = earnings.agentEarnings;
      return {
        total: parseFloat(agentEarningsData.totalEarnings || 0),
        monthly: parseFloat(agentEarningsData.monthlyEarnings || 0),
        weekly: parseFloat(agentEarningsData.weeklyEarnings || 0),
        daily: parseFloat(agentEarningsData.dailyEarnings || 0),
      };
    }
    
    // Fallback to calculation if agentEarnings not in response
    if (earnings && creatorRelationship) {
      return calculateAgentEarnings(earnings, creatorRelationship.commissionPercent);
    }
    
    return null;
  }, [earnings, creatorRelationship]);

  // Content counts
  const imageCount = content.filter(c => c.fileType === 'image').length;
  const videoCount = content.filter(c => c.fileType === 'video').length;

  const accentHex = theme?.primary || 'var(--theme-primary)';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';
  const cardBorder = `1px solid rgba(${accentRgb}, 0.12)`;
  const cardShadow = `0 25px 55px -25px rgba(${accentRgb}, 0.35)`;
  const surfaceBg = `linear-gradient(135deg, rgba(${accentRgb}, 0.035), rgba(255, 255, 255, 0.95))`;

  // Custom breadcrumbs with creator name instead of ID
  // Must be before early returns to follow Rules of Hooks
  const breadcrumbs = useMemo(() => {
    if (!creatorRelationship?.creator) {
      return [
        { label: 'Dashboard', href: '/dashboard', icon: MdDashboard },
        { label: 'My Creators', href: '/features/approved-creators', icon: MdPeople },
        { label: 'Loading...', href: '#', icon: MdPerson },
      ];
    }
    
    const creator = creatorRelationship.creator;
    return [
      { label: 'Dashboard', href: '/dashboard', icon: MdDashboard },
      { label: 'My Creators', href: '/features/approved-creators', icon: MdPeople },
      { 
        label: `${creator.firstName} ${creator.lastName}`, 
        href: `/features/creators/${creatorId}`, 
        icon: MdPerson 
      },
    ];
  }, [creatorRelationship, creatorId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-24">
          <div
            className="w-16 h-16 rounded-full border-2 border-dashed animate-spin"
            style={{ borderColor: `rgba(${accentRgb}, 0.35)` }}
          />
        </div>
      </div>
    );
  }

  if (!creatorRelationship) {
    return null;
  }

  const creator = creatorRelationship.creator;

  return (
    <div className="space-y-6">
      {/* Header with Back Button on Right */}
      <PageHeader
        breadcrumbs={breadcrumbs}
        title={`${creator.firstName} ${creator.lastName}`}
        subtitle={`@${creator.username} - Creator Analytics`}
        icon={MdPerson}
        actions={
          <button
            onClick={() => router.push('/features/approved-creators')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-200/70 bg-white/80 text-sm font-semibold text-zinc-700 shadow-sm transition-all hover:-translate-y-0.5"
          >
            <MdArrowBack className="w-4 h-4" />
            Back
          </button>
        }
      />

      {/* Creator Profile Card */}
      <section
        className="rounded-[32px] border backdrop-blur-2xl shadow-2xl"
        style={{
          background: surfaceBg,
          border: cardBorder,
          boxShadow: cardShadow,
        }}
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start gap-6">
            <div className="relative">
              {creator.profileImage ? (
                <img
                  src={creator.profileImage}
                  alt={creator.username}
                  className="w-24 h-24 rounded-2xl object-cover shadow-xl"
                />
              ) : (
                <div
                  className="w-24 h-24 rounded-2xl flex items-center justify-center text-3xl font-bold shadow-xl"
                  style={{
                    background: `rgba(${accentRgb}, 0.12)`,
                    color: accentHex,
                  }}
                >
                  {creator.firstName?.[0]}{creator.lastName?.[0]}
                </div>
              )}
              <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-green-500 rounded-full border-4 border-white" />
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-zinc-900">
                  {creator.firstName} {creator.lastName}
                </h1>
                <span className="text-blue-500">✓</span>
              </div>
              <p className="text-zinc-600 mb-1">@{creator.username}</p>
              <p className="text-zinc-500 text-sm flex items-center gap-2">
                <MdEmail className="w-4 h-4" />
                {creator.email}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700">
                  Active Creator
                </span>
                <span 
                  className="px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    backgroundColor: `rgba(${accentRgb}, 0.12)`,
                    color: accentHex,
                  }}
                >
                  Commission: {creatorRelationship.commissionPercent}%
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700">
                  Lock: {creatorRelationship.lockPeriodMonths} months
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                  Expires: {new Date(creatorRelationship.validUntil).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Agent Earnings - HIGHLIGHTED SECTION */}
      <section
        className="rounded-[32px] border backdrop-blur-2xl shadow-2xl"
        style={{
          background: `linear-gradient(135deg, rgba(16, 185, 129, 0.08), rgba(5, 150, 105, 0.05))`,
          border: `2px solid rgba(16, 185, 129, 0.3)`,
          boxShadow: `0 25px 55px -25px rgba(16, 185, 129, 0.35)`,
        }}
      >
        <div className="p-6 sm:p-8 border-b border-green-500/20">
          <h2 className="text-xl font-bold text-zinc-900 flex items-center gap-2">
            <MdAttachMoney className="w-6 h-6 text-green-600" />
            Your Earnings from This Creator
          </h2>
          <p className="text-sm text-zinc-600 mt-1">
            Commission: {creatorRelationship.commissionPercent}% of creator&apos;s revenue
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {agentEarnings ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-xl p-4 border-2 border-green-500/20 shadow-lg">
                  <p className="text-xs text-zinc-600 mb-1">Total Lifetime</p>
                  <p className="text-2xl font-bold text-green-600">
                    ${(agentEarnings.total || 0).toFixed(8).replace(/\.?0+$/, '')}
                  </p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-zinc-200 shadow">
                  <p className="text-xs text-zinc-600 mb-1">This Month</p>
                  <p className="text-xl font-bold text-zinc-900">
                    ${(agentEarnings.monthly || 0).toFixed(8).replace(/\.?0+$/, '')}
                  </p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-zinc-200 shadow">
                  <p className="text-xs text-zinc-600 mb-1">This Week</p>
                  <p className="text-xl font-bold text-zinc-900">
                    ${(agentEarnings.weekly || 0).toFixed(8).replace(/\.?0+$/, '')}
                  </p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-zinc-200 shadow">
                  <p className="text-xs text-zinc-600 mb-1">Today</p>
                  <p className="text-xl font-bold text-zinc-900">
                    ${(agentEarnings.daily || 0).toFixed(8).replace(/\.?0+$/, '')}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-zinc-50 rounded-xl p-8 text-center border border-zinc-200">
              <p className="text-zinc-600 mb-2">📊 Analytics data not available</p>
              <p className="text-sm text-zinc-500">
                Backend endpoints need to be updated to allow agents to view creator analytics
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-zinc-200">
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'content', label: 'Content' },
          { key: 'earnings', label: 'Earnings' },
          { key: 'subscribers', label: 'Subscribers' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-semibold transition-colors border-b-2 ${
              activeTab === tab.key
                ? 'border-current'
                : 'border-transparent text-zinc-600 hover:text-zinc-900'
            }`}
            style={activeTab === tab.key ? { color: accentHex } : {}}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Total Posts"
              value={contentAnalytics?.totalContent || content.length}
              icon={<MdArticle className="w-6 h-6" />}
              variant="blue"
              change={`${imageCount} images, ${videoCount} videos`}
              trend="neutral"
            />
            <StatCard
              title="Total Subscribers"
              value={dashboard?.totalSubscribers || 0}
              icon={<MdPeople className="w-6 h-6" />}
              variant="green"
              trend="neutral"
            />
            <StatCard
              title="Total Views"
              value={(contentAnalytics?.totalViews || dashboard?.totalContentViews || 0).toLocaleString()}
              icon={<MdVisibility className="w-6 h-6" />}
              variant="purple"
              change={contentAnalytics?.averageViewsPerContent ? `${(contentAnalytics.averageViewsPerContent || 0).toFixed(0)} avg/post` : null}
              trend="neutral"
            />
            <StatCard
              title="Engagement"
              value={`${contentAnalytics?.totalLikes || 0} ❤️`}
              icon={<MdThumbUp className="w-6 h-6" />}
              variant="orange"
              change={`${contentAnalytics?.totalComments || 0} comments, ${contentAnalytics?.totalShares || 0} shares`}
              trend="neutral"
            />
          </div>

          {/* Content Breakdown */}
          {contentAnalytics && (
            <section
              className="rounded-[32px] border backdrop-blur-2xl shadow-2xl"
              style={{
                background: surfaceBg,
                border: cardBorder,
                boxShadow: cardShadow,
              }}
            >
              <div className="p-6 sm:p-8">
                <h3 className="text-lg font-semibold text-zinc-900 mb-4">Content Statistics</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl p-4 border border-zinc-200">
                    <p className="text-xs text-zinc-600 mb-1">Published</p>
                    <p className="text-2xl font-bold text-zinc-900">{contentAnalytics.publishedContent}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-zinc-200">
                    <p className="text-xs text-zinc-600 mb-1">Drafts</p>
                    <p className="text-2xl font-bold text-zinc-900">{contentAnalytics.draftContent}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-zinc-200">
                    <p className="text-xs text-zinc-600 mb-1">Total Likes</p>
                    <p className="text-2xl font-bold text-red-500">{contentAnalytics.totalLikes}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-zinc-200">
                    <p className="text-xs text-zinc-600 mb-1">Engagement Rate</p>
                    <p className="text-2xl font-bold" style={{ color: accentHex }}>
                      {(contentAnalytics.averageEngagementRate || 0).toFixed(1)}%
                    </p>
                  </div>
                </div>

                {contentAnalytics.mostViewedContent && (
                  <div className="mt-6 bg-blue-50 rounded-xl p-4 border border-blue-200">
                    <p className="text-xs font-semibold text-blue-900 mb-1">Most Viewed Content</p>
                    <p className="text-sm text-blue-700 font-medium">{contentAnalytics.mostViewedContent.title}</p>
                    <p className="text-xs text-blue-600 mt-1">{contentAnalytics.mostViewedContent.views} views</p>
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}

      {/* Content Tab */}
      {activeTab === 'content' && (
        <section
          className="rounded-[32px] border backdrop-blur-2xl shadow-2xl"
          style={{
            background: surfaceBg,
            border: cardBorder,
            boxShadow: cardShadow,
          }}
        >
          <div className="p-6 sm:p-8 border-b" style={{ borderColor: `rgba(${accentRgb}, 0.12)` }}>
            <h3 className="text-lg font-semibold text-zinc-900">Content Library</h3>
            <p className="text-sm text-zinc-600 mt-1">
              Total: {content.length} posts ({imageCount} images, {videoCount} videos)
            </p>
          </div>

          <div className="p-4 sm:p-8">
            {content.length === 0 ? (
              <p className="text-center text-zinc-500 py-12">No content yet</p>
            ) : (
              <div className={styles.tableCard}>
                <div className={styles.tableContainer}>
                  <table className={styles.table}>
                    <thead>
                      <tr className={styles.headerRow}>
                        {[
                          { label: 'Title', icon: <MdArticle /> },
                          { label: 'Type', icon: <MdImage /> },
                          { label: 'Views', icon: <MdVisibility /> },
                          { label: 'Engagement', icon: <MdThumbUp /> },
                          { label: 'Date', icon: <MdStar /> },
                        ].map(({ label, icon }) => (
                          <th key={label} className={styles.headerCell}>
                            <span className={styles.headerText}>
                              <span className={styles.headerIcon} style={{ color: accentHex }}>
                                {icon}
                              </span>
                              {label}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {content.slice(0, 10).map((item) => (
                        <tr key={item.id} className={styles.bodyRow}>
                          <td className={styles.bodyCell}>
                            <span className={styles.cellText}>{item.title}</span>
                          </td>
                          <td className={styles.bodyCell}>
                            <span
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold"
                              style={{
                                backgroundColor: item.fileType === 'image' ? 'rgba(59, 130, 246, 0.12)' : 'rgba(168, 85, 247, 0.12)',
                                color: item.fileType === 'image' ? '#3b82f6' : '#a855f7',
                              }}
                            >
                              {item.fileType === 'image' ? <MdImage className="w-3 h-3" /> : <MdVideoLibrary className="w-3 h-3" />}
                              {item.fileType}
                            </span>
                          </td>
                          <td className={styles.bodyCell}>
                            <span className={styles.cellText}>{(item.viewsCount || 0).toLocaleString()}</span>
                          </td>
                          <td className={styles.bodyCell}>
                            <div className="flex items-center gap-3 text-xs text-zinc-600">
                              <span className="flex items-center gap-1">
                                <MdThumbUp className="w-3 h-3" />
                                {item.likesCount || 0}
                              </span>
                              <span className="flex items-center gap-1">
                                <MdComment className="w-3 h-3" />
                                {item.commentCount || 0}
                              </span>
                              <span className="flex items-center gap-1">
                                <MdShare className="w-3 h-3" />
                                {item.sharesCount || 0}
                              </span>
                            </div>
                          </td>
                          <td className={styles.bodyCell}>
                            <span className={styles.cellText}>
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Earnings Tab */}
      {activeTab === 'earnings' && (
        <section
          className="rounded-[32px] border backdrop-blur-2xl shadow-2xl"
          style={{
            background: surfaceBg,
            border: cardBorder,
            boxShadow: cardShadow,
          }}
        >
          <div className="p-6 sm:p-8 border-b" style={{ borderColor: `rgba(${accentRgb}, 0.12)` }}>
            <h3 className="text-lg font-semibold text-zinc-900">Earnings Breakdown</h3>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {earnings ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl p-4 border border-zinc-200">
                    <p className="text-xs text-zinc-600 mb-1">Creator Total</p>
                    <p className="text-xl font-bold text-zinc-900">${(earnings.totalEarnings || 0).toFixed(2)}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-zinc-200">
                    <p className="text-xs text-zinc-600 mb-1">Monthly</p>
                    <p className="text-xl font-bold text-zinc-900">${(earnings.monthlyEarnings || 0).toFixed(2)}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-zinc-200">
                    <p className="text-xs text-zinc-600 mb-1">Weekly</p>
                    <p className="text-xl font-bold text-zinc-900">${(earnings.weeklyEarnings || 0).toFixed(2)}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-zinc-200">
                    <p className="text-xs text-zinc-600 mb-1">Daily</p>
                    <p className="text-xl font-bold text-zinc-900">${(earnings.dailyEarnings || 0).toFixed(2)}</p>
                  </div>
                </div>

                {agentEarnings && (
                  <div className="bg-green-50 rounded-xl p-6 border-2 border-green-500/30">
                    <h4 className="font-semibold text-green-900 mb-4">Your Commission Earnings</h4>
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <p className="text-xs text-green-700">Total</p>
                        <p className="text-2xl font-bold text-green-600">${(agentEarnings.total || 0).toFixed(8).replace(/\.?0+$/, '')}</p>
                      </div>
                      <div>
                        <p className="text-xs text-green-700">Monthly</p>
                        <p className="text-xl font-bold text-green-600">${(agentEarnings.monthly || 0).toFixed(8).replace(/\.?0+$/, '')}</p>
                      </div>
                      <div>
                        <p className="text-xs text-green-700">Weekly</p>
                        <p className="text-xl font-bold text-green-600">${(agentEarnings.weekly || 0).toFixed(8).replace(/\.?0+$/, '')}</p>
                      </div>
                      <div>
                        <p className="text-xs text-green-700">Daily</p>
                        <p className="text-xl font-bold text-green-600">${(agentEarnings.daily || 0).toFixed(8).replace(/\.?0+$/, '')}</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-center text-zinc-500 py-8">Loading earnings data...</p>
            )}
          </div>
        </section>
      )}

      {/* Subscribers Tab */}
      {activeTab === 'subscribers' && (
        <section
          className="rounded-[32px] border backdrop-blur-2xl shadow-2xl"
          style={{
            background: surfaceBg,
            border: cardBorder,
            boxShadow: cardShadow,
          }}
        >
          <div className="p-6 sm:p-8 border-b" style={{ borderColor: `rgba(${accentRgb}, 0.12)` }}>
            <h3 className="text-lg font-semibold text-zinc-900">Subscribers</h3>
            <p className="text-sm text-zinc-600 mt-1">
              Total: {dashboard?.totalSubscribers || 0} active subscribers
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {subscribers && subscribers.items && subscribers.items.length > 0 ? (
              <div className={styles.tableCard}>
                <div className={styles.tableContainer}>
                  <table className={styles.table}>
                    <thead>
                      <tr className={styles.headerRow}>
                        {[
                          { label: 'Subscriber', icon: <MdPerson /> },
                          { label: 'Tier', icon: <MdStar /> },
                          { label: 'Subscribed', icon: <MdStar /> },
                          { label: 'Monthly Spent', icon: <MdAttachMoney /> },
                          { label: 'Status', icon: <MdStar /> },
                        ].map(({ label, icon }) => (
                          <th key={label} className={styles.headerCell}>
                            <span className={styles.headerText}>
                              <span className={styles.headerIcon} style={{ color: accentHex }}>
                                {icon}
                              </span>
                              {label}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {subscribers.items.map((sub) => (
                        <tr key={`${sub.id}-${sub.subscribedAt}`} className={styles.bodyRow}>
                          <td className={styles.bodyCell}>
                            <div className="flex items-center gap-3">
                              <div
                                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold"
                                style={{
                                  background: `rgba(${accentRgb}, 0.12)`,
                                  color: accentHex,
                                }}
                              >
                                {sub.username?.[0]?.toUpperCase() || 'U'}
                              </div>
                              <div>
                                <p className={styles.cellText}>{sub.username || 'Anonymous'}</p>
                                <p className="text-xs text-zinc-500">{sub.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className={styles.bodyCell}>
                            <span
                              className="inline-flex px-3 py-1 rounded-full text-xs font-semibold capitalize"
                              style={{
                                backgroundColor: `rgba(${accentRgb}, 0.12)`,
                                color: accentHex,
                              }}
                            >
                              {sub.subscriptionTier || 'basic'}
                            </span>
                          </td>
                          <td className={styles.bodyCell}>
                            <span className={styles.cellText}>
                              {new Date(sub.subscribedAt).toLocaleDateString()}
                            </span>
                          </td>
                          <td className={styles.bodyCell}>
                            <span className="font-semibold text-green-600">
                              ${(sub.monthlySpent || 0).toFixed(2)}
                            </span>
                          </td>
                          <td className={styles.bodyCell}>
                            <span
                              className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                                sub.isActive
                                  ? 'bg-green-50 text-green-700'
                                  : 'bg-zinc-100 text-zinc-600'
                              }`}
                            >
                              {sub.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="text-center text-zinc-500 py-12">No subscribers yet</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

