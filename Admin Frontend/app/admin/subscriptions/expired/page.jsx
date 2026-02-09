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
  MdCancel,
  MdSubscriptions,
  MdAttachMoney,
  MdPerson,
  MdCalendarToday,
  MdRefresh,
  MdBlock,
  MdTrendingDown
} from 'react-icons/md';

export default function ExpiredSubscriptionsPage() {
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [subscriptions, setSubscriptions] = useState([]);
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
      // Backend only has subscription stats, not individual subscription list
      const subscriptionStats = await adminApi.getSubscriptions();
      setStats(subscriptionStats || {});
      
      // Clear subscriptions - backend doesn't provide expired subscription list yet
      setSubscriptions([]);
      
      const expiredCount = subscriptionStats?.expiredSubscriptions || 0;
      if (expiredCount > 0) {
        showSuccess(`${expiredCount} expired subscriptions (list endpoint needed)`);
      } else {
        showSuccess('No expired subscriptions');
      }
    } catch (error) {
      console.error('❌ Expired Subscriptions - Error:', error);
      showError('Failed to load subscription data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prepare table data - ONLY real API data (currently empty)
  const allTableData = subscriptions.map((sub, index) => ({
    id: sub.id || index,
    fanName: sub.fanName || sub.subscriberName || sub.fan?.username || 'Unknown',
    fanAvatar: (sub.fanName || sub.fan?.username || 'F').charAt(0).toUpperCase(),
    creatorName: sub.creatorName || sub.creator?.username || 'Unknown',
    creatorAvatar: (sub.creatorName || sub.creator?.username || 'C').charAt(0).toUpperCase(),
    amount: sub.amount || sub.price || 0,
    startDate: sub.startDate || sub.createdAt ? new Date(sub.startDate || sub.createdAt).toLocaleDateString() : 'N/A',
    expiredAt: sub.expiredAt || sub.endDate ? new Date(sub.expiredAt || sub.endDate).toLocaleDateString() : 'N/A',
    rawSub: sub
  }));

  // Filter by search term
  const filteredData = allTableData.filter((sub) => {
    if (!searchTerm) return true;
    
    const term = searchTerm.toLowerCase();
    return (
      sub.fanName.toLowerCase().includes(term) ||
      sub.creatorName.toLowerCase().includes(term)
    );
  });

  // Paginate filtered data
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);

  const exportColumns = [
    { key: 'fanName', label: 'Subscriber' },
    { key: 'creatorName', label: 'Creator' },
    { key: 'amount', label: 'Amount' },
    { key: 'startDate', label: 'Start Date' },
    { key: 'expiredAt', label: 'Expired Date' }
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
      title="Expired Subscriptions" 
      subtitle="Subscription history and expired memberships"
      icon={MdCancel}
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
          {stats && (
            <ExportCSVButton
              data={[
                { metric: 'Total Expired', value: stats.expiredSubscriptions || 0 },
                { metric: 'Total Cancelled', value: stats.cancelledSubscriptions || 0 },
                { metric: 'Total Subscriptions', value: stats.totalSubscriptions || 0 }
              ]}
              columns={[{ key: 'metric', label: 'Metric' }, { key: 'value', label: 'Value' }]}
              filename={`expired-subscriptions-stats-${new Date().toISOString().split('T')[0]}`}
              label="Export Stats"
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
        {stats && (
          <div>
            <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
              <MdCancel className="w-6 h-6" style={{ color: accentHex }} />
              Expired Subscription Metrics
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard
                title="Expired Subscriptions"
                value={(stats.expiredSubscriptions || 0).toLocaleString()}
                change={`${stats.totalSubscriptions > 0 ? ((stats.expiredSubscriptions / stats.totalSubscriptions) * 100).toFixed(0) : 0}% of total`}
                icon={MdCancel}
                variant="orange"
              />
              <StatCard
                title="Cancelled"
                value={(stats.cancelledSubscriptions || 0).toLocaleString()}
                change="User cancellations"
                icon={MdBlock}
                variant="rose"
              />
              <StatCard
                title="Churn Rate"
                value={`${stats.totalSubscriptions > 0 ? (((stats.expiredSubscriptions + stats.cancelledSubscriptions) / stats.totalSubscriptions) * 100).toFixed(1) : 0}%`}
                change="Expired + Cancelled"
                icon={MdTrendingDown}
                variant="rose"
              />
            </div>
          </div>
        )}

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
              placeholder="Search by subscriber or creator..."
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
              filename={`expired-subscriptions-${searchTerm ? 'filtered' : 'all'}-${new Date().toISOString().split('T')[0]}`}
              label={searchTerm ? `Export (${filteredData.length})` : "Export CSV"}
              variant="secondary"
              size="md"
              showIcon={true}
            />
          )}
        </div>

        {/* Beautiful Table Container - Orange/Red for Expired */}
        <div
          className="rounded-2xl shadow-2xl p-6 transform transition-all backdrop-blur-xl border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(239, 68, 68, 0.05) 100%)`,
            borderColor: `rgba(239, 68, 68, 0.2)`,
            boxShadow: `0 20px 60px rgba(239, 68, 68, 0.15), 0 0 0 1px rgba(239, 68, 68, 0.1)`,
          }}
        >
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, #ef4444, #dc2626)`,
            }}
          />

          {/* Table Title */}
          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, #ef4444, #dc2626)`,
                boxShadow: `0 8px 20px rgba(239, 68, 68, 0.3)`,
              }}
            >
              <MdCancel className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Expired Subscriptions List</h3>
              <p className="text-sm text-zinc-600">Subscription history and expired memberships</p>
            </div>
          </div>

          {/* Table */}
          <DataTable
            data={paginatedData}
            showSerialNumber={false}
            columns={[
              {
                key: 'fan',
                label: 'SUBSCRIBER',
                headerIcon: <MdPerson className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center font-bold text-white shadow-md">
                      {row.fanAvatar}
                    </div>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {row.fanName}
                    </span>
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
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {row.creatorName}
                    </span>
                  </div>
                )
              },
              {
                key: 'amount',
                label: 'AMOUNT',
                headerIcon: <MdAttachMoney className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-2">
                    <MdAttachMoney className="w-5 h-5 text-red-500" />
                    <span className="font-bold text-red-600 dark:text-red-400 text-lg">
                      ${row.amount.toFixed(2)}
                    </span>
                  </div>
                )
              },
              {
                key: 'startDate',
                label: 'STARTED',
                headerIcon: <MdCalendarToday className="w-5 h-5" />,
                render: (row) => (
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {row.startDate}
                  </span>
                )
              },
              {
                key: 'expiredAt',
                label: 'EXPIRED',
                headerIcon: <MdCancel className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-2">
                    <MdCancel className="w-4 h-4 text-red-500" />
                    <span className="text-sm font-bold text-red-600 dark:text-red-400">
                      {row.expiredAt}
                    </span>
                  </div>
                )
              }
            ]}
            selectable={false}
            loading={loading}
          />

          {/* Empty State - Show when no real data */}
          {filteredData.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-orange-100 mb-4">
                <MdCancel className="w-8 h-8 text-orange-600" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                {searchTerm ? 'No results found' : 'No expired subscriptions data'}
              </h3>
              <p className="text-sm text-zinc-500 mb-4">
                {searchTerm ? 'Try adjusting your search terms' : 'Backend endpoint needed to display list'}
              </p>
              {stats && (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-100 rounded-lg">
                  <MdCancel className="w-5 h-5 text-orange-600" />
                  <span className="text-sm font-semibold text-orange-900">
                    {stats.expiredSubscriptions || 0} expired subscriptions in database
                  </span>
                </div>
              )}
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
          {filteredData.length > 0 && (
            <div
              className="mt-6 p-4 rounded-xl border"
              style={{
                background: 'rgba(255, 255, 255, 0.6)',
                borderColor: `rgba(239, 68, 68, 0.15)`,
              }}
            >
              <div className="flex items-center justify-between text-sm flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-zinc-600 font-medium">
                    Showing {startIndex + 1}-{Math.min(endIndex, filteredData.length)} of {filteredData.length} expired
                    {searchTerm && ` (filtered from ${allTableData.length})`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MdAttachMoney className="w-4 h-4 text-red-500" />
                  <span className="text-zinc-600 font-medium">
                    Lost MRR: ${filteredData.reduce((sum, sub) => sum + sub.amount, 0).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </PageTemplate>
  );
}
