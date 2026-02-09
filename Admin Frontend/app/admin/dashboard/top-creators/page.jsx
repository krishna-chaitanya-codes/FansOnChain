'use client';

import { useState, useEffect } from 'react';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  DataTable
} from '@/app/components/ui';
import ExportCSVButton from '@/app/components/ExportCSV/ExportCSVButton';
import Pagination from '@/app/components/Pagination/Pagination';

const adminApi = api.admin;
import {
  MdPerson,
  MdAttachMoney,
  MdSubscriptions,
  MdTrendingUp,
  MdEmojiEvents
} from 'react-icons/md';

export default function TopCreatorsPage() {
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
      // apiData returns response.data directly - fetch top 100 for pagination
      const data = await adminApi.getTopCreators(100);
     
      
      // Ensure data is an array
      const creatorsArray = Array.isArray(data) ? data : [];
      setCreators(creatorsArray);
      showSuccess(`Loaded ${creatorsArray.length} top creators`);
    } catch (error) {
      console.error('❌ Top Creators - Error:', error);
      showError('Failed to load creators');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prepare table data with rankings
  const allTableData = creators.map((creator, index) => ({
    id: creator.creatorId || index,
    rank: index + 1,
    avatar: (creator.name || creator.username || 'C').charAt(0).toUpperCase(),
    name: creator.name || 'Unknown',
    username: `@${creator.username || 'unknown'}`,
    earnings: creator.earnings || 0,
    subscribers: creator.subscribers || 0,
    avgPerSubscriber: creator.subscribers > 0 ? (creator.earnings / creator.subscribers).toFixed(2) : '0.00'
  }));

  // Filter by search term
  const filteredData = allTableData.filter((creator) => {
    if (!searchTerm) return true;
    
    const term = searchTerm.toLowerCase();
    const name = creator.name.toLowerCase();
    const username = creator.username.toLowerCase();
    
    return name.includes(term) || username.includes(term);
  });

  // Paginate filtered data
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  // Update rankings for paginated view
  const tableData = paginatedData.map((item, index) => ({
    ...item,
    displayRank: startIndex + index + 1  // For display purposes
  }));

  const exportColumns = [
    { key: 'rank', label: 'Rank' },
    { key: 'name', label: 'Creator Name' },
    { key: 'username', label: 'Username' },
    { key: 'earnings', label: 'Total Earnings' },
    { key: 'subscribers', label: 'Subscribers' },
    { key: 'avgPerSubscriber', label: 'Avg Per Subscriber' }
  ];

  // Handle pagination changes
  const handlePageChange = (page) => {
    setCurrentPage(page);
    // Scroll to top of table
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page
  };

  // Handle search change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  };

  const clearSearch = () => {
    setSearchTerm('');
    setCurrentPage(1);
  };

  return (
    <PageTemplate 
      title="Top Creators" 
      subtitle="Highest earning creators on the platform"
      icon={MdPerson}
      actions={
        <div className="flex gap-3 items-center">
          {allTableData.length > 0 && (
            <>
              <div className="text-sm text-zinc-600 font-medium">
                {allTableData.length} creators
              </div>
              <ExportCSVButton
                data={allTableData}
                columns={exportColumns}
                filename={`top-creators-all-${new Date().toISOString().split('T')[0]}`}
                label="Export All (100)"
                variant="primary"
                size="md"
                showIcon={true}
              />
            </>
          )}
        </div>
      }
    >
      <div className="space-y-6">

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
              placeholder="Search creators by name or username..."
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
              filename={`top-creators-${searchTerm ? 'filtered' : 'all'}-${new Date().toISOString().split('T')[0]}`}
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
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
            boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15), 0 0 0 1px rgba(${accentRgb}, 0.1)`,
          }}
        >
          {/* Decorative gradient overlay */}
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
            }}
          />

          {/* Table Title with Icon */}
          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                boxShadow: `0 8px 20px rgba(${accentRgb}, 0.3)`,
              }}
            >
              <MdEmojiEvents className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Creator Leaderboard</h3>
              <p className="text-sm text-zinc-600">Top performing creators ranked by earnings</p>
            </div>
          </div>

          {/* Table using existing DataTable component */}
          <DataTable
            data={tableData}
            showSerialNumber={false}
            columns={[
            {
              key: 'rank',
              label: 'RANK',
              headerIcon: <MdEmojiEvents className="w-5 h-5" />,
              width: 'w-20',
              render: (row) => (
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-lg"
                  style={{
                    background:
                      row.rank === 1
                        ? 'linear-gradient(135deg, #fbbf24, #f59e0b)'
                        : row.rank === 2
                        ? 'linear-gradient(135deg, #94a3b8, #64748b)'
                        : row.rank === 3
                        ? 'linear-gradient(135deg, #cd7f32, #b45309)'
                        : 'linear-gradient(135deg, #d1d5db, #9ca3af)'
                  }}
                >
                  {row.rank}
                </div>
              )
            },
            {
              key: 'name',
              label: 'CREATOR',
              headerIcon: <MdPerson className="w-5 h-5" />,
              render: (row) => (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center font-bold text-white shadow-md">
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
              key: 'earnings',
              label: 'TOTAL EARNINGS',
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
              key: 'avgPerSubscriber',
              label: 'AVG PER SUBSCRIBER',
              headerIcon: <MdTrendingUp className="w-5 h-5" />,
              render: (row) => (
                <div className="flex items-center gap-2">
                  <MdTrendingUp className="w-5 h-5 text-purple-500" />
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">${row.avgPerSubscriber}</span>
                </div>
              )
            }
          ]}
          selectable={false}
          loading={loading}
        />

        {/* Empty State */}
        {filteredData.length === 0 && !loading && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mb-4">
              <MdPerson className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-xl font-semibold text-zinc-900 mb-2">
              {searchTerm ? 'No results found' : 'No creators available'}
            </h3>
            <p className="text-sm text-zinc-500">
              {searchTerm ? 'Try adjusting your search terms' : 'Creators will appear here once data is available'}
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
              className="pagination-custom"
            />
          </div>
        )}

        {/* Stats Footer */}
        <div
          className="mt-6 p-4 rounded-xl border"
          style={{
            background: 'rgba(255, 255, 255, 0.6)',
            borderColor: `rgba(${accentRgb}, 0.15)`,
          }}
        >
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: accentHex }}
              />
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
