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
import DateRangePicker from '@/app/components/DateRangePicker/DateRangePicker';
import {
  MdReceipt,
  MdAttachMoney,
  MdPerson,
  MdCalendarToday,
  MdCategory,
  MdCheckCircle,
  MdRefresh,
  MdVisibility,
  MdFilterList,
  MdClear
} from 'react-icons/md';

const adminApi = api.admin;

export default function LedgerPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [ledgerData, setLedgerData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    transactionType: '',
    transactionStatus: '',
    creatorId: '',
    agentId: '',
    logicalToRole: '',
    page: 1,
    pageSize: 20
  });
  
  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    setLoading(true);
    try {
      // Build query params (remove empty values)
      const params = Object.fromEntries(
        Object.entries(filters).filter(([_, v]) => v !== '' && v !== null)
      );
      
      const response = await adminApi.getLedger(params);
      setLedgerData(response);
      showSuccess(`Loaded ${response?.rows?.length || 0} ledger rows`);
    } catch (error) {
      console.error('❌ Ledger - Error:', error);
      showError('Failed to load ledger data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.page, filters.pageSize]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1 // Reset to first page on filter change
    }));
  };

  const handleDateRangeChange = (startDate, endDate) => {
    setFilters(prev => ({
      ...prev,
      startDate: startDate || '',
      endDate: endDate || '',
      page: 1
    }));
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      transactionType: '',
      transactionStatus: '',
      creatorId: '',
      agentId: '',
      logicalToRole: '',
      page: 1,
      pageSize: 20
    });
  };

  const applyFilters = () => {
    fetchData();
  };

  // Prepare table data
  const tableData = (ledgerData?.rows || []).map((row, index) => ({
    id: `${row.transactionId}-${index}`,
    date: new Date(row.createdAt).toLocaleString(),
    fromRole: row.logicalFromRole || 'N/A',
    fromId: row.logicalFromId || 'N/A',
    toRole: row.logicalToRole,
    toId: row.logicalToId || 'Platform',
    amountCrypto: `${row.amountCrypto} ${row.cryptoSymbol}`,
    amountUsd: parseFloat(row.amountUsd || '0'),
    type: row.transactionType,
    status: row.transactionStatus,
    percentage: row.percentage,
    txHash: row.originalTxHash,
    rawRow: row
  }));

  const exportColumns = [
    { key: 'date', label: 'Date' },
    { key: 'fromRole', label: 'From Role' },
    { key: 'toRole', label: 'To Role' },
    { key: 'amountCrypto', label: 'Amount (Crypto)' },
    { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status' },
    { key: 'percentage', label: 'Percentage' }
  ];

  const handlePageChange = (page) => {
    setFilters(prev => ({ ...prev, page }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setFilters(prev => ({ ...prev, pageSize: newItemsPerPage, page: 1 }));
  };

  return (
    <PageTemplate 
      title="Transaction Ledger" 
      subtitle="Complete normalized view of all transaction flows"
      icon={MdReceipt}
      actions={
        <div className="flex gap-3 items-center">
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
          {tableData.length > 0 && (
            <ExportCSVButton
              data={tableData}
              columns={exportColumns}
              filename={`transaction-ledger-${new Date().toISOString().split('T')[0]}`}
              label="Export CSV"
              variant="primary"
              size="md"
              showIcon={true}
            />
          )}
        </div>
      }
    >
      <div className="space-y-6">
        
        {/* Summary Cards */}
        {ledgerData?.summary && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StatCard
              title="Total Amount (Crypto)"
              value={ledgerData.summary.totalAmountCrypto || '0'}
              icon={MdAttachMoney}
              variant="blue"
            />
            <StatCard
              title="Total Rows"
              value={(ledgerData.summary.totalRows || 0).toLocaleString()}
              icon={MdReceipt}
              variant="purple"
            />
          </div>
        )}

        {/* Filters */}
        <div
          className="rounded-2xl shadow-xl p-6 border"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
          }}
        >
          <div className="flex items-center gap-3 mb-4">
            <MdFilterList className="w-5 h-5" style={{ color: accentHex }} />
            <h3 className="text-lg font-bold text-zinc-900">Filters</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Date Range */}
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">
                Date Range
              </label>
              <DateRangePicker
                startDate={filters.startDate}
                endDate={filters.endDate}
                onDateChange={handleDateRangeChange}
              />
            </div>
            
            {/* Transaction Type */}
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">
                Transaction Type
              </label>
              <select
                value={filters.transactionType}
                onChange={(e) => handleFilterChange('transactionType', e.target.value)}
                className="w-full h-10 px-3 rounded-lg border-2 border-zinc-200 bg-white text-sm focus:outline-none focus:border-opacity-50"
                style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
              >
                <option value="">All Types</option>
                <option value="subscription">Subscription</option>
                <option value="ppv">PPV</option>
                <option value="tip">Tip</option>
                <option value="refund">Refund</option>
              </select>
            </div>
            
            {/* Transaction Status */}
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">
                Status
              </label>
              <select
                value={filters.transactionStatus}
                onChange={(e) => handleFilterChange('transactionStatus', e.target.value)}
                className="w-full h-10 px-3 rounded-lg border-2 border-zinc-200 bg-white text-sm focus:outline-none focus:border-opacity-50"
                style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="success">Success</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            
            {/* Recipient Role */}
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">
                Recipient Role
              </label>
              <select
                value={filters.logicalToRole}
                onChange={(e) => handleFilterChange('logicalToRole', e.target.value)}
                className="w-full h-10 px-3 rounded-lg border-2 border-zinc-200 bg-white text-sm focus:outline-none focus:border-opacity-50"
                style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
              >
                <option value="">All Roles</option>
                <option value="creator">Creator</option>
                <option value="agent">Agent</option>
                <option value="platform">Platform</option>
              </select>
            </div>
          </div>
          
          {/* Creator ID and Agent ID filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">
                Creator ID
              </label>
              <input
                type="text"
                value={filters.creatorId}
                onChange={(e) => handleFilterChange('creatorId', e.target.value)}
                placeholder="Filter by creator ID"
                className="w-full h-10 px-3 rounded-lg border-2 border-zinc-200 bg-white text-sm focus:outline-none focus:border-opacity-50"
                style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">
                Agent ID
              </label>
              <input
                type="text"
                value={filters.agentId}
                onChange={(e) => handleFilterChange('agentId', e.target.value)}
                placeholder="Filter by agent ID"
                className="w-full h-10 px-3 rounded-lg border-2 border-zinc-200 bg-white text-sm focus:outline-none focus:border-opacity-50"
                style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
              />
            </div>
          </div>
          
          {/* Filter Actions */}
          <div className="flex items-center gap-3 mt-4">
            <button
              onClick={applyFilters}
              className="px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold transition-all flex items-center gap-2"
            >
              <MdFilterList className="w-4 h-4" />
              Apply Filters
            </button>
            <button
              onClick={clearFilters}
              className="px-4 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-sm font-semibold transition-all flex items-center gap-2"
            >
              <MdClear className="w-4 h-4" />
              Clear All
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div
          className="rounded-2xl shadow-2xl p-6 border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
          }}
        >
          <DataTable
            data={tableData}
            showSerialNumber={false}
            selectable={false}
            loading={loading}
            columns={[
              {
                key: 'date',
                label: 'DATE',
                headerIcon: <MdCalendarToday className="w-5 h-5" />,
                width: 'min-w-[180px]',
                render: (row) => (
                  <span className="text-sm text-zinc-600">
                    {row.date}
                  </span>
                )
              },
              {
                key: 'from',
                label: 'FROM',
                headerIcon: <MdPerson className="w-5 h-5" />,
                width: 'min-w-[150px]',
                render: (row) => (
                  <div>
                    <span className="font-semibold text-zinc-900 capitalize">
                      {row.fromRole}
                    </span>
                    <p className="text-xs text-zinc-500">{row.fromId}</p>
                  </div>
                )
              },
              {
                key: 'to',
                label: 'TO',
                headerIcon: <MdPerson className="w-5 h-5" />,
                width: 'min-w-[150px]',
                render: (row) => (
                  <div>
                    <span className="font-semibold text-zinc-900 capitalize">
                      {row.toRole}
                    </span>
                    <p className="text-xs text-zinc-500">{row.toId}</p>
                  </div>
                )
              },
              {
                key: 'amountCrypto',
                label: 'AMOUNT (CRYPTO)',
                headerIcon: <MdAttachMoney className="w-5 h-5" />,
                width: 'min-w-[150px]',
                render: (row) => (
                  <span className="font-semibold text-zinc-900">
                    {row.amountCrypto}
                  </span>
                )
              },
              {
                key: 'type',
                label: 'TYPE',
                headerIcon: <MdCategory className="w-5 h-5" />,
                width: 'min-w-[120px]',
                render: (row) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    row.type === 'subscription' ? 'bg-purple-500/20 text-purple-600' :
                    row.type === 'ppv' ? 'bg-blue-500/20 text-blue-600' :
                    row.type === 'tip' ? 'bg-green-500/20 text-green-600' :
                    'bg-gray-500/20 text-gray-600'
                  }`}>
                    {row.type.toUpperCase()}
                  </span>
                )
              },
              {
                key: 'status',
                label: 'STATUS',
                headerIcon: <MdCheckCircle className="w-5 h-5" />,
                width: 'min-w-[120px]',
                render: (row) => {
                  const config = {
                    success: { bg: 'bg-green-500/20', text: 'text-green-600' },
                    pending: { bg: 'bg-yellow-500/20', text: 'text-yellow-600' },
                    failed: { bg: 'bg-red-500/20', text: 'text-red-600' },
                    processing: { bg: 'bg-blue-500/20', text: 'text-blue-600' }
                  };
                  
                  const { bg, text } = config[row.status?.toLowerCase()] || config.pending;
                  
                  return (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${bg} ${text}`}>
                      {row.status.toUpperCase()}
                    </span>
                  );
                }
              },
              {
                key: 'percentage',
                label: '%',
                width: 'min-w-[80px]',
                render: (row) => (
                  <span className="text-sm text-zinc-600">
                    {row.percentage}%
                  </span>
                )
              },
              {
                key: 'actions',
                label: 'ACTIONS',
                headerIcon: <MdVisibility className="w-5 h-5" />,
                width: 'w-[120px]',
                render: (row) => (
                  <button
                    onClick={() => router.push(`/admin/transactions/flow/${row.txHash}`)}
                    className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold transition-all flex items-center gap-1"
                  >
                    <MdVisibility className="w-4 h-4" />
                    View Flow
                  </button>
                )
              }
            ]}
          />

          {/* Pagination */}
          {ledgerData && ledgerData.total > 0 && (
            <div className="mt-6">
              <Pagination
                totalItems={ledgerData.total}
                itemsPerPage={filters.pageSize}
                currentPage={filters.page}
                onPageChange={handlePageChange}
                onItemsPerPageChange={handleItemsPerPageChange}
                itemsPerPageOptions={[10, 20, 50, 100]}
                showProgressBar={true}
                showItemRange={true}
              />
            </div>
          )}

          {/* Empty State */}
          {!loading && tableData.length === 0 && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mb-4">
                <MdReceipt className="w-8 h-8 text-zinc-400" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                No ledger data found
              </h3>
              <p className="text-sm text-zinc-500">
                Try adjusting your filters or check back later
              </p>
            </div>
          )}
        </div>

      </div>
    </PageTemplate>
  );
}

