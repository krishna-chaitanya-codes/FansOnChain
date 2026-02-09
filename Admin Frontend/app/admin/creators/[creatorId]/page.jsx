'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  StatCard
} from '@/app/components/ui';
import {
  MdPerson,
  MdAttachMoney,
  MdSubscriptions,
  MdVisibility,
  MdArrowBack,
  MdRefresh,
  MdTrendingUp,
  MdContentCopy,
  MdEmail,
  MdCalendarToday,
  MdStar,
  MdAccountBalance,
  MdSupervisorAccount
} from 'react-icons/md';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

const adminApi = api.admin;

const COLORS = ['#3b82f6', '#ec4899', '#10b981', '#f59e0b'];

export default function AdminCreatorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const creatorId = params?.creatorId;
  const [creator, setCreator] = useState(null);
  const [creatorEarnings, setCreatorEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    if (!creatorId) return;
    
    setLoading(true);
    try {
      // Fetch creator details and earnings
      const [creatorData, earningsData] = await Promise.all([
        adminApi.getCreatorById(creatorId).catch(() => null),
        adminApi.getCreatorEarnings(creatorId).catch(() => null)
      ]);
      
      
      setCreator(creatorData);
      setCreatorEarnings(earningsData);
      
      if (creatorData) {
        showSuccess('Creator details loaded');
      } else {
        showError('Creator not found');
      }
    } catch (error) {
      console.error('❌ Creator Detail - Error:', error);
      showError('Failed to load creator details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creatorId]);

  // Prepare chart data
  const earningsByTypeData = (creatorEarnings?.earningsByType || []).map(item => ({
    name: item.transactionType.toUpperCase(),
    value: parseFloat(item.earningsCrypto || '0'),
    count: item.transactionCount
  }));

  const earningsByPeriodData = (creatorEarnings?.earningsByPeriod || []).map(item => ({
    period: item.period,
    earnings: parseFloat(item.earningsCrypto || '0'),
    count: item.transactionCount
  }));

  if (loading && !creator) {
    return (
      <PageTemplate 
        title="Creator Details" 
        subtitle="Loading..."
        icon={MdPerson}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  if (!creator) {
    return (
      <PageTemplate 
        title="Creator Not Found" 
        subtitle="The creator you're looking for doesn't exist"
        icon={MdPerson}
        actions={
          <button
            onClick={() => router.back()}
            className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-all flex items-center gap-2"
          >
            <MdArrowBack className="w-4 h-4" />
            Back
          </button>
        }
      >
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mb-4">
            <MdPerson className="w-8 h-8 text-zinc-400" />
          </div>
          <h3 className="text-xl font-semibold text-zinc-900 mb-2">
            Creator not found
          </h3>
          <p className="text-sm text-zinc-500">
            The creator with ID {creatorId} could not be found
          </p>
        </div>
      </PageTemplate>
    );
  }

  return (
    <PageTemplate 
      title={`${creator.firstName || ''} ${creator.lastName || ''}`.trim() || creator.username || 'Creator Details'}
      subtitle={`@${creator.username || 'unknown'} - Complete creator profile and analytics`}
      icon={MdPerson}
      actions={
        <div className="flex gap-3 items-center">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-all flex items-center gap-2"
          >
            <MdArrowBack className="w-4 h-4" />
            Back
          </button>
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
        </div>
      }
    >
      <div className="space-y-6">
        
        {/* Creator Profile Card */}
        <div
          className="rounded-2xl shadow-xl p-6 border"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
          }}
        >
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
                  className="w-24 h-24 rounded-2xl flex items-center justify-center text-3xl font-bold shadow-xl text-white"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  }}
                >
                  {(creator.firstName?.[0] || creator.username?.[0] || 'C').toUpperCase()}
                </div>
              )}
              <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-green-500 rounded-full border-4 border-white" />
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-zinc-900">
                  {`${creator.firstName || ''} ${creator.lastName || ''}`.trim() || creator.username || 'Unknown'}
                </h1>
                {creator.isVerified && (
                  <span className="text-blue-500">✓</span>
                )}
              </div>
              <p className="text-zinc-600 mb-1">@{creator.username || 'unknown'}</p>
              <p className="text-zinc-500 text-sm flex items-center gap-2">
                <MdEmail className="w-4 h-4" />
                {creator.email || 'N/A'}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  creator.isActive !== false 
                    ? 'bg-green-50 text-green-700' 
                    : 'bg-red-50 text-red-700'
                }`}>
                  {creator.isActive !== false ? 'Active' : 'Inactive'}
                </span>
                {creator.role && (
                  <span 
                    className="px-3 py-1 rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: `rgba(${accentRgb}, 0.12)`,
                      color: accentHex,
                    }}
                  >
                    {creator.role}
                  </span>
                )}
                {creator.createdAt && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                    Joined: {new Date(creator.createdAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Earnings (Crypto)"
            value={creatorEarnings?.totalEarningsCrypto || '0.00000000'}
            icon={MdAttachMoney}
            variant="green"
          />
          <StatCard
            title="Total Transactions"
            value={(creatorEarnings?.transactionCount || 0).toLocaleString()}
            icon={MdAccountBalance}
            variant="blue"
          />
          <StatCard
            title="Creator ID"
            value={creatorId}
            icon={MdPerson}
            variant="purple"
          />
        </div>

        {/* Earnings by Type */}
        {earningsByTypeData.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
              <MdTrendingUp className="w-6 h-6" style={{ color: accentHex }} />
              Earnings by Transaction Type
            </h2>
            
            <div
              className="rounded-2xl shadow-xl p-6 border"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
                borderColor: `rgba(${accentRgb}, 0.2)`,
              }}
            >
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={earningsByTypeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {earningsByTypeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${value.toFixed(8)}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Monthly Earnings Trend */}
        {earningsByPeriodData.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
              <MdTrendingUp className="w-6 h-6" style={{ color: accentHex }} />
              Monthly Earnings Trend
            </h2>
            
            <div
              className="rounded-2xl shadow-xl p-6 border"
              style={{
                background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
                borderColor: `rgba(${accentRgb}, 0.2)`,
              }}
            >
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={earningsByPeriodData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis />
                  <Tooltip formatter={(value) => `${value.toFixed(8)}`} />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="earnings" 
                    stroke={accentHex} 
                    strokeWidth={2}
                    name="Earnings (Crypto)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div
          className="rounded-2xl shadow-xl p-6 border"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
          }}
        >
          <h2 className="text-xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdAccountBalance className="w-5 h-5" style={{ color: accentHex }} />
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => router.push(`/admin/transactions/creators/${creatorId}/earnings`)}
              className="p-4 rounded-xl border-2 border-zinc-200 bg-white hover:bg-zinc-50 transition-all text-left"
              style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  }}
                >
                  <MdAttachMoney className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-zinc-900">View Detailed Earnings</p>
                  <p className="text-sm text-zinc-500">See complete earnings breakdown</p>
                </div>
              </div>
            </button>
            
            <button
              onClick={() => router.push(`/admin/users/list?role=creator&search=${creatorId}`)}
              className="p-4 rounded-xl border-2 border-zinc-200 bg-white hover:bg-zinc-50 transition-all text-left"
              style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  }}
                >
                  <MdPerson className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-zinc-900">View User Profile</p>
                  <p className="text-sm text-zinc-500">See user management details</p>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Empty State for Earnings */}
        {!loading && (!creatorEarnings || creatorEarnings.transactionCount === 0) && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mb-4">
              <MdAttachMoney className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-xl font-semibold text-zinc-900 mb-2">
              No earnings data available
            </h3>
            <p className="text-sm text-zinc-500">
              This creator has not received any payments yet
            </p>
          </div>
        )}

      </div>
    </PageTemplate>
  );
}

