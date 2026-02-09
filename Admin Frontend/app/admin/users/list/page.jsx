'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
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
  MdPeople,
  MdPerson,
  MdEmail,
  MdCheckCircle,
  MdRefresh,
  MdImage,
  MdBlock,
  MdGroups,
  MdSupervisorAccount,
  MdArrowBack
} from 'react-icons/md';

function UsersListContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Get role from URL - this is the only thing in the frontend URL
  const roleFromUrl = searchParams.get('role') || 'fan';
  
  // Local state for filters (NOT in URL, only sent to backend)
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination (NOT in URL, only sent to backend)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  
  // Track if component has mounted to avoid double fetch
  const hasMounted = useRef(false);

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'suspended', label: 'Suspended' }
  ];

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Build query params for BACKEND API call
      // Frontend URL only shows role, but backend gets all filters
      const params = {
        role: roleFromUrl, // From URL
        page: currentPage, // From state
        pageSize: pageSize // From state
      };
      
      // Add status to backend call if not 'all'
      if (selectedStatus !== 'all') {
        params.status = selectedStatus;
      }
      
      // Add search to backend call if exists
      if (searchTerm) {
        params.search = searchTerm;
      }
      const response = await adminApi.getUsers(params);
      const items = response?.items || [];
      setUsers(items);
      setTotal(response?.total || 0);
      setTotalPages(response?.totalPages || 1);
      
      showSuccess(`Loaded ${items.length} users (${response?.total || 0} total)`);
    } catch (error) {
      console.error('❌ Users List - Error:', error);
      showError('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  // Clean URL on mount - ensure only role is in URL
  useEffect(() => {
    const cleanUrl = `/admin/users/list?role=${roleFromUrl}`;
    const currentSearch = window.location.search;
    if (currentSearch !== `?role=${roleFromUrl}`) {
      window.history.replaceState(null, '', cleanUrl);
    }
  }, [roleFromUrl]);

  // Fetch users when filters, pagination, or role changes
  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      fetchUsers();
      return;
    }
    
    // Subsequent fetches when dependencies change
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, pageSize, selectedStatus, searchTerm, roleFromUrl]);

  // Handle status change - Update state only (NOT URL)
  const handleStatusChange = (status) => {
    setSelectedStatus(status);
    setCurrentPage(1); // Reset to first page when filter changes
    
    // URL stays clean with only role
    // fetchUsers will be triggered by useEffect
  };

  // Handle search - Update state only (NOT URL)
  const handleSearch = () => {
    setCurrentPage(1); // Reset to first page when searching
    // fetchUsers will be triggered by useEffect
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm('');
    setCurrentPage(1);
    // fetchUsers will be triggered by useEffect
  };

  // Prepare table data
  const tableData = users.map((user, index) => ({
    id: user.userId || index,
    avatar: user.profileImage || null,
    username: user.username || 'N/A',
    name: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : (user.firstName || user.lastName || 'Unknown'),
    email: user.email || 'N/A',
    role: user.role || 'N/A',
    status: user.status || 'active',
    profileImage: user.profileImage,
    rawUser: user
  }));

  const exportColumns = [
    { key: 'username', label: 'Username' },
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role' },
    { key: 'status', label: 'Status' }
  ];

  // Get role label based on URL param
  const getRoleLabel = () => {
    if (roleFromUrl === 'fan') return 'Fans';
    if (roleFromUrl === 'creator') return 'Creators';
    if (roleFromUrl === 'agent') return 'Agents';
    return 'Users';
  };
  
  // Get role icon
  const getRoleIcon = () => {
    if (roleFromUrl === 'fan') return MdGroups;
    if (roleFromUrl === 'creator') return MdPerson;
    if (roleFromUrl === 'agent') return MdSupervisorAccount;
    return MdPeople;
  };
  
  const RoleIcon = getRoleIcon();

  return (
    <PageTemplate 
      title={getRoleLabel()} 
      subtitle={`Complete list of ${getRoleLabel().toLowerCase()} on the platform`}
      icon={RoleIcon}
      actions={
        <div className="flex gap-3 items-center">
          {/* Go Back Button */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all shadow-lg hover:shadow-xl font-medium"
            style={{
              background: `linear-gradient(135deg, rgba(${accentRgb}, 0.1), rgba(255, 255, 255, 0.95))`,
              border: `2px solid rgba(${accentRgb}, 0.2)`,
              color: accentHex
            }}
          >
            <MdArrowBack className="w-5 h-5" />
            <span className="hidden sm:inline">Back</span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={fetchUsers}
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
          {tableData.length > 0 && (
            <ExportCSVButton
              data={tableData}
              columns={exportColumns}
              filename={`users-${roleFromUrl}-${selectedStatus}-${new Date().toISOString().split('T')[0]}`}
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

        {/* Status Filter + Search Bar */}
        <div className="flex items-center gap-4 flex-wrap">
          {/* Status Filter Dropdown */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-bold text-zinc-700">Status:</label>
            <select
              value={selectedStatus}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="px-4 py-2 rounded-xl border-2 border-zinc-200 bg-white text-zinc-900 font-medium focus:outline-none focus:border-opacity-50 transition-all"
              style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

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
              placeholder="Search by username, name, or referral code..."
              value={searchTerm}
              onChange={handleSearchChange}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full h-10 pl-10 pr-24 rounded-full border-2 border-zinc-200 bg-white text-sm transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-opacity-50"
              style={{ borderColor: searchTerm ? `rgba(${accentRgb}, 0.3)` : undefined }}
            />
            {searchTerm && (
              <button
                onClick={clearSearch}
                className="absolute right-14 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
                aria-label="Clear search"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
            <button
              onClick={handleSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 rounded-full text-white text-xs font-semibold transition-all"
              style={{ background: accentHex }}
            >
              Search
            </button>
          </div>

          {/* Results Counter */}
          <div className="text-sm text-zinc-600 font-medium">
            Showing {tableData.length} of {total} users
          </div>
        </div>

        {/* Beautiful Table Container */}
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
              <MdPeople className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">{getRoleLabel()} Directory</h3>
              <p className="text-sm text-zinc-600">
                {selectedStatus !== 'all' ? `${selectedStatus.charAt(0).toUpperCase() + selectedStatus.slice(1)} ` : ''}
                {getRoleLabel().toLowerCase()} on the platform
              </p>
            </div>
          </div>

          {/* Table */}
          <div style={{ width: '100%', overflowX: 'auto' }}>
          <DataTable
            data={tableData}
            showSerialNumber={false}
            selectable={false}
            onRowSelect={undefined}
            onRowClick={undefined}
            className="w-full"
            columns={[
              {
                key: 'user',
                label: 'USER',
                headerIcon: <MdPerson className="w-5 h-5" />,
                width: 'min-w-[200px]',
                render: (row) => (
                  <div className="flex items-center gap-3">
                    {row.profileImage ? (
                      <img 
                        src={row.profileImage} 
                        alt={row.username}
                        className="w-10 h-10 rounded-full object-cover shadow-md"
                      />
                    ) : (
                      <div 
                        className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-md"
                        style={{
                          background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`
                        }}
                      >
                        {row.username.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-zinc-900 dark:text-zinc-100">{row.name}</p>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">@{row.username}</p>
                    </div>
                  </div>
                )
              },
              {
                key: 'email',
                label: 'EMAIL',
                headerIcon: <MdEmail className="w-5 h-5" />,
                width: 'min-w-[200px]',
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
                headerIcon: <MdPerson className="w-5 h-5" />,
                width: 'min-w-[120px]',
                render: (row) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                    row.role === 'creator' ? 'bg-purple-500/20 text-purple-600' :
                    row.role === 'agent' ? 'bg-blue-500/20 text-blue-600' :
                    row.role === 'fan' ? 'bg-green-500/20 text-green-600' :
                    'bg-gray-500/20 text-gray-600'
                  }`}>
                    {row.role}
                  </span>
                )
              },
              {
                key: 'status',
                label: 'STATUS',
                headerIcon: <MdCheckCircle className="w-5 h-5" />,
                width: 'min-w-[130px]',
                render: (row) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit ${
                    row.status === 'active' ? 'bg-green-500/20 text-green-600' :
                    row.status === 'suspended' ? 'bg-red-500/20 text-red-600' :
                    'bg-gray-500/20 text-gray-600'
                  }`}>
                    {row.status === 'active' ? <MdCheckCircle className="w-4 h-4" /> : <MdBlock className="w-4 h-4" />}
                    {row.status.toUpperCase()}
                  </span>
                )
              },
              {
                key: 'profileImage',
                label: 'PROFILE',
                headerIcon: <MdImage className="w-5 h-5" />,
                width: 'w-[100px]',
                render: (row) => (
                  <span className={`text-xs font-semibold ${row.profileImage ? 'text-green-600' : 'text-gray-400'}`}>
                    {row.profileImage ? '✓ Yes' : '✗ No'}
                  </span>
                )
              }
            ]}
            loading={loading}
          />
          </div>

          {/* Empty State */}
          {tableData.length === 0 && !loading && (
            <div className="text-center py-12">
              <div 
                className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4"
                style={{ 
                  background: `rgba(${accentRgb}, 0.1)` 
                }}
              >
                <MdPeople className="w-8 h-8" style={{ color: accentHex }} />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 mb-2">
                No users found
              </h3>
              <p className="text-sm text-zinc-500">
                {searchTerm ? 'Try adjusting your search or filters' : 'No users match the selected filters'}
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
                onPageChange={setCurrentPage}
                onItemsPerPageChange={(newSize) => {
                  setPageSize(newSize);
                  setCurrentPage(1);
                  // fetchUsers will be triggered by useEffect
                }}
                itemsPerPageOptions={[10, 20, 50, 100]}
                showProgressBar={true}
                showItemRange={true}
              />
            </div>
          )}

          {/* Stats Footer */}
          {tableData.length > 0 && (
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
                    Page {currentPage} of {totalPages} • Total: {total} users
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <MdPeople className="w-4 h-4" style={{ color: accentHex }} />
                    <span className="text-zinc-600 font-medium">
                      {getRoleLabel()}
                    </span>
                  </div>
                  {selectedStatus !== 'all' && (
                    <div className="flex items-center gap-2">
                      <MdCheckCircle className="w-4 h-4 text-green-500" />
                      <span className="text-zinc-600 font-medium">
                        {selectedStatus}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </PageTemplate>
  );
}

export default function UsersListPage() {
  return (
    <Suspense fallback={
      <PageTemplate 
        title="Loading..." 
        subtitle="Please wait while we load the users list"
        icon={MdPeople}
      >
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </PageTemplate>
    }>
      <UsersListContent />
    </Suspense>
  );
}

