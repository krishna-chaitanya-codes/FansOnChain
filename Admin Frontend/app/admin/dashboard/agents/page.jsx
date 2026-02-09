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
  MdGroup,
  MdPerson,
  MdTrendingUp,
  MdPercent,
  MdRefresh,
  MdAttachMoney,
  MdCheckCircle,
  MdPending,
  MdSupervisorAccount,
  MdEmojiEvents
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

export default function AgentStatisticsPage() {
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
      const data = await adminApi.getAgents();
      
      setStats(data || {});
      showSuccess('Agent statistics loaded');
    } catch (error) {
      console.error('❌ Agent Stats - Error:', error);
      showError('Failed to load agent statistics');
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
      <PageTemplate title="Agent Statistics" subtitle="Loading...">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-40 bg-gray-100 animate-pulse rounded-xl"></div>
          ))}
        </div>
      </PageTemplate>
    );
  }

  const agentStats = stats || {};

  // Prepare export data
  const exportData = [
    { metric: 'Total Agents', value: agentStats.totalAgents || 0 },
    { metric: 'Creators Under Agents', value: agentStats.totalCreatorsUnderAgents || 0 },
    { metric: 'Creators Not Under Agents', value: agentStats.totalCreatorsNotUnderAgents || 0 },
    { metric: 'Active Relationships', value: agentStats.activeAgentRelationships || 0 },
    { metric: 'Pending Requests', value: agentStats.pendingAgentRequests || 0 },
    { metric: 'Average Commission', value: `${agentStats.averageAgentCommission || 0}%` },
  ];

  const exportColumns = [
    { key: 'metric', label: 'Metric' },
    { key: 'value', label: 'Value' }
  ];

  // Chart data for creator distribution
  const creatorDistributionData = [
    { name: 'Under Agents', value: agentStats.totalCreatorsUnderAgents || 0, color: '#10b981' },
    { name: 'Independent', value: agentStats.totalCreatorsNotUnderAgents || 0, color: '#f59e0b' }
  ];

  // Chart data for relationship status
  const relationshipStatusData = [
    { name: 'Active', value: agentStats.activeAgentRelationships || 0, color: '#10b981' },
    { name: 'Pending', value: agentStats.pendingAgentRequests || 0, color: '#f59e0b' }
  ];

  // Top agents data
  const topAgentsData = (agentStats.topAgentsByCreators || []).map(agent => ({
    name: agent.agentName?.substring(0, 15) || 'Unknown',
    creators: agent.creatorCount || 0
  }));

  return (
    <PageTemplate 
      title="Agent Statistics" 
      subtitle="Agent performance and creator management analytics"
      icon={MdGroup}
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
            filename={`agent-statistics-${new Date().toISOString().split('T')[0]}`}
            label="Export Stats"
            variant="primary"
            size="md"
            showIcon={true}
          />
        </div>
      }
    >
      <div className="space-y-8">

        {/* Primary Stats - Agent Overview */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdGroup className="w-6 h-6" style={{ color: accentHex }} />
            Agent Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Total Agents"
              value={(agentStats.totalAgents || 0).toLocaleString()}
              change="Active on platform"
              icon={MdGroup}
              variant="orange"
            />
            <StatCard
              title="Creators Managed"
              value={(agentStats.totalCreatorsUnderAgents || 0).toLocaleString()}
              change={`${agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents > 0 ? (((agentStats.totalCreatorsUnderAgents || 0) / (agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents)) * 100).toFixed(0) : 0}% of all creators`}
              icon={MdPerson}
              variant="purple"
            />
            <StatCard
              title="Average Commission"
              value={`${(agentStats.averageAgentCommission || 0).toFixed(1)}%`}
              change="Platform average"
              icon={MdPercent}
              variant="blue"
            />
          </div>
        </div>

        {/* Relationship Stats */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdCheckCircle className="w-6 h-6" style={{ color: accentHex }} />
            Agent-Creator Relationships
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Active Relationships"
              value={(agentStats.activeAgentRelationships || 0).toLocaleString()}
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Pending Requests"
              value={(agentStats.pendingAgentRequests || 0).toLocaleString()}
              icon={MdPending}
              variant="orange"
            />
            <StatCard
              title="Avg Per Agent"
              value={agentStats.totalAgents > 0 ? Math.floor((agentStats.totalCreatorsUnderAgents || 0) / agentStats.totalAgents) : 0}
              change="Creators per agent"
              icon={MdTrendingUp}
              variant="blue"
            />
            <StatCard
              title="Independent Creators"
              value={(agentStats.totalCreatorsNotUnderAgents || 0).toLocaleString()}
              change="Without agents"
              icon={MdPerson}
              variant="purple"
            />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Creator Distribution Chart */}
          <div
            className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
              borderColor: `rgba(${accentRgb}, 0.2)`,
              boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
            }}
          >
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
                <MdPerson className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Creator Distribution</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={creatorDistributionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {creatorDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Relationship Status Chart */}
          <div
            className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
              borderColor: `rgba(${accentRgb}, 0.2)`,
              boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
            }}
          >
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
              <h3 className="text-lg font-bold text-zinc-900">Relationship Status</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={relationshipStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {relationshipStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

        </div>

        {/* Top Agents Leaderboard */}
        {topAgentsData.length > 0 && (
          <div
            className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, rgba(251, 191, 36, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(251, 191, 36, 0.05) 100%)`,
              borderColor: `rgba(251, 191, 36, 0.2)`,
              boxShadow: `0 20px 60px rgba(251, 191, 36, 0.15)`,
            }}
          >
            <div
              className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
              style={{
                background: `linear-gradient(90deg, #f59e0b, #d97706)`,
              }}
            />

            <div className="flex items-center gap-3 mb-6">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
                style={{
                  background: `linear-gradient(135deg, #f59e0b, #d97706)`,
                  boxShadow: `0 8px 20px rgba(251, 191, 36, 0.3)`,
                }}
              >
                <MdEmojiEvents className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-zinc-900">Top Agents Leaderboard</h3>
                <p className="text-sm text-zinc-600">Agents with most creators managed</p>
              </div>
            </div>

            {/* Horizontal Bar Chart */}
            <ResponsiveContainer width="100%" height={Math.max(topAgentsData.length * 60, 200)}>
              <BarChart data={topAgentsData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} />
                <YAxis dataKey="name" type="category" stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} width={120} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
                  }}
                />
                <Bar dataKey="creators" fill="#f59e0b" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>

            {/* Top Agents List */}
            <div className="mt-6 space-y-3">
              {(agentStats.topAgentsByCreators || []).map((agent, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 rounded-xl border-2 border-zinc-200 bg-white/50 hover:bg-white transition-all hover:shadow-lg"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-white shadow-lg"
                      style={{
                        background: 
                          index === 0 ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : 
                          index === 1 ? 'linear-gradient(135deg, #94a3b8, #64748b)' : 
                          index === 2 ? 'linear-gradient(135deg, #cd7f32, #b45309)' : 
                          'linear-gradient(135deg, #d1d5db, #9ca3af)'
                      }}
                    >
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-bold text-lg text-zinc-900">
                        {agent.agentName || 'Unknown Agent'}
                      </p>
                      <p className="text-sm text-zinc-600">
                        Agent ID: {agent.agentId}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-3xl" style={{ color: accentHex }}>
                      {agent.creatorCount || 0}
                    </p>
                    <p className="text-xs text-zinc-600 font-semibold">CREATORS</p>
                  </div>
                </div>
              ))}
              
              {topAgentsData.length === 0 && (
                <div className="text-center py-8">
                  <MdGroup className="w-12 h-12 text-zinc-300 mx-auto mb-2" />
                  <p className="text-zinc-500">No agent data available</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Detailed Statistics Grid */}
        <div
          className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
            boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
          }}
        >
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
              <MdSupervisorAccount className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900">Detailed Breakdown</h3>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Total Agents</div>
              <div className="text-2xl font-bold text-zinc-900">{(agentStats.totalAgents || 0).toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Managed Creators</div>
              <div className="text-2xl font-bold text-zinc-900">{(agentStats.totalCreatorsUnderAgents || 0).toLocaleString()}</div>
            </div>
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Avg Commission</div>
              <div className="text-2xl font-bold text-blue-600">{(agentStats.averageAgentCommission || 0).toFixed(1)}%</div>
            </div>
            <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
              <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Coverage</div>
              <div className="text-2xl font-bold text-green-600">
                {agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents > 0 ? 
                  (((agentStats.totalCreatorsUnderAgents || 0) / (agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents)) * 100).toFixed(0) : 0}%
              </div>
            </div>
          </div>

          {/* Additional Metrics */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-green-50 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <MdCheckCircle className="w-5 h-5 text-green-600" />
                <div className="text-xs text-green-700 uppercase font-semibold">Managed Creators</div>
              </div>
              <div className="text-xl font-bold text-green-900">{(agentStats.totalCreatorsUnderAgents || 0).toLocaleString()}</div>
              <div className="text-xs text-green-600 mt-1">
                {agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents > 0 ? 
                  (((agentStats.totalCreatorsUnderAgents || 0) / (agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents)) * 100).toFixed(1) : 0}% coverage
              </div>
            </div>
            
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
              <div className="flex items-center gap-2 mb-2">
                <MdPerson className="w-5 h-5 text-orange-600" />
                <div className="text-xs text-orange-700 uppercase font-semibold">Independent</div>
              </div>
              <div className="text-xl font-bold text-orange-900">{(agentStats.totalCreatorsNotUnderAgents || 0).toLocaleString()}</div>
              <div className="text-xs text-orange-600 mt-1">
                Creators without agents
              </div>
            </div>
          </div>
        </div>

      </div>
    </PageTemplate>
  );
}
