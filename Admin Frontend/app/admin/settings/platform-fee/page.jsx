'use client';

import { useState, useEffect } from 'react';
import { api, getUserRole } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  StatCard
} from '@/app/components/ui';

const adminApi = api.admin;
import { 
  MdAttachMoney, 
  MdSave, 
  MdRefresh, 
  MdInfo,
  MdTrendingUp,
  MdPercent,
  MdCalculate
} from 'react-icons/md';

export default function PlatformFeePage() {
  const { theme } = useTheme();
  const { showSuccess, showError, showWarning } = useAlert();
  
  const [currentFee, setCurrentFee] = useState(null);
  const [newFee, setNewFee] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const userRole = getUserRole();
  const isAdmin = userRole?.toLowerCase() === 'admin';

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchFee = async () => {
    setLoading(true);
    try {
      const feeData = await adminApi.getPlatformFee();
      const fee = feeData?.platformFeePercent || feeData?.data?.platformFeePercent || 0;
      setCurrentFee(fee);
      setNewFee(fee);
      showSuccess(`Loaded platform fee: ${fee}%`);
    } catch (error) {
      console.error('Error fetching fee:', error);
      showError('Failed to load platform fee');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFee();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdate = async () => {
    if (!isAdmin) {
      showError('Only super admins can update platform fee');
      return;
    }
    
    const feeValue = Number(newFee);
    
    if (isNaN(feeValue) || feeValue < 0 || feeValue > 100) {
      showError('Fee must be a number between 0 and 100');
      return;
    }
    
    if (feeValue === currentFee) {
      showWarning('New fee is same as current fee');
      return;
    }
    
    setUpdating(true);
    try {
      await adminApi.updatePlatformFee(feeValue);
      showSuccess(`Platform fee updated to ${feeValue}%`);
      fetchFee();
    } catch (error) {
      console.error('Update fee error:', error);
      showError(error.response?.data?.message || 'Failed to update platform fee');
    } finally {
      setUpdating(false);
    }
  };

  // Calculate preview values
  const sampleAmount = 1000;
  const platformRevenue = (sampleAmount * (Number(newFee) || 0)) / 100;
  const creatorRevenue = sampleAmount - platformRevenue;

  return (
    <PageTemplate 
      title="Platform Fee Settings" 
      subtitle="Configure platform commission percentage"
      icon={MdAttachMoney}
      actions={
        <button
          onClick={fetchFee}
          disabled={loading}
          className="p-2.5 rounded-xl transition-all shadow-lg hover:shadow-xl disabled:opacity-50"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.1), rgba(255, 255, 255, 0.95))`,
            border: `2px solid rgba(${accentRgb}, 0.2)`,
          }}
        >
          <MdRefresh className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} style={{ color: accentHex }} />
        </button>
      }
    >
      <div className="max-w-4xl mx-auto space-y-8">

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
              <h4 className="font-bold" style={{ color: accentHex }}>Platform Fee Configuration</h4>
              <p className="text-sm text-zinc-700">
                This fee applies to all transactions. Changes take effect immediately for new transactions.
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdPercent className="w-6 h-6" style={{ color: accentHex }} />
            Fee Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Current Fee"
              value={`${currentFee || 0}%`}
              change="Active commission rate"
              icon={MdAttachMoney}
              variant="green"
              loading={loading}
            />
            <StatCard
              title="Fee Type"
              value="Percentage"
              change="Applied to all transactions"
              icon={MdTrendingUp}
              variant="blue"
            />
            <StatCard
              title="Calculation"
              value="Automatic"
              change="Real-time deduction"
              icon={MdCalculate}
              variant="purple"
            />
          </div>
        </div>

        {/* Fee Update Form */}
        <div
          className="rounded-2xl shadow-2xl p-8 backdrop-blur-xl border relative overflow-hidden"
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

          {/* Form Title */}
          <div className="flex items-center gap-3 mb-6">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                boxShadow: `0 8px 20px rgba(${accentRgb}, 0.3)`,
              }}
            >
              <MdAttachMoney className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Update Platform Fee</h3>
              <p className="text-sm text-zinc-600">Configure commission percentage (0-100%)</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Current Fee Display */}
            <div>
              <label className="block text-sm font-bold text-zinc-700 mb-2">
                <MdPercent className="inline w-4 h-4 mr-1" />
                Current Platform Fee
              </label>
              <div 
                className="p-6 rounded-xl border-2"
                style={{
                  background: 'rgba(255, 255, 255, 0.6)',
                  borderColor: `rgba(${accentRgb}, 0.2)`,
                }}
              >
                <p className="text-5xl font-bold" style={{ color: accentHex }}>
                  {currentFee || 0}%
                </p>
                <p className="text-sm text-zinc-600 mt-2">Active commission rate</p>
              </div>
            </div>

            {/* New Fee Input (Admin Only) */}
            {isAdmin && (
              <>
                <div>
                  <label className="block text-sm font-bold text-zinc-700 mb-2">
                    <MdSave className="inline w-4 h-4 mr-1" />
                    New Platform Fee (%)
                  </label>
                  <input
                    type="number"
                    value={newFee}
                    onChange={(e) => setNewFee(e.target.value)}
                    min="0"
                    max="100"
                    step="0.1"
                    disabled={loading || updating}
                    className="w-full px-4 py-3 rounded-xl border-2 transition-all focus:outline-none disabled:opacity-50"
                    style={{
                      borderColor: `rgba(${accentRgb}, 0.2)`,
                    }}
                    placeholder="Enter fee percentage (0-100)"
                  />
                  <p className="text-xs text-zinc-500 mt-1">
                    Enter a value between 0 and 100. Decimal values are allowed (e.g., 10.5)
                  </p>
                </div>

                {/* Live Preview */}
                <div 
                  className="p-4 rounded-xl border-2"
                  style={{
                    background: 'rgba(255, 255, 255, 0.6)',
                    borderColor: `rgba(${accentRgb}, 0.15)`,
                  }}
                >
                  <h4 className="font-bold text-zinc-900 mb-3 flex items-center gap-2">
                    <MdCalculate className="w-5 h-5" style={{ color: accentHex }} />
                    Live Preview (Sample: ${sampleAmount})
                  </h4>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-xs text-zinc-500 mb-1">Transaction</p>
                      <p className="text-lg font-bold text-zinc-900">${sampleAmount.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 mb-1">Platform ({newFee || 0}%)</p>
                      <p className="text-lg font-bold text-orange-600">${platformRevenue.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 mb-1">Creator</p>
                      <p className="text-lg font-bold text-green-600">${creatorRevenue.toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                {/* Update Button */}
                <button
                  onClick={handleUpdate}
                  disabled={loading || updating || newFee === currentFee || !newFee}
                  className="w-full px-6 py-3 rounded-xl font-bold text-white transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{
                    background: (loading || updating || newFee === currentFee || !newFee)
                      ? '#9ca3af'
                      : `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                    boxShadow: (loading || updating || newFee === currentFee || !newFee)
                      ? 'none'
                      : `0 8px 20px rgba(${accentRgb}, 0.3)`
                  }}
                >
                  <MdSave className="w-5 h-5" />
                  {updating ? 'Updating Platform Fee...' : 'Update Platform Fee'}
                </button>
              </>
            )}

            {/* Non-Admin Message */}
            {!isAdmin && (
              <div
                className="p-4 rounded-xl border-2"
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  borderColor: 'rgba(239, 68, 68, 0.2)',
                }}
              >
                <p className="text-sm font-medium text-red-700">
                  🔒 Only super admins can update the platform fee
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Additional Info */}
        <div
          className="rounded-xl p-6 border"
          style={{
            background: 'rgba(255, 255, 255, 0.6)',
            borderColor: `rgba(${accentRgb}, 0.15)`,
          }}
        >
          <h4 className="font-bold text-zinc-900 mb-3">Important Information</h4>
          <ul className="space-y-2 text-sm text-zinc-700">
            <li className="flex items-start gap-2">
              <span style={{ color: accentHex }}>•</span>
              <span>The platform fee is automatically deducted from all transactions</span>
            </li>
            <li className="flex items-start gap-2">
              <span style={{ color: accentHex }}>•</span>
              <span>Changes apply immediately to new transactions (existing transactions are not affected)</span>
            </li>
            <li className="flex items-start gap-2">
              <span style={{ color: accentHex }}>•</span>
              <span>Fee changes are logged for audit and compliance purposes</span>
            </li>
            <li className="flex items-start gap-2">
              <span style={{ color: accentHex }}>•</span>
              <span>Typical platform fees range from 5% to 20% depending on your business model</span>
            </li>
          </ul>
        </div>

      </div>
    </PageTemplate>
  );
}
