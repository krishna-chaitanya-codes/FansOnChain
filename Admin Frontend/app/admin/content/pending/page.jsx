'use client';

import { useState, useEffect } from 'react';
import { api, getUserRole } from '@/app/api';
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
  MdPending,
  MdCheckCircle,
  MdCancel,
  MdImage,
  MdVideoLibrary,
  MdArticle,
  MdRefresh,
  MdPerson,
  MdCalendarToday,
  MdCategory,
  MdWarning
} from 'react-icons/md';

export default function PendingContentPage() {
  const { theme } = useTheme();
  const { showSuccess, showError, showWarning } = useAlert();
  
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const userRole = getUserRole();
  const isAdmin = userRole?.toLowerCase() === 'admin';

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    setLoading(true);
    try {
      // Get content stats
      const data = await adminApi.getContent();

      const pendingCount = data?.pendingContent || 0;
      
      // Clear content - only show real data from API
      // Backend doesn't have pending content list endpoint yet
      setContent([]);
      
      if (pendingCount > 50) {
        showWarning(`${pendingCount} items pending - high volume!`);
      } else if (pendingCount > 0) {
        showSuccess(`${pendingCount} items in queue - backend endpoint needed`);
      } else {
        showSuccess('No pending content - all clear!');
      }
    } catch (error) {
      console.error('❌ Pending Content - Error:', error);
      showError('Failed to load pending content');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApprove = async (contentId) => {
    if (!isAdmin) {
      showError('Only admins can approve content');
      return;
    }
    
    setActionLoading(contentId);
    try {
      await adminApi.approveContent(contentId);
      showSuccess('Content approved successfully!');
      fetchData();
    } catch (err) {
      console.error('Approve error:', err);
      showError('Failed to approve content');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (contentId) => {
    if (!isAdmin) {
      showError('Only admins can reject content');
      return;
    }
    
    const reason = prompt('Enter reason for rejection:');
    if (!reason) return;
    
    setActionLoading(contentId);
    try {
      await adminApi.rejectContent(contentId, reason);
      showSuccess('Content rejected');
      fetchData();
    } catch (err) {
      console.error('Reject error:', err);
      showError('Failed to reject content');
    } finally {
      setActionLoading(null);
    }
  };

  // Prepare table data
  const allTableData = content.map((item, index) => ({
    id: item.id || index,
    type: item.type || item.contentType || 'image',
    title: item.title || 'Untitled',
    description: item.description || 'No description',
    creator: item.creatorName || item.creator?.username || 'Unknown',
    creatorId: item.creatorId || item.creator?.id,
    uploadDate: item.createdAt ? new Date(item.createdAt).toLocaleString() : 'N/A',
    rawContent: item
  }));

  // Calculate stats
  const totalPending = allTableData.length;
  const imageCount = allTableData.filter(c => c.type === 'image' || c.type === 'photo').length;
  const videoCount = allTableData.filter(c => c.type === 'video').length;
  const otherCount = totalPending - imageCount - videoCount;

  // Filter by search term
  const filteredData = allTableData.filter((item) => {
    if (!searchTerm) return true;
    
    const term = searchTerm.toLowerCase();
    return (
      item.title.toLowerCase().includes(term) ||
      item.description.toLowerCase().includes(term) ||
      item.creator.toLowerCase().includes(term) ||
      item.type.toLowerCase().includes(term)
    );
  });

  // Paginate filtered data
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  const exportColumns = [
    { key: 'title', label: 'Title' },
    { key: 'description', label: 'Description' },
    { key: 'type', label: 'Type' },
    { key: 'creator', label: 'Creator' },
    { key: 'uploadDate', label: 'Upload Date' }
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

  return (
    <PageTemplate 
      title="Pending Content" 
      subtitle="Content awaiting moderation approval"
      icon={MdPending}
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
              filename={`pending-content-${new Date().toISOString().split('T')[0]}`}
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

        {/* Alert Banner for High Pending Count */}
        {totalPending > 50 && (
          <div
            className="p-6 rounded-xl border-l-4 shadow-md"
            style={{
              background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.08), rgba(255, 255, 255, 0.95))',
              borderColor: '#f59e0b'
            }}
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-orange-500 flex items-center justify-center">
                <MdWarning className="w-9 h-9 text-white animate-pulse" />
              </div>
              <div className="flex-1">
                <h4 className="font-extrabold text-2xl text-orange-900 mb-1">
                  High Volume Alert
                </h4>
                <p className="text-sm font-semibold text-orange-700">
                  {totalPending} items pending moderation - prioritize review
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Primary Stats */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdPending className="w-6 h-6" style={{ color: accentHex }} />
            Moderation Queue
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Total Pending"
              value={totalPending.toLocaleString()}
              change="Awaiting review"
              icon={MdPending}
              variant="orange"
            />
            <StatCard
              title="Images"
              value={imageCount.toLocaleString()}
              change={`${totalPending > 0 ? ((imageCount / totalPending) * 100).toFixed(0) : 0}% of queue`}
              icon={MdImage}
              variant="blue"
            />
            <StatCard
              title="Videos"
              value={videoCount.toLocaleString()}
              change={`${totalPending > 0 ? ((videoCount / totalPending) * 100).toFixed(0) : 0}% of queue`}
              icon={MdVideoLibrary}
              variant="purple"
            />
            <StatCard
              title="Other Content"
              value={otherCount.toLocaleString()}
              icon={MdArticle}
              variant="green"
            />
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
              placeholder="Search by title, creator, or type..."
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
              filename={`pending-content-${searchTerm ? 'filtered' : 'all'}-${new Date().toISOString().split('T')[0]}`}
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
              <MdPending className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Moderation Queue</h3>
              <p className="text-sm text-zinc-600">Review and approve/reject content</p>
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
                headerIcon: <MdCategory className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-2">
                    {row.type === 'video' || row.type === 'VIDEO' ? (
                      <MdVideoLibrary className="w-6 h-6 text-purple-500" />
                    ) : (
                      <MdImage className="w-6 h-6 text-blue-500" />
                    )}
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      row.type === 'video' || row.type === 'VIDEO' ? 'bg-purple-500/20 text-purple-600' : 'bg-blue-500/20 text-blue-600'
                    }`}>
                      {row.type.toUpperCase()}
                    </span>
                  </div>
                )
              },
              {
                key: 'title',
                label: 'TITLE',
                headerIcon: <MdArticle className="w-5 h-5" />,
                render: (row) => (
                  <div>
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">{row.title}</p>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 line-clamp-1">
                      {row.description}
                    </p>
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
                key: 'uploadDate',
                label: 'UPLOADED',
                headerIcon: <MdCalendarToday className="w-5 h-5" />,
                render: (row) => (
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {row.uploadDate}
                  </span>
                )
              },
              {
                key: 'actions',
                label: 'ACTIONS',
                headerIcon: <MdCheckCircle className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex gap-2">
                    {isAdmin && (
                      <>
                        <button
                          onClick={() => handleApprove(row.id)}
                          disabled={actionLoading === row.id}
                          className="px-3 py-1.5 rounded-lg bg-green-500 hover:bg-green-600 text-white text-xs font-semibold transition-all flex items-center gap-1 disabled:opacity-50"
                        >
                          <MdCheckCircle className="w-4 h-4" />
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(row.id)}
                          disabled={actionLoading === row.id}
                          className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-semibold transition-all flex items-center gap-1 disabled:opacity-50"
                        >
                          <MdCancel className="w-4 h-4" />
                          Reject
                        </button>
                      </>
                    )}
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
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
                <MdCheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                {searchTerm ? 'No results found' : 'All clear!'}
              </h3>
              <p className="text-sm text-zinc-500">
                {searchTerm ? 'Try adjusting your search terms' : 'No content pending moderation'}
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
                  Showing {startIndex + 1}-{Math.min(endIndex, filteredData.length)} of {filteredData.length} items
                  {searchTerm && ` (filtered from ${allTableData.length})`}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <MdImage className="w-4 h-4 text-blue-500" />
                  <span className="text-zinc-600 font-medium">
                    {imageCount} images
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MdVideoLibrary className="w-4 h-4 text-purple-500" />
                  <span className="text-zinc-600 font-medium">
                    {videoCount} videos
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
