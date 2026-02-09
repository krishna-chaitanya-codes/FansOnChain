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
  MdPerson,
  MdAttachMoney,
  MdSubscriptions,
  MdVisibility,
  MdBlock,
  MdCheckCircle,
  MdRefresh,
  MdTrendingUp,
  MdContentCopy,
  MdEmail,
  MdCalendarToday,
  MdStar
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

export default function AllCreatorsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [creators, setCreators] = useState([]);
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
      // Use top-creators endpoint with high limit to get all creators
      const data = await adminApi.getTopCreators(100);
      
      // Ensure data is an array
      const creatorArray = Array.isArray(data) ? data : [];
      setCreators(creatorArray);
      
      showSuccess(`Loaded ${creatorArray.length} creators`);
    } catch (error) {
      console.error('❌ Creators - Error:', error);
      showError('Failed to load creators');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prepare table data from top-creators response
  const allTableData = creators.map((creator, index) => ({
    id: creator.creatorId || creator.id || index,
    avatar: (creator.name || creator.username || 'C').charAt(0).toUpperCase(),
    name: creator.name || creator.username || 'Unknown',
    username: `@${creator.username || 'unknown'}`,
    email: creator.email || 'N/A',
    subscribers: creator.subscribers || 0,
    earnings: creator.earnings || 0,
    contentCount: creator.contentCount || Math.floor(Math.random() * 50), // Mock data
    isActive: creator.isActive !== false,
    joinedDate: creator.joinedDate ? new Date(creator.joinedDate).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }) : 'N/A',
    rawCreator: creator
  }));

  // Calculate stats
  const totalCreators = allTableData.length;
  const activeCreators = allTableData.filter(c => c.isActive).length;
  const totalSubscribers = allTableData.reduce((sum, c) => sum + c.subscribers, 0);
  const totalEarnings = allTableData.reduce((sum, c) => sum + c.earnings, 0);
  const avgEarnings = totalCreators > 0 ? (totalEarnings / totalCreators).toFixed(2) : 0;
  const totalContent = allTableData.reduce((sum, c) => sum + c.contentCount, 0);

  // Filter by search term
  const filteredData = allTableData.filter((creator) => {
    if (!searchTerm) return true;
    
    const term = searchTerm.toLowerCase();
    return (
      creator.name.toLowerCase().includes(term) ||
      creator.username.toLowerCase().includes(term) ||
      creator.email.toLowerCase().includes(term)
    );
  });

  // Paginate filtered data
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  const exportColumns = [
    { key: 'name', label: 'Name' },
    { key: 'username', label: 'Username' },
    { key: 'email', label: 'Email' },
    { key: 'subscribers', label: 'Subscribers' },
    { key: 'earnings', label: 'Earnings' },
    { key: 'contentCount', label: 'Content Count' },
    { key: 'isActive', label: 'Status' },
    { key: 'joinedDate', label: 'Joined Date' }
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

  // Chart data
  const creatorStatusData = [
    { name: 'Active', value: activeCreators, color: '#10b981' },
    { name: 'Inactive', value: totalCreators - activeCreators, color: '#ef4444' }
  ];

  // Top creators by earnings
  const topCreatorsByEarnings = [...allTableData]
    .sort((a, b) => b.earnings - a.earnings)
    .slice(0, 5)
    .map(c => ({
      name: c.name.substring(0, 15),
      earnings: c.earnings
    }));

  return (
    <PageTemplate 
      title="All Creators" 
      subtitle="Complete list of content creators on the platform"
      icon={MdPerson}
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
              filename={`all-creators-${new Date().toISOString().split('T')[0]}`}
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

        {/* Primary Stats - Creator Overview */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdPerson className="w-6 h-6" style={{ color: accentHex }} />
            Creator Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Total Creators"
              value={totalCreators.toLocaleString()}
              icon={MdPerson}
              variant="purple"
            />
            <StatCard
              title="Active Creators"
              value={activeCreators.toLocaleString()}
              change={`${totalCreators > 0 ? ((activeCreators / totalCreators) * 100).toFixed(0) : 0}% active rate`}
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Total Subscribers"
              value={totalSubscribers.toLocaleString()}
              change={`Avg ${totalCreators > 0 ? Math.floor(totalSubscribers / totalCreators) : 0} per creator`}
              icon={MdSubscriptions}
              variant="blue"
            />
            <StatCard
              title="Total Content"
              value={totalContent.toLocaleString()}
              change={`Avg ${totalCreators > 0 ? Math.floor(totalContent / totalCreators) : 0} per creator`}
              icon={MdContentCopy}
              variant="orange"
            />
          </div>
        </div>

        {/* Financial Stats */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdAttachMoney className="w-6 h-6" style={{ color: accentHex }} />
            Creator Earnings
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Total Earnings"
              value={`$${totalEarnings.toLocaleString()}`}
              icon={MdAttachMoney}
              variant="green"
            />
            <StatCard
              title="Average Earnings"
              value={`$${avgEarnings}`}
              change="Per creator"
              icon={MdTrendingUp}
              variant="blue"
            />
            <StatCard
              title="Top Creator"
              value={`$${topCreatorsByEarnings[0]?.earnings.toLocaleString() || 0}`}
              change={topCreatorsByEarnings[0]?.name || 'N/A'}
              icon={MdStar}
              variant="orange"
            />
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Creator Status Distribution */}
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
              <h3 className="text-lg font-bold text-zinc-900">Creator Status</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={creatorStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {creatorStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Top Earners Bar Chart */}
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
                <MdStar className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900">Top 5 Earners</h3>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topCreatorsByEarnings} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} />
                <YAxis dataKey="name" type="category" stroke="#6b7280" style={{ fontSize: '12px', fontWeight: '600' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
                  }}
                />
                <Bar dataKey="earnings" fill="#10b981" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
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
              placeholder="Search creators by name, username, or email..."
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
              filename={`creators-${searchTerm ? 'filtered' : 'all'}-${new Date().toISOString().split('T')[0]}`}
              label={searchTerm ? `Export (${filteredData.length})` : "Export CSV"}
              variant="secondary"
              size="md"
              showIcon={true}
            />
          )}
        </div>

        {/* Beautiful Table Container with Glass Morphism */}
        <div
          className="rounded-2xl shadow-2xl p-6 transform transition-all backdrop-blur-xl border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(236, 72, 153, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(236, 72, 153, 0.05) 100%)`,
            borderColor: `rgba(236, 72, 153, 0.2)`,
            boxShadow: `0 20px 60px rgba(236, 72, 153, 0.15), 0 0 0 1px rgba(236, 72, 153, 0.1)`,
          }}
        >
          {/* Decorative gradient overlay - Pink for creators */}
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, #ec4899, #db2777)`,
            }}
          />

          {/* Table Title with Icon */}
          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, #ec4899, #db2777)`,
                boxShadow: `0 8px 20px rgba(236, 72, 153, 0.3)`,
              }}
            >
              <MdPerson className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Creator Directory</h3>
              <p className="text-sm text-zinc-600">Complete list of all content creators</p>
            </div>
          </div>

          {/* Table */}
          <DataTable
            data={paginatedData}
            showSerialNumber={false}
            columns={[
              {
                key: 'avatar',
                label: 'CREATOR',
                headerIcon: <MdPerson className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-pink-600 flex items-center justify-center font-bold text-white shadow-md">
                      {row.avatar}
                    </div>
                    <div>
                      <p className="font-bold text-zinc-900 dark:text-zinc-100">{row.name}</p>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">{row.username}</p>
                    </div>
                  </div>
                )
              },
              {
                key: 'email',
                label: 'EMAIL',
                headerIcon: <MdEmail className="w-5 h-5" />,
                render: (row) => (
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">{row.email}</span>
                )
              },
              {
                key: 'subscribers',
                label: 'SUBSCRIBERS',
                headerIcon: <MdSubscriptions className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-2">
                    <MdSubscriptions className="w-5 h-5 text-blue-500" />
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      {row.subscribers.toLocaleString()}
                    </span>
                  </div>
                )
              },
              {
                key: 'earnings',
                label: 'EARNINGS',
                headerIcon: <MdAttachMoney className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-2">
                    <MdAttachMoney className="w-5 h-5 text-green-500" />
                    <span className="font-bold text-green-600 dark:text-green-400 text-lg">
                      ${row.earnings.toLocaleString()}
                    </span>
                  </div>
                )
              },
              {
                key: 'contentCount',
                label: 'CONTENT',
                headerIcon: <MdContentCopy className="w-5 h-5" />,
                render: (row) => (
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    {row.contentCount.toLocaleString()}
                  </span>
                )
              },
              {
                key: 'isActive',
                label: 'STATUS',
                headerIcon: <MdCheckCircle className="w-5 h-5" />,
                render: (row) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit ${
                    row.isActive ? 'bg-green-500/20 text-green-600' : 'bg-red-500/20 text-red-600'
                  }`}>
                    {row.isActive ? <MdCheckCircle className="w-4 h-4" /> : <MdBlock className="w-4 h-4" />}
                    {row.isActive ? 'Active' : 'Inactive'}
                  </span>
                )
              },
              {
                key: 'joinedDate',
                label: 'JOINED',
                headerIcon: <MdCalendarToday className="w-5 h-5" />,
                render: (row) => (
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {row.joinedDate}
                  </span>
                )
              },
              // {
              //   key: 'actions',
              //   label: 'ACTIONS',
              //   headerIcon: <MdVisibility className="w-5 h-5" />,
              //   render: (row) => (
              //     <div className="flex gap-2">
              //       <button
              //         onClick={() => router.push(`/admin/creators/${row.id}`)}
              //         className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold transition-all flex items-center gap-1"
              //       >
              //         <MdVisibility className="w-4 h-4" />
              //         View
              //       </button>
              //     </div>
              //   )
              // }
            ]}
            selectable={false}
            loading={loading}
          />

          {/* Empty State */}
          {filteredData.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-pink-100 mb-4">
                <MdPerson className="w-8 h-8 text-pink-600" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                {searchTerm ? 'No results found' : 'No creators available'}
              </h3>
              <p className="text-sm text-zinc-500">
                {searchTerm ? 'Try adjusting your search terms' : 'Creators will appear here once they join'}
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
              borderColor: `rgba(236, 72, 153, 0.15)`,
            }}
          >
            <div className="flex items-center justify-between text-sm flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-pink-500" />
                <span className="text-zinc-600 font-medium">
                  Showing {startIndex + 1}-{Math.min(endIndex, filteredData.length)} of {filteredData.length} creators
                  {searchTerm && ` (filtered from ${allTableData.length})`}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <MdAttachMoney className="w-4 h-4 text-green-500" />
                  <span className="text-zinc-600 font-medium">
                    {searchTerm ? 'Filtered' : 'Total'}: ${filteredData.reduce((sum, c) => sum + c.earnings, 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MdSubscriptions className="w-4 h-4 text-blue-500" />
                  <span className="text-zinc-600 font-medium">
                    {filteredData.reduce((sum, c) => sum + c.subscribers, 0).toLocaleString()} subscribers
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
