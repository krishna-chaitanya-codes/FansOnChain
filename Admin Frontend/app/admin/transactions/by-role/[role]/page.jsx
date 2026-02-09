'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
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
  MdReceipt,
  MdAttachMoney,
  MdPerson,
  MdCalendarToday,
  MdCategory,
  MdCheckCircle,
  MdError,
  MdPending,
  MdArrowBack,
  MdVisibility,
  MdRefresh,
  MdGroups,
  MdSupervisorAccount
} from 'react-icons/md';

function TransactionsByRoleContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const role = params?.role || 'fan'; // fan, creator, or agent
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [transactionType, setTransactionType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  // Get theme colors
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  // Role configuration
  const roleConfig = {
    fan: {
      title: 'Fan Transactions',
      subtitle: 'All transactions made by fans',
      icon: MdGroups,
      color: '#3b82f6',
      logicalRole: 'fan',
      logicalField: 'logicalFromRole'
    },
    creator: {
      title: 'Creator Transactions',
      subtitle: 'All transactions received by creators',
      icon: MdPerson,
      color: '#ec4899',
      logicalRole: 'creator',
      logicalField: 'logicalToRole'
    },
    agent: {
      title: 'Agent Transactions',
      subtitle: 'All commission transactions for agents',
      icon: MdSupervisorAccount,
      color: '#10b981',
      logicalRole: 'agent',
      logicalField: 'logicalToRole'
    }
  };

  const config = roleConfig[role] || roleConfig.fan;

  const fetchData = async () => {
    setLoading(true);
    try {
      const filters = {
        logicalToRole: role === 'fan' ? undefined : config.logicalRole,
        logicalFromRole: role === 'fan' ? config.logicalRole : undefined,
        transactionStatus: 'success',
        transactionType: transactionType || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page: currentPage,
        pageSize: pageSize
      };

      // Remove undefined values
      Object.keys(filters).forEach(key => filters[key] === undefined && delete filters[key]);

      const data = await adminApi.getLedger(filters);
      const rows = data?.rows || [];
      
      // Filter by search term if provided
      let filteredRows = rows;
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredRows = rows.filter(row => 
          row.originalTxHash?.toLowerCase().includes(term) ||
          row.logicalFromId?.toLowerCase().includes(term) ||
          row.logicalToId?.toLowerCase().includes(term) ||
          row.transactionType?.toLowerCase().includes(term)
        );
      }
      
      setTransactions(filteredRows);
      setTotal(data?.total || filteredRows.length);
      setTotalPages(data?.totalPages || Math.ceil((data?.total || filteredRows.length) / pageSize));
      
      showSuccess(`Loaded ${filteredRows.length} transactions`);
    } catch (error) {
      console.error(`❌ ${config.title} - Error:`, error);
      showError('Failed to load transactions');
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageSize, transactionType, startDate, endDate, role]);

  // Prepare table data
  const tableData = transactions.map((tx, index) => ({
    id: tx.transactionId || index,
    txHash: tx.originalTxHash || 'N/A',
    type: tx.transactionType || 'N/A',
    from: tx.logicalFromId || 'N/A',
    to: tx.logicalToId || (tx.logicalToRole === 'platform' ? 'Platform' : 'N/A'),
    fromRole: tx.logicalFromRole || 'N/A',
    toRole: tx.logicalToRole || 'N/A',
    amount: parseFloat(tx.amountUsd || tx.amountCrypto || 0) || 0,
    amountCrypto: tx.amountCrypto || '0',
    cryptoSymbol: tx.cryptoSymbol || 'N/A',
    status: tx.transactionStatus || 'pending',
    date: tx.createdAt ? new Date(tx.createdAt).toLocaleString() : 'N/A',
    rawDate: tx.createdAt,
    percentage: tx.percentage || 0,
    rawTx: tx
  }));

  const exportColumns = [
    { key: 'txHash', label: 'Transaction Hash' },
    { key: 'type', label: 'Type' },
    { key: 'from', label: 'From' },
    { key: 'to', label: 'To' },
    { key: 'amountCrypto', label: 'Amount (Crypto)' },
    { key: 'cryptoSymbol', label: 'Crypto Symbol' },
    { key: 'status', label: 'Status' },
    { key: 'date', label: 'Date' }
  ];

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setPageSize(newItemsPerPage);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setStartDate('');
    setEndDate('');
    setTransactionType('');
    setSearchTerm('');
    setCurrentPage(1);
  };

  return (
    <PageTemplate 
      title={config.title} 
      subtitle={config.subtitle}
      icon={config.icon}
      actions={
        <div className="flex gap-3 items-center">
          <button
            onClick={() => router.push('/admin/transactions/stats')}
            className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-all flex items-center gap-2"
          >
            <MdArrowBack className="w-4 h-4" />
            Back to Statistics
          </button>
          {tableData.length > 0 && (
            <ExportCSVButton
              data={tableData}
              columns={exportColumns}
              filename={`transactions-${role}-${new Date().toISOString().split('T')[0]}`}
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
        
        {/* Filters */}
        <div
          className="rounded-2xl shadow-xl p-6 backdrop-blur-xl border"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-zinc-700 mb-2">Search</label>
              <input
                type="text"
                placeholder="Search by hash, user ID, type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10 px-4 rounded-lg border-2 border-zinc-200 bg-white text-sm focus:outline-none focus:border-opacity-50"
                style={{ borderColor: searchTerm ? `rgba(${accentRgb}, 0.3)` : undefined }}
              />
            </div>

            {/* Transaction Type */}
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">Type</label>
              <select
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value)}
                className="w-full h-10 px-4 rounded-lg border-2 border-zinc-200 bg-white text-sm focus:outline-none"
              >
                <option value="">All Types</option>
                <option value="subscription">Subscription</option>
                <option value="ppv">PPV</option>
                <option value="tip">Tip</option>
                <option value="refund">Refund</option>
              </select>
            </div>

            {/* Date Range */}
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-10 px-4 rounded-lg border-2 border-zinc-200 bg-white text-sm focus:outline-none"
              />
            </div>

            {/* End Date */}
            <div>
              <label className="block text-sm font-semibold text-zinc-700 mb-2">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-10 px-4 rounded-lg border-2 border-zinc-200 bg-white text-sm focus:outline-none"
              />
            </div>
          </div>

          {/* Filter Actions */}
          <div className="flex items-center gap-3 mt-4">
            <button
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-white border-2 border-zinc-200 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <MdRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Apply Filters
            </button>
            <button
              onClick={clearFilters}
              className="px-4 py-2 rounded-lg bg-white border-2 border-zinc-200 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-all"
            >
              Clear
            </button>
            <div className="ml-auto text-sm text-zinc-600">
              Showing {tableData.length} of {total} transactions
            </div>
          </div>
        </div>

        {/* Table */}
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
              background: `linear-gradient(90deg, ${config.color}, ${config.color})`,
            }}
          />

          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${config.color}, ${config.color})`,
              }}
            >
              <config.icon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">{config.title}</h3>
              <p className="text-sm text-zinc-600">Detailed transaction breakdown</p>
            </div>
          </div>

          <div style={{ width: '100%', overflowX: 'auto' }}>
            <DataTable
              data={tableData}
              showSerialNumber={false}
              selectable={false}
              onRowSelect={undefined}
              onRowClick={undefined}
              startSerialNumber={(currentPage - 1) * pageSize + 1}
              className="w-full"
              columns={[
                {
                  key: 'txHash',
                  label: 'TRANSACTION HASH',
                  headerIcon: <MdReceipt className="w-5 h-5" />,
                  width: 'min-w-[180px]',
                  render: (row) => (
                    <code className="text-xs font-mono px-2 py-1 rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                      {row.txHash !== 'N/A' ? `${row.txHash.substring(0, 8)}...${row.txHash.substring(row.txHash.length - 6)}` : 'N/A'}
                    </code>
                  )
                },
                {
                  key: 'type',
                  label: 'TYPE',
                  headerIcon: <MdCategory className="w-5 h-5" />,
                  width: 'min-w-[140px]',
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
                  key: 'from',
                  label: 'FROM',
                  headerIcon: <MdPerson className="w-5 h-5" />,
                  width: 'min-w-[150px]',
                  render: (row) => (
                    <div className="flex flex-col">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">{row.from}</span>
                      <span className="text-xs text-zinc-500">{row.fromRole}</span>
                    </div>
                  )
                },
                {
                  key: 'to',
                  label: 'TO',
                  headerIcon: <MdPerson className="w-5 h-5" />,
                  width: 'min-w-[150px]',
                  render: (row) => (
                    <div className="flex flex-col">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">{row.to}</span>
                      <span className="text-xs text-zinc-500">{row.toRole}</span>
                    </div>
                  )
                },
                {
                  key: 'amountCrypto',
                  label: 'AMOUNT (CRYPTO)',
                  headerIcon: <MdAttachMoney className="w-5 h-5" />,
                  width: 'min-w-[180px]',
                  render: (row) => (
                    <div className="flex flex-col">
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">
                        {row.amountCrypto} {row.cryptoSymbol}
                      </span>
                      {row.percentage > 0 && (
                        <span className="text-xs text-zinc-500">
                          ({row.percentage}%)
                        </span>
                      )}
                    </div>
                  )
                },
                {
                  key: 'status',
                  label: 'STATUS',
                  headerIcon: <MdCheckCircle className="w-5 h-5" />,
                  width: 'min-w-[130px]',
                  render: (row) => {
                    const statusConfig = {
                      success: { bg: 'bg-green-500/20', text: 'text-green-600', icon: MdCheckCircle },
                      pending: { bg: 'bg-yellow-500/20', text: 'text-yellow-600', icon: MdPending },
                      failed: { bg: 'bg-red-500/20', text: 'text-red-600', icon: MdError },
                      processing: { bg: 'bg-blue-500/20', text: 'text-blue-600', icon: MdPending }
                    };
                    
                    const { bg, text, icon: StatusIcon } = statusConfig[row.status?.toLowerCase()] || statusConfig.pending;
                    
                    return (
                      <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit ${bg} ${text}`}>
                        <StatusIcon className="w-4 h-4" />
                        {row.status.toUpperCase()}
                      </span>
                    );
                  }
                },
                {
                  key: 'date',
                  label: 'DATE',
                  headerIcon: <MdCalendarToday className="w-5 h-5" />,
                  width: 'min-w-[180px]',
                  render: (row) => (
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">
                      {row.date}
                    </span>
                  )
                },
                {
                  key: 'actions',
                  label: 'ACTIONS',
                  headerIcon: <MdVisibility className="w-5 h-5" />,
                  width: 'w-[120px]',
                  render: (row) => (
                    <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => router.push(`/admin/transactions/${row.rawTx.transactionId}`)}
                        className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold transition-all flex items-center gap-1 whitespace-nowrap"
                      >
                        <MdVisibility className="w-4 h-4" />
                        View
                      </button>
                    </div>
                  )
                }
              ]}
              loading={loading}
            />
          </div>

          {/* Empty State */}
          {tableData.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mb-4">
                <config.icon className="w-8 h-8 text-zinc-400" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                No transactions found
              </h3>
              <p className="text-sm text-zinc-500">
                {searchTerm ? 'Try adjusting your search terms' : 'No transactions available for this role'}
              </p>
            </div>
          )}

          {/* Pagination */}
          {tableData.length > 0 && (
            <div className="mt-6">
              <Pagination
                totalItems={total}
                itemsPerPage={pageSize}
                currentPage={currentPage}
                onPageChange={handlePageChange}
                onItemsPerPageChange={handleItemsPerPageChange}
                itemsPerPageOptions={[10, 20, 50, 100]}
                showProgressBar={true}
                showItemRange={true}
              />
            </div>
          )}
        </div>

      </div>
    </PageTemplate>
  );
}

export default function TransactionsByRolePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <TransactionsByRoleContent />
    </Suspense>
  );
}

