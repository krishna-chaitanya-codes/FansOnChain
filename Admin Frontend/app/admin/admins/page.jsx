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
  MdAdminPanelSettings,
  MdPerson,
  MdEmail,
  MdCheckCircle,
  MdRefresh,
  MdCalendarToday,
  MdSupervisorAccount,
  MdShield
} from 'react-icons/md';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip
} from 'recharts';

export default function AllAdminsPage() {
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [admins, setAdmins] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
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
      // Backend only has dashboard stats with admin counts
      // GET /admin/admins endpoint not implemented yet
      const dashStats = await adminApi.getDashboard();
         
      const userStats = dashStats?.userStats || dashStats || {};
      setDashboardStats(userStats);
      
      // Clear admins list - backend doesn't provide admin list endpoint yet
      setAdmins([]);
      
      const totalAdminCount = (userStats.totalAdmins || 0) + (userStats.totalSubAdmins || 0);
      if (totalAdminCount > 0) {
        showSuccess(`${totalAdminCount} administrators (${userStats.totalAdmins || 0} super, ${userStats.totalSubAdmins || 0} sub) - list endpoint needed`);
      } else {
        showSuccess('No administrators data');
      }
    } catch (error) {
      console.error('❌ Admins - Error:', error);
      showError('Failed to load administrator data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prepare table data - ONLY real API data
  const allTableData = admins.map((admin, index) => ({
    id: admin.id || index,
    avatar: (admin.firstName || admin.username || 'A').charAt(0).toUpperCase(),
    name: admin.firstName && admin.lastName ? `${admin.firstName} ${admin.lastName}` : 'Unknown',
    username: `@${admin.username || 'unknown'}`,
    email: admin.email || 'N/A',
    role: admin.role || 'admin',
    lastLogin: admin.lastLogin ? new Date(admin.lastLogin).toLocaleString() : 'Never',
    status: admin.status || (admin.isActive !== false ? 'active' : 'inactive'),
    createdAt: admin.createdAt ? new Date(admin.createdAt).toLocaleDateString() : 'N/A',
    rawAdmin: admin
  }));

  // Calculate stats from dashboard API data
  const totalAdmins = allTableData.length;
  const superAdmins = dashboardStats?.totalAdmins || 0;
  const subAdmins = dashboardStats?.totalSubAdmins || 0;
  const activeAdmins = allTableData.filter(a => a.status === 'active').length;

  // Filter by search term
  const filteredData = allTableData.filter((admin) => {
    if (!searchTerm) return true;
    
    const term = searchTerm.toLowerCase();
    return (
      admin.name.toLowerCase().includes(term) ||
      admin.username.toLowerCase().includes(term) ||
      admin.email.toLowerCase().includes(term) ||
      admin.role.toLowerCase().includes(term)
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
    { key: 'role', label: 'Role' },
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

  // Chart data
  const roleDistributionData = [
    { name: 'Super Admins', value: superAdmins, color: accentHex },
    { name: 'Sub Admins', value: subAdmins, color: theme?.secondary || '#10b981' }
  ];

  return (
    <PageTemplate 
      title="All Admins" 
      subtitle="Platform administrators and sub-admin management"
      icon={MdAdminPanelSettings}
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
              filename={`all-admins-${new Date().toISOString().split('T')[0]}`}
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
            <MdAdminPanelSettings className="w-6 h-6" style={{ color: accentHex }} />
            Administrator Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatCard
              title="Total Admins"
              value={(superAdmins + subAdmins).toLocaleString()}
              change="All administrators"
              icon={MdAdminPanelSettings}
              variant="blue"
            />
            <StatCard
              title="Super Admins"
              value={superAdmins.toLocaleString()}
              change="Full access"
              icon={MdShield}
              variant="rose"
            />
            <StatCard
              title="Sub Admins"
              value={subAdmins.toLocaleString()}
              change="Limited access"
              icon={MdSupervisorAccount}
              variant="blue"
            />
            <StatCard
              title="Active Users"
              value={(dashboardStats?.activeUsers || 0).toLocaleString()}
              change="Platform-wide"
              icon={MdCheckCircle}
              variant="green"
            />
          </div>
        </div>

        {/* Charts Section */}
        {(superAdmins + subAdmins) > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Role Distribution Chart */}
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
                  <MdShield className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900">Role Distribution</h3>
              </div>

              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={roleDistributionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {roleDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Quick Stats */}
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
                <h3 className="text-lg font-bold text-zinc-900">Admin Stats</h3>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
                  <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Total</div>
                  <div className="text-3xl font-bold text-zinc-900">{superAdmins + subAdmins}</div>
                </div>
                <div className="p-4 rounded-xl bg-white/50 border border-zinc-200">
                  <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Active Users</div>
                  <div className="text-3xl font-bold text-green-600">{dashboardStats?.activeUsers || 0}</div>
                </div>
                <div className="p-4 rounded-xl bg-red-50 border border-red-200">
                  <div className="text-xs text-red-700 uppercase font-semibold mb-1">Super Admins</div>
                  <div className="text-2xl font-bold text-red-900">{superAdmins}</div>
                </div>
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="text-xs text-blue-700 uppercase font-semibold mb-1">Sub Admins</div>
                  <div className="text-2xl font-bold text-blue-900">{subAdmins}</div>
                </div>
              </div>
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
              placeholder="Search by name, username, email, or role..."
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
              filename={`admins-${searchTerm ? 'filtered' : 'all'}-${new Date().toISOString().split('T')[0]}`}
              label={searchTerm ? `Export (${filteredData.length})` : "Export CSV"}
              variant="secondary"
              size="md"
              showIcon={true}
            />
          )}
        </div>

        {/* Beautiful Table Container - Dynamic theme for Admins */}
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
              <MdAdminPanelSettings className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Administrator Directory</h3>
              <p className="text-sm text-zinc-600">All platform administrators and sub-admins</p>
            </div>
          </div>

          {/* Table */}
          <DataTable
            data={paginatedData}
            showSerialNumber={false}
            columns={[
              {
                key: 'admin',
                label: 'ADMINISTRATOR',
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
                key: 'role',
                label: 'ROLE',
                headerIcon: <MdShield className="w-5 h-5" />,
                render: (row) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit ${
                    row.role === 'admin' ? 'bg-red-500/20 text-red-600' : 'bg-blue-500/20 text-blue-600'
                  }`}>
                    <MdShield className="w-4 h-4" />
                    {row.role === 'admin' ? 'SUPER ADMIN' : 'SUB ADMIN'}
                  </span>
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
                    <MdCheckCircle className="w-4 h-4" />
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
                <MdAdminPanelSettings className="w-8 h-8" style={{ color: accentHex }} />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                {searchTerm ? 'No results found' : 'Administrator List Not Available'}
              </h3>
              <p className="text-sm text-zinc-500 mb-4">
                Backend endpoint <code 
                  className="px-2 py-1 rounded font-mono text-xs"
                  style={{
                    background: `rgba(${accentRgb}, 0.1)`,
                    color: accentHex
                  }}
                >GET /admin/admins</code> not implemented yet
              </p>
              {dashboardStats && (
                <div 
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg"
                  style={{ 
                    background: `rgba(${accentRgb}, 0.1)` 
                  }}
                >
                  <MdAdminPanelSettings className="w-5 h-5" style={{ color: accentHex }} />
                  <span className="text-sm font-semibold" style={{ color: accentHex }}>
                    {superAdmins} super admins + {subAdmins} sub-admins = {superAdmins + subAdmins} total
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
                    Showing {startIndex + 1}-{Math.min(endIndex, filteredData.length)} of {filteredData.length} admins
                    {searchTerm && ` (filtered from ${allTableData.length})`}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <MdShield className="w-4 h-4 text-red-500" />
                    <span className="text-zinc-600 font-medium">
                      {superAdmins} super admins
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MdSupervisorAccount className="w-4 h-4 text-blue-500" />
                    <span className="text-zinc-600 font-medium">
                      {subAdmins} sub admins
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
