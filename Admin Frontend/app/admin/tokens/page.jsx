'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  DataTable,
  StatCard
} from '@/app/components/ui';
import {
  MdAccountBalanceWallet,
  MdAdd,
  MdRefresh,
  MdEdit,
  MdDelete,
  MdToggleOn,
  MdToggleOff,
  MdCheckCircle,
  MdCancel,
  MdSearch
} from 'react-icons/md';

export default function TokensPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingToken, setEditingToken] = useState(null);
  const [editForm, setEditForm] = useState({});

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchTokens = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.getAllTokens(includeInactive);
      const tokensData = response?.tokens || response || [];
      setTokens(Array.isArray(tokensData) ? tokensData : []);
      showSuccess(`Loaded ${tokensData.length} token(s)`);
    } catch (error) {
      console.error('Error fetching tokens:', error);
      showError('Failed to load tokens');
    } finally {
      setLoading(false);
    }
  }, [includeInactive, showSuccess, showError]);

  useEffect(() => {
    fetchTokens();
  }, [fetchTokens]);

  const handleToggleStatus = async (tokenId) => {
    try {
      const response = await api.toggleTokenStatus(tokenId);
      showSuccess(response?.message || 'Token status updated successfully');
      fetchTokens();
    } catch (error) {
      const errorMessage = error?.response?.data?.message || 
                          error?.response?.data?.error ||
                          'Failed to toggle token status';
      showError(errorMessage);
    }
  };

  const handleDelete = async (tokenId, symbol) => {
    if (!window.confirm(`Are you sure you want to delete token "${symbol}"? This action cannot be undone.`)) {
      return;
    }
    
    try {
      const response = await api.deleteToken(tokenId);
      showSuccess(response?.message || 'Token deleted successfully');
      fetchTokens();
    } catch (error) {
      const errorMessage = error?.response?.data?.message || 
                          error?.response?.data?.error ||
                          'Failed to delete token';
      showError(errorMessage);
    }
  };

  const handleEdit = (row) => {
    const token = row.rawToken || row;
    setEditingToken(token.id);
    setEditForm({
      name: token.name || '',
      address: token.address || '',
      chain: token.chain || 'solana',
      isActive: token.isActive !== undefined ? token.isActive : true,
      decimals: token.decimals || 8,
      description: token.description || '',
      iconUrl: token.iconUrl || ''
    });
  };

  const handleSaveEdit = async () => {
    try {
      await api.updateToken(editingToken, editForm);
      showSuccess('Token updated successfully');
      setEditingToken(null);
      setEditForm({});
      fetchTokens();
    } catch (error) {
      showError(error.response?.data?.message || 'Failed to update token');
    }
  };

  const handleCancelEdit = () => {
    setEditingToken(null);
    setEditForm({});
  };

  // Filter tokens by search term
  const filteredTokens = tokens.filter((token) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      token.symbol?.toLowerCase().includes(term) ||
      token.name?.toLowerCase().includes(term) ||
      token.address?.toLowerCase().includes(term) ||
      token.chain?.toLowerCase().includes(term)
    );
  });

  // Prepare table data
  const tableData = filteredTokens.map((token) => ({
    id: token.id,
    symbol: token.symbol || 'N/A',
    name: token.name || 'N/A',
    address: token.address || 'N/A',
    chain: token.chain || 'solana',
    isActive: token.isActive,
    decimals: token.decimals || 8,
    description: token.description || '',
    iconUrl: token.iconUrl || '',
    createdAt: token.createdAt ? new Date(token.createdAt).toLocaleDateString() : 'N/A',
    updatedAt: token.updatedAt ? new Date(token.updatedAt).toLocaleDateString() : 'N/A',
    rawToken: token
  }));

  // Calculate stats
  const totalTokens = tokens.length;
  const activeTokens = tokens.filter(t => t.isActive).length;
  const inactiveTokens = tokens.filter(t => !t.isActive).length;

  const columns = [
    { 
      key: 'symbol', 
      label: 'Symbol', 
      width: 'min-w-[100px]'
    },
    { 
      key: 'name', 
      label: 'Name',
      width: 'min-w-[150px]'
    },
    { 
      key: 'address', 
      label: 'Address',
      render: (row) => {
        const address = row.address || 'N/A';
        if (address === 'N/A') return <span className="text-gray-400">N/A</span>;
        const shortAddress = address.length > 20 
          ? `${address.substring(0, 10)}...${address.substring(address.length - 10)}`
          : address;
        return (
          <span title={address} className="font-mono text-sm text-gray-700">
            {shortAddress}
          </span>
        );
      }
    },
    { 
      key: 'chain', 
      label: 'Chain',
      width: 'min-w-[100px]'
    },
    { 
      key: 'decimals', 
      label: 'Decimals',
      width: 'min-w-[80px]',
      align: 'center'
    },
    { 
      key: 'isActive', 
      label: 'Status',
      width: 'min-w-[100px]',
      align: 'center',
      render: (row) => (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold inline-block ${
          row.isActive 
            ? 'bg-green-100 text-green-800' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          {row.isActive ? 'Active' : 'Inactive'}
        </span>
      )
    },
    { 
      key: 'actions', 
      label: 'Actions',
      width: 'min-w-[200px]',
      align: 'center',
      render: (row) => {
        if (editingToken === row.id) {
          return (
            <div className="flex gap-2 justify-center">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleSaveEdit();
                }}
                className="px-3 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm font-semibold transition-all flex items-center gap-1"
              >
                <MdCheckCircle size={16} />
                Save
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleCancelEdit();
                }}
                className="px-3 py-1.5 bg-gray-500 text-white rounded-lg hover:bg-gray-600 text-sm font-semibold transition-all"
              >
                Cancel
              </button>
            </div>
          );
        }
        
        return (
          <div className="flex gap-2 justify-center">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleEdit(row);
              }}
              className="px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm font-semibold transition-all flex items-center gap-1"
              title="Edit Token"
            >
              <MdEdit size={16} />
              Edit
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleToggleStatus(row.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all flex items-center gap-1 ${
                row.isActive 
                  ? 'bg-orange-500 hover:bg-orange-600 text-white' 
                  : 'bg-green-500 hover:bg-green-600 text-white'
              }`}
              title={row.isActive ? 'Deactivate Token' : 'Activate Token'}
            >
              {row.isActive ? (
                <>
                  <MdToggleOff size={16} />
                  Deactivate
                </>
              ) : (
                <>
                  <MdToggleOn size={16} />
                  Activate
                </>
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(row.id, row.symbol);
              }}
              className="px-3 py-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm font-semibold transition-all flex items-center gap-1"
              title="Delete Token"
            >
              <MdDelete size={16} />
              Delete
            </button>
          </div>
        );
      }
    }
  ];

  return (
    <PageTemplate
      title="Token Management"
      description="Manage payment tokens for the platform"
      icon={MdAccountBalanceWallet}
      actions={
        <>
          <button
            onClick={() => router.push('/admin/tokens/create')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <MdAdd size={20} />
            <span>Create Token</span>
          </button>
          <button
            onClick={fetchTokens}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            <MdRefresh size={20} />
            <span>Refresh</span>
          </button>
        </>
      }
    >
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <StatCard
          title="Total Tokens"
          value={totalTokens}
          icon={MdAccountBalanceWallet}
          color={accentHex}
        />
        <StatCard
          title="Active Tokens"
          value={activeTokens}
          icon={MdCheckCircle}
          color="#10b981"
        />
        <StatCard
          title="Inactive Tokens"
          value={inactiveTokens}
          icon={MdCancel}
          color="#ef4444"
        />
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="flex-1 w-full">
            <div className="relative">
              <MdSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by symbol, name, address, or chain..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">Include Inactive</span>
          </label>
        </div>
      </div>

      {/* Edit Modal */}
      {editingToken && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">Edit Token</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  maxLength={100}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Address</label>
                <input
                  type="text"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg font-mono text-sm"
                  maxLength={255}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Chain</label>
                <input
                  type="text"
                  value={editForm.chain}
                  onChange={(e) => setEditForm({ ...editForm, chain: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  maxLength={20}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Decimals</label>
                <input
                  type="number"
                  value={editForm.decimals}
                  onChange={(e) => setEditForm({ ...editForm, decimals: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border rounded-lg"
                  min="0"
                  max="18"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  maxLength={500}
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Icon URL</label>
                <input
                  type="url"
                  value={editForm.iconUrl}
                  onChange={(e) => setEditForm({ ...editForm, iconUrl: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  maxLength={255}
                />
              </div>
              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editForm.isActive}
                    onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Active</span>
                </label>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={handleSaveEdit}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save Changes
              </button>
              <button
                onClick={handleCancelEdit}
                className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tokens Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <DataTable
          data={tableData}
          columns={columns}
          loading={loading}
          selectable={false}
          showSerialNumber={true}
        />
      </div>
    </PageTemplate>
  );
}

