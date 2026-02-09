'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate
} from '@/app/components/ui';
import {
  MdAccountBalanceWallet,
  MdArrowBack,
  MdSave
} from 'react-icons/md';

export default function CreateTokenPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    symbol: '',
    name: '',
    address: '',
    chain: 'solana',
    isActive: true,
    decimals: 8,
    description: '',
    iconUrl: ''
  });

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.symbol || !formData.name || !formData.address) {
      showError('Please fill in all required fields (Symbol, Name, Address)');
      return;
    }

    if (formData.symbol.length > 20) {
      showError('Symbol must be 20 characters or less');
      return;
    }

    if (formData.name.length > 100) {
      showError('Name must be 100 characters or less');
      return;
    }

    if (formData.address.length > 255) {
      showError('Address must be 255 characters or less');
      return;
    }

    if (formData.decimals < 0 || formData.decimals > 18) {
      showError('Decimals must be between 0 and 18');
      return;
    }

    setLoading(true);
    try {
      const response = await api.createToken(formData);
      showSuccess(response.message || 'Token created successfully');
      router.push('/admin/tokens');
    } catch (error) {
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          'Failed to create token';
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  return (
    <PageTemplate
      title="Create New Token"
      description="Add a new payment token to the platform"
      icon={MdAccountBalanceWallet}
      actions={
        <button
          onClick={() => router.push('/admin/tokens')}
          className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          <MdArrowBack size={20} />
          <span>Back to Tokens</span>
        </button>
      }
    >
      <div className="max-w-3xl mx-auto">
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-6">
          {/* Symbol */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Symbol <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="symbol"
              value={formData.symbol}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="e.g., SOL, USDT, USDC"
              maxLength={20}
              required
            />
            <p className="mt-1 text-xs text-gray-500">Token symbol (max 20 characters, will be converted to uppercase)</p>
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="e.g., SOL Native, USDT SPL Token"
              maxLength={100}
              required
            />
            <p className="mt-1 text-xs text-gray-500">Display name (max 100 characters)</p>
          </div>

          {/* Address */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Contract Address <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
              placeholder="e.g., So11111111111111111111111111111111111111112"
              maxLength={255}
              required
            />
            <p className="mt-1 text-xs text-gray-500">Token contract address (max 255 characters)</p>
          </div>

          {/* Chain */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Chain
            </label>
            <input
              type="text"
              name="chain"
              value={formData.chain}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="e.g., solana, ethereum, polygon"
              maxLength={20}
            />
            <p className="mt-1 text-xs text-gray-500">Blockchain network (default: solana, max 20 characters)</p>
          </div>

          {/* Decimals */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Decimals
            </label>
            <input
              type="number"
              name="decimals"
              value={formData.decimals}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              min="0"
              max="18"
            />
            <p className="mt-1 text-xs text-gray-500">Token decimal places (0-18, default: 8)</p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Optional description of the token"
              rows={3}
              maxLength={500}
            />
            <p className="mt-1 text-xs text-gray-500">Optional description (max 500 characters)</p>
          </div>

          {/* Icon URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Icon URL
            </label>
            <input
              type="url"
              name="iconUrl"
              value={formData.iconUrl}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="https://example.com/icons/token.png"
              maxLength={255}
            />
            <p className="mt-1 text-xs text-gray-500">Optional icon URL (max 255 characters)</p>
          </div>

          {/* Is Active */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleChange}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Active (token will be available for payments)</span>
            </label>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
              style={{
                background: loading ? `rgba(${accentRgb}, 0.5)` : accentHex
              }}
            >
              <MdSave size={20} />
              {loading ? 'Creating...' : 'Create Token'}
            </button>
            <button
              type="button"
              onClick={() => router.push('/admin/tokens')}
              className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </PageTemplate>
  );
}

