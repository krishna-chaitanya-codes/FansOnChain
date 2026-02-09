'use client';

import { useState, useEffect } from 'react';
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
  MdSecurity,
  MdCheckCircle,
  MdCancel,
  MdPending,
  MdFlag,
  MdRefresh,
  MdPerson,
  MdCalendarToday,
  MdArticle,
  MdImage,
  MdVideoLibrary,
  MdAdminPanelSettings
} from 'react-icons/md';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip
} from 'recharts';

export default function ContentModerationPage() {
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [moderationData, setModerationData] = useState([]);
  const [stats, setStats] = useState(null);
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
      // Get content stats
      const data = await adminApi.getContent();
     
      
      setStats(data || {});
      
      // Clear moderation data - only show real data from API
      // Backend doesn't have moderation history endpoint yet
      setModerationData([]);
      
      if ((data?.totalContent || 0) === 0) {
        showSuccess('No content moderation history yet');
      } else {
        showSuccess('Content statistics loaded');
      }
    } catch (error) {
      console.error('❌ Moderation - Error:', error);
      showError('Failed to load moderation data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prepare table data
  const allTableData = moderationData.map((item, index) => ({
    id: item.id || index,
    title: item.title || 'Untitled',
    type: item.type || 'image',
    creator: item.creatorName || 'Unknown',
    status: item.status || 'pending',
    reviewedBy: item.reviewedBy || 'N/A',
    reviewedAt: item.reviewedAt ? new Date(item.reviewedAt).toLocaleDateString() : 'N/A',
    flagReason: item.flagReason || null,
    rawItem: item
  }));

  // Calculate stats
  const totalModerated = allTableData.length;
  const approvedCount = allTableData.filter(i => i.status === 'approved').length;
  const rejectedCount = allTableData.filter(i => i.status === 'rejected').length;
  const flaggedCount = allTableData.filter(i => i.flagReason).length;

  // Filter by search term
  const filteredData = allTableData.filter((item) => {
    if (!searchTerm) return true;
    
    const term = searchTerm.toLowerCase();
    return (
      item.title.toLowerCase().includes(term) ||
      item.creator.toLowerCase().includes(term) ||
      item.status.toLowerCase().includes(term) ||
      (item.reviewedBy && item.reviewedBy.toLowerCase().includes(term))
    );
  });

  // Paginate filtered data
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  const exportColumns = [
    { key: 'title', label: 'Title' },
    { key: 'type', label: 'Type' },
    { key: 'creator', label: 'Creator' },
    { key: 'status', label: 'Status' },
    { key: 'reviewedBy', label: 'Reviewed By' },
    { key: 'reviewedAt', label: 'Review Date' },
    { key: 'flagReason', label: 'Flag Reason' }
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
  const moderationStatusData = [
    { name: 'Approved', value: approvedCount, color: '#10b981' },
    { name: 'Rejected', value: rejectedCount, color: '#ef4444' }
  ];

  return (
    <PageTemplate 
      title="Content Moderation" 
      subtitle="Moderation history and activity"
      icon={MdSecurity}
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
              filename={`moderation-history-${new Date().toISOString().split('T')[0]}`}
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

        {/* Primary Stats - Moderation Overview */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdSecurity className="w-6 h-6" style={{ color: accentHex }} />
            Moderation Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Total Reviewed"
              value={totalModerated.toLocaleString()}
              change="All time"
              icon={MdArticle}
              variant="blue"
            />
            <StatCard
              title="Approved"
              value={approvedCount.toLocaleString()}
              change={`${totalModerated > 0 ? ((approvedCount / totalModerated) * 100).toFixed(0) : 0}% approval rate`}
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Rejected"
              value={rejectedCount.toLocaleString()}
              change={`${totalModerated > 0 ? ((rejectedCount / totalModerated) * 100).toFixed(0) : 0}% rejection rate`}
              icon={MdCancel}
              variant="rose"
            />
            <StatCard
              title="Flagged Items"
              value={flaggedCount.toLocaleString()}
              change="Policy violations"
              icon={MdFlag}
              variant="orange"
            />
          </div>
        </div>

        {/* Current Status from API */}
        {stats && (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
              <MdPending className="w-6 h-6" style={{ color: accentHex }} />
              Current Queue Status
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard
                title="Pending Review"
                value={(stats.pendingContent || 0).toLocaleString()}
                change="Awaiting moderation"
                icon={MdPending}
                variant="orange"
              />
              <StatCard
                title="Approved Total"
                value={(stats.approvedContent || 0).toLocaleString()}
                change="Live on platform"
                icon={MdCheckCircle}
                variant="green"
              />
              <StatCard
                title="Rejected Total"
                value={(stats.rejectedContent || 0).toLocaleString()}
                change="Removed content"
                icon={MdCancel}
                variant="rose"
              />
            </div>
          </div>
        )}

        {/* Chart */}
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
              <MdSecurity className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-zinc-900">Moderation Decision Distribution</h3>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={moderationStatusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {moderationStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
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
              placeholder="Search by title, creator, or reviewer..."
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
              filename={`moderation-history-${searchTerm ? 'filtered' : 'all'}-${new Date().toISOString().split('T')[0]}`}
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
            background: `linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(59, 130, 246, 0.05) 100%)`,
            borderColor: `rgba(59, 130, 246, 0.2)`,
            boxShadow: `0 20px 60px rgba(59, 130, 246, 0.15), 0 0 0 1px rgba(59, 130, 246, 0.1)`,
          }}
        >
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, #3b82f6, #2563eb)`,
            }}
          />

          {/* Table Title */}
          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, #3b82f6, #2563eb)`,
                boxShadow: `0 8px 20px rgba(59, 130, 246, 0.3)`,
              }}
            >
              <MdSecurity className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Moderation History</h3>
              <p className="text-sm text-zinc-600">Recent moderation decisions and actions</p>
            </div>
          </div>

          {/* Table */}
          <DataTable
            data={paginatedData}
            showSerialNumber={false}
            columns={[
              {
                key: 'type',
                label: 'TYPE',
                headerIcon: <MdArticle className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-2">
                    {row.type === 'video' ? (
                      <MdVideoLibrary className="w-6 h-6 text-purple-500" />
                    ) : (
                      <MdImage className="w-6 h-6 text-blue-500" />
                    )}
                  </div>
                )
              },
              {
                key: 'title',
                label: 'CONTENT',
                headerIcon: <MdArticle className="w-5 h-5" />,
                render: (row) => (
                  <div>
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">{row.title}</p>
                    {row.flagReason && (
                      <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1 mt-1">
                        <MdFlag className="w-3 h-3" />
                        {row.flagReason}
                      </p>
                    )}
                  </div>
                )
              },
              {
                key: 'creator',
                label: 'CREATOR',
                headerIcon: <MdPerson className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-pink-600 flex items-center justify-center text-white text-xs font-bold">
                      {row.creator.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {row.creator}
                    </span>
                  </div>
                )
              },
              {
                key: 'status',
                label: 'DECISION',
                headerIcon: <MdCheckCircle className="w-5 h-5" />,
                render: (row) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit ${
                    row.status === 'approved' ? 'bg-green-500/20 text-green-600' : 
                    row.status === 'rejected' ? 'bg-red-500/20 text-red-600' :
                    'bg-yellow-500/20 text-yellow-600'
                  }`}>
                    {row.status === 'approved' ? <MdCheckCircle className="w-4 h-4" /> : <MdCancel className="w-4 h-4" />}
                    {row.status.toUpperCase()}
                  </span>
                )
              },
              {
                key: 'reviewedBy',
                label: 'REVIEWED BY',
                headerIcon: <MdAdminPanelSettings className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-2">
                    <MdAdminPanelSettings className="w-4 h-4 text-blue-500" />
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">
                      {row.reviewedBy}
                    </span>
                  </div>
                )
              },
              {
                key: 'reviewedAt',
                label: 'DATE',
                headerIcon: <MdCalendarToday className="w-5 h-5" />,
                render: (row) => (
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {row.reviewedAt}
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
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
                <MdSecurity className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                {searchTerm ? 'No results found' : 'No moderation history'}
              </h3>
              <p className="text-sm text-zinc-500">
                {searchTerm ? 'Try adjusting your search terms' : 'Moderation history will appear here'}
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
              borderColor: `rgba(59, 130, 246, 0.15)`,
            }}
          >
            <div className="flex items-center justify-between text-sm flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                <span className="text-zinc-600 font-medium">
                  Showing {startIndex + 1}-{Math.min(endIndex, filteredData.length)} of {filteredData.length} records
                  {searchTerm && ` (filtered from ${allTableData.length})`}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <MdCheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-zinc-600 font-medium">
                    {approvedCount} approved
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MdCancel className="w-4 h-4 text-red-500" />
                  <span className="text-zinc-600 font-medium">
                    {rejectedCount} rejected
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MdFlag className="w-4 h-4 text-orange-500" />
                  <span className="text-zinc-600 font-medium">
                    {flaggedCount} flagged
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
