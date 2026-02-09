'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
  MdSettings,
  MdPerson,
  MdEmail,
  MdCheckCircle,
  MdRefresh,
  MdCalendarToday,
  MdSupervisorAccount,
  MdBlock,
  MdDelete,
  MdEdit,
  MdInfo
} from 'react-icons/md';

export default function ManageSubAdminsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [subAdmins, setSubAdmins] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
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
      // Backend only has dashboard stats with sub-admin counts
      // GET /admin/sub-admins endpoint not fully implemented yet
      const dashStats = await adminApi.getDashboard();
      const userStats = dashStats?.userStats || dashStats || {};
      setDashboardStats(userStats);
      
      // Clear sub-admins list - backend doesn't provide full list endpoint yet
      setSubAdmins([]);
      
      const subAdminCount = userStats.totalSubAdmins || 0;
      if (subAdminCount > 0) {
        showSuccess(`${subAdminCount} sub-administrators - management requires list endpoint`);
      } else {
        showSuccess('No sub-administrators to manage');
      }
    } catch (error) {
      console.error('❌ Manage Sub-Admins - Error:', error);
      showError('Failed to load sub-administrator data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) {
      showError('Only super admins can manage sub-admins');
      router.push('/dashboard');
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, router]);

  const handleStatusChange = async (adminId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    
    setActionLoading(adminId);
    try {
      await adminApi.updateSubAdminStatus(adminId, newStatus);
      showSuccess(`Sub-admin ${newStatus} successfully`);
      fetchData();
    } catch (err) {
      console.error('Update status error:', err);
      showError('Failed to update status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (admin) => {
    if (!confirm(`Delete sub-admin ${admin.name}? This action cannot be undone.`)) return;
    
    setActionLoading(admin.id);
    try {
      await adminApi.deleteSubAdmin(admin.id);
      showSuccess('Sub-admin deleted successfully');
      fetchData();
    } catch (err) {
      console.error('Delete sub-admin error:', err);
      showError('Failed to delete sub-admin');
    } finally {
      setActionLoading(null);
    }
  };

  // Prepare table data - ONLY real API data
  const allTableData = subAdmins.map((admin, index) => ({
    id: admin.id || index,
    avatar: (admin.firstName || admin.username || 'S').charAt(0).toUpperCase(),
    name: admin.firstName && admin.lastName ? `${admin.firstName} ${admin.lastName}` : 'Unknown',
    username: `@${admin.username || 'unknown'}`,
    email: admin.email || 'N/A',
    lastLogin: admin.lastLogin ? new Date(admin.lastLogin).toLocaleString() : 'Never',
    status: admin.status || 'active',
    createdAt: admin.createdAt ? new Date(admin.createdAt).toLocaleDateString() : 'N/A',
    rawAdmin: admin
  }));

  // Calculate stats from dashboard data
  const totalSubAdmins = dashboardStats?.totalSubAdmins || 0;
  const activeSubAdmins = allTableData.filter(a => a.status === 'active').length;
  const suspendedSubAdmins = allTableData.filter(a => a.status === 'suspended').length;

  // Filter by search term
  const filteredData = allTableData.filter((admin) => {
    if (!searchTerm) return true;
    
    const term = searchTerm.toLowerCase();
    return (
      admin.name.toLowerCase().includes(term) ||
      admin.username.toLowerCase().includes(term) ||
      admin.email.toLowerCase().includes(term)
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
    { key: 'status', label: 'Status' },
    { key: 'lastLogin', label: 'Last Login' },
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

  return (
    <PageTemplate 
      title="Manage Sub-Admins" 
      subtitle="Manage sub-administrator status, permissions, and access"
      icon={MdSettings}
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
              filename={`manage-sub-admins-${new Date().toISOString().split('T')[0]}`}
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

        {/* Info Banner */}
        <div
          className="p-4 rounded-xl border-l-4 shadow-md"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08), rgba(255, 255, 255, 0.95))`,
            borderColor: accentHex
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{
                background: accentHex
              }}
            >
              <MdInfo className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="font-bold" style={{ color: accentHex }}>Management Actions</h4>
              <p className="text-sm text-zinc-700">
                You can activate, suspend, or delete sub-administrators. Changes take effect immediately.
              </p>
            </div>
          </div>
        </div>

        {/* Primary Stats */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdSettings className="w-6 h-6" style={{ color: accentHex }} />
            Management Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Total Sub-Admins"
              value={totalSubAdmins.toLocaleString()}
              change="Under management"
              icon={MdSupervisorAccount}
              variant="blue"
            />
            <StatCard
              title="Active"
              value={activeSubAdmins.toLocaleString()}
              change="Currently active"
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Suspended"
              value={suspendedSubAdmins.toLocaleString()}
              change="Access revoked"
              icon={MdBlock}
              variant="orange"
            />
          </div>
        </div>

        {/* Search Bar */}
        {allTableData.length > 0 && (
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
                placeholder="Search by name, username, or email..."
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
                filename={`sub-admins-${searchTerm ? 'filtered' : 'all'}-${new Date().toISOString().split('T')[0]}`}
                label={searchTerm ? `Export (${filteredData.length})` : "Export CSV"}
                variant="secondary"
                size="md"
                showIcon={true}
              />
            )}
          </div>
        )}

        {/* Management Table Container */}
        <div
          className="rounded-2xl shadow-2xl p-6 transform transition-all backdrop-blur-xl border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
            boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15), 0 0 0 1px rgba(${accentRgb}, 0.1)`,
          }}
        >
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
            }}
          />

          {/* Table Title */}
          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                boxShadow: `0 8px 20px rgba(${accentRgb}, 0.3)`,
              }}
            >
              <MdSettings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Sub-Administrator Management</h3>
              <p className="text-sm text-zinc-600">Manage access and permissions for sub-admins</p>
            </div>
          </div>

          {/* Table */}
          <DataTable
            data={paginatedData}
            showSerialNumber={false}
            columns={[
              {
                key: 'admin',
                label: 'SUB-ADMIN',
                headerIcon: <MdPerson className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-md"
                      style={{
                        background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`
                      }}
                    >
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
                  <div className="flex items-center gap-2">
                    <MdEmail className="w-4 h-4 text-zinc-500" />
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">{row.email}</span>
                  </div>
                )
              },
              {
                key: 'status',
                label: 'STATUS',
                headerIcon: <MdCheckCircle className="w-5 h-5" />,
                render: (row) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit ${
                    row.status === 'active' ? 'bg-green-500/20 text-green-600' : 'bg-red-500/20 text-red-600'
                  }`}>
                    {row.status === 'active' ? <MdCheckCircle className="w-4 h-4" /> : <MdBlock className="w-4 h-4" />}
                    {row.status.toUpperCase()}
                  </span>
                )
              },
              {
                key: 'lastLogin',
                label: 'LAST LOGIN',
                headerIcon: <MdCalendarToday className="w-5 h-5" />,
                render: (row) => (
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">
                    {row.lastLogin}
                  </span>
                )
              },
              {
                key: 'actions',
                label: 'ACTIONS',
                headerIcon: <MdEdit className="w-5 h-5" />,
                render: (row) => (
                  <div className="flex gap-2">
                    {row.status === 'active' ? (
                      <button
                        onClick={() => handleStatusChange(row.id, row.status)}
                        disabled={actionLoading === row.id}
                        className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition-all flex items-center gap-1 disabled:opacity-50"
                      >
                        <MdBlock className="w-4 h-4" />
                        Suspend
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStatusChange(row.id, row.status)}
                        disabled={actionLoading === row.id}
                        className="px-3 py-1.5 rounded-lg bg-green-500 hover:bg-green-600 text-white text-xs font-semibold transition-all flex items-center gap-1 disabled:opacity-50"
                      >
                        <MdCheckCircle className="w-4 h-4" />
                        Activate
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(row)}
                      disabled={actionLoading === row.id}
                      className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-semibold transition-all flex items-center gap-1 disabled:opacity-50"
                    >
                      <MdDelete className="w-4 h-4" />
                      Delete
                    </button>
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
              <div 
                className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4"
                style={{ 
                  background: `rgba(${accentRgb}, 0.1)` 
                }}
              >
                <MdSettings className="w-8 h-8" style={{ color: accentHex }} />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                {searchTerm ? 'No results found' : 'No Sub-Administrators to Manage'}
              </h3>
              <p className="text-sm text-zinc-500 mb-4">
                {searchTerm ? 'Try adjusting your search terms' : (
                  <>Backend endpoint <code 
                    className="px-2 py-1 rounded font-mono text-xs"
                    style={{
                      background: `rgba(${accentRgb}, 0.1)`,
                      color: accentHex
                    }}
                  >GET /admin/sub-admins</code> not fully implemented yet</>
                )}
              </p>
              {dashboardStats && !searchTerm && (
                <div 
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg"
                  style={{ 
                    background: `rgba(${accentRgb}, 0.1)` 
                  }}
                >
                  <MdSupervisorAccount className="w-5 h-5" style={{ color: accentHex }} />
                  <span className="text-sm font-semibold" style={{ color: accentHex }}>
                    {totalSubAdmins} sub-administrators in database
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
                borderColor: `rgba(${accentRgb}, 0.15)`,
              }}
            >
              <div className="flex items-center justify-between text-sm flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: accentHex }} />
                  <span className="text-zinc-600 font-medium">
                    Showing {startIndex + 1}-{Math.min(endIndex, filteredData.length)} of {filteredData.length} sub-admins
                    {searchTerm && ` (filtered from ${allTableData.length})`}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <MdCheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-zinc-600 font-medium">
                      {activeSubAdmins} active
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MdBlock className="w-4 h-4 text-red-500" />
                    <span className="text-zinc-600 font-medium">
                      {suspendedSubAdmins} suspended
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </PageTemplate>
  );
}
