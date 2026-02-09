'use client';

import { useState, useEffect } from 'react';
import { api, getUserRole } from '@/app/api';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  StatCard
} from '@/app/components/ui';

const adminApi = api.admin;
import { 
  MdSettings, 
  MdRefresh, 
  MdInfo,
  MdCheckCircle,
  MdViewList,
  MdLock
} from 'react-icons/md';

export default function AllSettingsPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const userRole = getUserRole();
  const isAdmin = userRole?.toLowerCase() === 'admin';

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  const fetchData = async () => {
    if (!isAdmin) {
      showError('Only super admins can view all settings');
      router.push('/dashboard');
      return;
    }
    
    setLoading(true);
    try {
      const response = await adminApi.getAllSettings();
      const settingsData = response?.data || response || [];
      setSettings(Array.isArray(settingsData) ? settingsData : []);
      showSuccess(`Loaded ${settingsData.length} settings`);
    } catch (error) {
      console.error('Error fetching settings:', error);
      showError('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  return (
    <PageTemplate 
      title="All Platform Settings" 
      subtitle="Complete configuration and settings overview"
      icon={MdSettings}
      actions={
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
              <h4 className="font-bold" style={{ color: accentHex }}>Complete Settings View</h4>
              <p className="text-sm text-zinc-700">
                View all platform configurations. Contact a super admin to modify settings.
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdViewList className="w-6 h-6" style={{ color: accentHex }} />
            Settings Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Total Settings"
              value={settings.length.toString()}
              change="Configuration items"
              icon={MdSettings}
              variant="blue"
              loading={loading}
            />
            <StatCard
              title="Status"
              value="Active"
              change="All settings loaded"
              icon={MdCheckCircle}
              variant="green"
            />
            <StatCard
              title="Security"
              value="Protected"
              change="Admin access only"
              icon={MdLock}
              variant="purple"
            />
          </div>
        </div>

        {/* Settings Grid */}
        <div>
          <h2 className="text-2xl font-bold mb-4 text-zinc-900 flex items-center gap-2">
            <MdSettings className="w-6 h-6" style={{ color: accentHex }} />
            Configuration Details
          </h2>
          
          {loading ? (
            <div className="text-center py-12">
              <div 
                className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4"
                style={{ 
                  background: `rgba(${accentRgb}, 0.1)` 
                }}
              >
                <MdRefresh className="w-8 h-8 animate-spin" style={{ color: accentHex }} />
              </div>
              <p className="text-zinc-600">Loading settings...</p>
            </div>
          ) : settings.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {settings.map((setting, index) => (
                <div
                  key={index}
                  className="rounded-2xl shadow-2xl p-6 backdrop-blur-xl border relative overflow-hidden transform transition-all hover:scale-[1.02]"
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

                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg flex-shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                        boxShadow: `0 8px 20px rgba(${accentRgb}, 0.3)`,
                      }}
                    >
                      <MdSettings className="w-6 h-6 text-white" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-zinc-900 mb-2 capitalize">
                        {setting.key?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown Setting'}
                      </h3>
                      <p className="text-sm text-zinc-600 mb-3">
                        {setting.description || 'No description available'}
                      </p>
                      
                      {/* Value Display */}
                      <div 
                        className="p-3 rounded-lg border"
                        style={{
                          background: 'rgba(255, 255, 255, 0.6)',
                          borderColor: `rgba(${accentRgb}, 0.2)`,
                        }}
                      >
                        <p className="text-xs font-bold text-zinc-500 mb-1">Current Value:</p>
                        <p className="text-lg font-bold" style={{ color: accentHex }}>
                          {setting.value !== null && setting.value !== undefined ? String(setting.value) : 'N/A'}
                        </p>
                      </div>
                      
                      {/* Metadata */}
                      <p className="text-xs text-zinc-500 mt-2">
                        Last updated: {setting.updatedAt ? new Date(setting.updatedAt).toLocaleString() : 'Unknown'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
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
                No Settings Found
              </h3>
              <p className="text-sm text-zinc-500">
                Backend endpoint may not be fully implemented yet
              </p>
            </div>
          )}
        </div>

        {/* Additional Info */}
        {settings.length > 0 && (
          <div
            className="rounded-xl p-6 border"
            style={{
              background: 'rgba(255, 255, 255, 0.6)',
              borderColor: `rgba(${accentRgb}, 0.15)`,
            }}
          >
            <h4 className="font-bold text-zinc-900 mb-3">Settings Management</h4>
            <ul className="space-y-2 text-sm text-zinc-700">
              <li className="flex items-start gap-2">
                <span style={{ color: accentHex }}>•</span>
                <span>Total of {settings.length} configuration item{settings.length !== 1 ? 's' : ''} loaded</span>
              </li>
              <li className="flex items-start gap-2">
                <span style={{ color: accentHex }}>•</span>
                <span>All settings are read-only in this view</span>
              </li>
              <li className="flex items-start gap-2">
                <span style={{ color: accentHex }}>•</span>
                <span>To modify settings, navigate to the specific settings page</span>
              </li>
              <li className="flex items-start gap-2">
                <span style={{ color: accentHex }}>•</span>
                <span>Settings changes are logged for security and audit purposes</span>
              </li>
            </ul>
          </div>
        )}

      </div>
    </PageTemplate>
  );
}
