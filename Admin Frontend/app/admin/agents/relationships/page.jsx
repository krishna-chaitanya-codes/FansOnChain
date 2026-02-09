'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  DataTable,
  StatCard
} from '@/app/components/ui';
import ExportCSVButton from '@/app/components/ExportCSV/ExportCSVButton';
import Pagination from '@/app/components/Pagination/Pagination';

const adminApi = api.admin;
import {
  MdGroup,
  MdCheckCircle,
  MdPending,
  MdPerson,
  MdPercent,
  MdRefresh,
  MdAttachMoney,
  MdCalendarToday,
  MdLink,
  MdEmail,
  MdVisibility
} from 'react-icons/md';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip
} from 'recharts';

export default function CreatorAgentRelationshipsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [stats, setStats] = useState(null);
  const [relationships, setRelationships] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    setLoading(true);
    try {
      // apiData returns response.data directly
      const [agentStatsData, relationshipsData] = await Promise.all([
        adminApi.getAgents(),
        adminApi.getAgentRelationships()
      ]);
 
      setStats(agentStatsData || {});
      
      // Handle relationships data
      const relArray = Array.isArray(relationshipsData) ? relationshipsData : [];
      setRelationships(relArray);
      
      showSuccess(`Loaded ${relArray.length} relationships`);
    } catch (error) {
      console.error('❌ Relationships - Error:', error);
      showError('Failed to load relationships');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prepare table data
  const allTableData = relationships.map((rel, index) => ({
    id: rel.id || index,
    agentAvatar: (rel.agent?.firstName || rel.agent?.username || 'A').charAt(0).toUpperCase(),
    agentName: rel.agent?.firstName && rel.agent?.lastName 
      ? `${rel.agent.firstName} ${rel.agent.lastName}` 
      : rel.agent?.username || 'Unknown Agent',
    agentUsername: `@${rel.agent?.username || 'unknown'}`,
    agentEmail: rel.agent?.email || 'N/A',
    creatorAvatar: (rel.creator?.firstName || rel.creator?.username || 'C').charAt(0).toUpperCase(),
    creatorName: rel.creator?.firstName && rel.creator?.lastName 
      ? `${rel.creator.firstName} ${rel.creator.lastName}` 
      : rel.creator?.username || 'Unknown Creator',
    creatorUsername: `@${rel.creator?.username || 'unknown'}`,
    commission: rel.commissionPercent || 0,
    lockPeriod: rel.lockPeriodMonths || 0,
    status: rel.status || (rel.validUntil && new Date(rel.validUntil) > new Date() ? 'active' : 'expired'),
    validUntil: rel.validUntil ? new Date(rel.validUntil).toLocaleDateString() : 'N/A',
    createdAt: rel.createdAt ? new Date(rel.createdAt).toLocaleDateString() : 'N/A',
    rawRel: rel
  }));

  // Filter by search term
  const filteredData = allTableData.filter((rel) => {
    if (!searchTerm) return true;
    
    const term = searchTerm.toLowerCase();
    return (
      rel.agentName.toLowerCase().includes(term) ||
      rel.agentUsername.toLowerCase().includes(term) ||
      rel.creatorName.toLowerCase().includes(term) ||
      rel.creatorUsername.toLowerCase().includes(term)
    );
  });

  // Paginate filtered data
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  const exportColumns = [
    { key: 'agentName', label: 'Agent Name' },
    { key: 'agentEmail', label: 'Agent Email' },
    { key: 'creatorName', label: 'Creator Name' },
    { key: 'commission', label: 'Commission (%)' },
    { key: 'lockPeriod', label: 'Lock Period (months)' },
    { key: 'status', label: 'Status' },
    { key: 'validUntil', label: 'Valid Until' },
    { key: 'createdAt', label: 'Created Date' }
  ];

  // Handlers
  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const clearSearch = () => {
    setSearchTerm('');
    setCurrentPage(1);
  };

  const agentStats = stats || {};
  
  // Chart data
  const statusChartData = [
    { name: 'Active', value: agentStats.activeAgentRelationships || 0, color: '#10b981' },
    { name: 'Pending', value: agentStats.pendingAgentRequests || 0, color: '#f59e0b' }
  ];

  return (
    <PageTemplate 
      title="Creator-Agent Relations" 
      subtitle="Agent-creator relationship management and analytics"
      icon={MdLink}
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

          {/* Export All Button */}
          {allTableData.length > 0 && (
            <ExportCSVButton
              data={allTableData}
              columns={exportColumns}
              filename={`agent-relationships-all-${new Date().toISOString().split('T')[0]}`}
              label="Export All"
              variant="primary"
              size="md"
              showIcon={true}
            />
          )}
        </div>
      }
    >
      <div className="space-y-8">

        {/* Primary Stats */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdLink className="w-6 h-6" style={{ color: accentHex }} />
            Relationship Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Active Relationships"
              value={(agentStats.activeAgentRelationships || 0).toLocaleString()}
              change="Currently active"
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Pending Requests"
              value={(agentStats.pendingAgentRequests || 0).toLocaleString()}
              change="Awaiting approval"
              icon={MdPending}
              variant="orange"
            />
            <StatCard
              title="Managed Creators"
              value={(agentStats.totalCreatorsUnderAgents || 0).toLocaleString()}
              change={`${agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents > 0 ? (((agentStats.totalCreatorsUnderAgents || 0) / (agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents)) * 100).toFixed(0) : 0}% coverage`}
              icon={MdPerson}
              variant="purple"
            />
            <StatCard
              title="Avg Commission"
              value={`${(agentStats.averageAgentCommission || 0).toFixed(1)}%`}
              change="Platform average"
              icon={MdPercent}
              variant="blue"
            />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Status Distribution Chart */}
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
                <MdCheckCircle className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Relationship Status</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Summary Stats Grid */}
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
                <MdGroup className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Quick Stats</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
                <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Total Agents</div>
                <div className="text-3xl font-bold text-zinc-900">{(agentStats.totalAgents || 0).toLocaleString()}</div>
              </div>
              <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
                <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Managed Creators</div>
                <div className="text-3xl font-bold text-zinc-900">{(agentStats.totalCreatorsUnderAgents || 0).toLocaleString()}</div>
              </div>
              <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
                <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Avg Commission</div>
                <div className="text-3xl font-bold text-blue-600">{(agentStats.averageAgentCommission || 0).toFixed(1)}%</div>
              </div>
              <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
                <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Coverage</div>
                <div className="text-3xl font-bold text-green-600">
                  {agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents > 0 ? 
                    (((agentStats.totalCreatorsUnderAgents || 0) / (agentStats.totalCreatorsUnderAgents + agentStats.totalCreatorsNotUnderAgents)) * 100).toFixed(0) : 0}%
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Search and Export Bar */}
        <div className="flex items-center gap-4 flex-wrap">
          {/* Search Bar */}
          <div className="flex-1 min-w-[300px] relative">
            <svg
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search by agent or creator name..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full h-10 pl-10 pr-10 rounded-full border-2 border-zinc-200 bg-white text-sm transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-opacity-50"
              style={{ borderColor: searchTerm ? `rgba(${accentRgb}, 0.3)` : undefined }}
            />
            {searchTerm && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
                aria-label="Clear search"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Results Counter */}
          <div className="text-sm text-zinc-600 flex items-center gap-2">
            {searchTerm && (
              <>
                Found <span className="font-semibold" style={{ color: accentHex }}>{filteredData.length}</span> result{filteredData.length !== 1 ? 's' : ''}
                {' '}/
              </>
            )}
            <span className="font-semibold">{allTableData.length}</span> total
          </div>

          {/* Export Filtered Button */}
          {filteredData.length > 0 && (
            <ExportCSVButton
              data={filteredData}
              columns={exportColumns}
              filename={`relationships-${searchTerm ? 'filtered' : 'all'}-${new Date().toISOString().split('T')[0]}`}
              label={searchTerm ? `Export (${filteredData.length})` : "Export CSV"}
              variant="secondary"
              size="md"
              showIcon={true}
            />
          )}
        </div>

        {/* Beautiful Table Container */}
        <div
          className="rounded-2xl shadow-2xl p-6 transform transition-all backdrop-blur-xl border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(251, 191, 36, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(251, 191, 36, 0.05) 100%)`,
            borderColor: `rgba(251, 191, 36, 0.2)`,
            boxShadow: `0 20px 60px rgba(251, 191, 36, 0.15), 0 0 0 1px rgba(251, 191, 36, 0.1)`,
          }}
        >
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, #f59e0b, #d97706)`,
            }}
          />

          {/* Table Title */}
          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, #f59e0b, #d97706)`,
                boxShadow: `0 8px 20px rgba(251, 191, 36, 0.3)`,
              }}
            >
              <MdLink className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Relationship Directory</h3>
              <p className="text-sm text-zinc-600">All agent-creator partnerships</p>
            </div>
          </div>

          {/* Table */}
          <DataTable
            data={paginatedData}
            showSerialNumber={false}
            columns={[
              {
                key: 'agent',
                label: 'AGENT',
                headerIcon: <MdGroup className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center font-bold text-white shadow-md">
                      {row.agentAvatar}
                    </div>
                    <div>
                      <p className="font-bold text-zinc-900 dark:text-zinc-100">{row.agentName}</p>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">{row.agentUsername}</p>
                    </div>
                  </div>
                )
              },
              {
                key: 'creator',
                label: 'CREATOR',
                headerIcon: <MdPerson className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-pink-600 flex items-center justify-center font-bold text-white shadow-md">
                      {row.creatorAvatar}
                    </div>
                    <div>
                      <p className="font-bold text-zinc-900 dark:text-zinc-100">{row.creatorName}</p>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">{row.creatorUsername}</p>
                    </div>
                  </div>
                )
              },
              {
                key: 'commission',
                label: 'COMMISSION',
                headerIcon: <MdPercent className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-2">
                    <MdPercent className="w-5 h-5 text-blue-500" />
                    <span className="font-bold text-blue-600 dark:text-blue-400 text-lg">
                      {row.commission}%
                    </span>
                  </div>
                )
              },
              {
                key: 'lockPeriod',
                label: 'LOCK PERIOD',
                headerIcon: <MdCalendarToday className="w-5 h-5" />,
                render: (row) => (
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {row.lockPeriod} months
                  </span>
                )
              },
              {
                key: 'status',
                label: 'STATUS',
                headerIcon: <MdCheckCircle className="w-5 h-5" />,
                render: (row) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit ${
                    row.status === 'active' ? 'bg-green-500/20 text-green-600' : 
                    row.status === 'pending' ? 'bg-yellow-500/20 text-yellow-600' :
                    'bg-red-500/20 text-red-600'
                  }`}>
                    {row.status === 'active' ? <MdCheckCircle className="w-4 h-4" /> : <MdPending className="w-4 h-4" />}
                    {row.status.toUpperCase()}
                  </span>
                )
              },
              {
                key: 'validUntil',
                label: 'VALID UNTIL',
                headerIcon: <MdCalendarToday className="w-5 h-5" />,
                render: (row) => (
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {row.validUntil}
                  </span>
                )
              },
              {
                key: 'createdAt',
                label: 'CREATED',
                headerIcon: <MdCalendarToday className="w-5 h-5" />,
                render: (row) => (
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {row.createdAt}
                  </span>
                )
              }
            ]}
            selectable={false}
            loading={loading}
          />

          {/* Empty State */}
          {filteredData.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-orange-100 mb-4">
                <MdLink className="w-8 h-8 text-orange-600" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                {searchTerm ? 'No results found' : 'No relationships available'}
              </h3>
              <p className="text-sm text-zinc-500">
                {searchTerm ? 'Try adjusting your search terms' : 'Relationships will appear here'}
              </p>
            </div>
          )}

          {/* Pagination */}
          {filteredData.length > 0 && (
            <div className="mt-6">
              <Pagination
                totalItems={filteredData.length}
                itemsPerPage={itemsPerPage}
                currentPage={currentPage}
                onPageChange={handlePageChange}
                onItemsPerPageChange={handleItemsPerPageChange}
                itemsPerPageOptions={[5, 10, 20, 50]}
                showProgressBar={true}
                showItemRange={true}
              />
            </div>
          )}

          {/* Stats Footer */}
          <div
            className="mt-6 p-4 rounded-xl border"
            style={{
              background: 'rgba(255, 255, 255, 0.6)',
              borderColor: `rgba(251, 191, 36, 0.15)`,
            }}
          >
            <div className="flex items-center justify-between text-sm flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-orange-500" />
                <span className="text-zinc-600 font-medium">
                  Showing {startIndex + 1}-{Math.min(endIndex, filteredData.length)} of {filteredData.length} relationships
                  {searchTerm && ` (filtered from ${allTableData.length})`}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <MdCheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-zinc-600 font-medium">
                    {filteredData.filter(r => r.status === 'active').length} active
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MdPending className="w-4 h-4 text-orange-500" />
                  <span className="text-zinc-600 font-medium">
                    {filteredData.filter(r => r.status === 'pending').length} pending
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </PageTemplate>
  );
}
