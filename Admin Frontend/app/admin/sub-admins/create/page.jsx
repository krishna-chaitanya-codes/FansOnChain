'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api, getUserRole } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  PageTemplate,
  StatCard
} from '@/app/components/ui';

const adminApi = api.admin;
import {
  MdPersonAdd,
  MdSave,
  MdCancel,
  MdPerson,
  MdEmail,
  MdLock,
  MdInfo,
  MdSupervisorAccount
} from 'react-icons/md';

export default function CreateSubAdminPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError } = useAlert();
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    username: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  
  const userRole = getUserRole();
  const isAdmin = userRole?.toLowerCase() === 'admin';

  // Get theme colors for styling
  const accentHex = theme?.primary || '#3b82f6';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  useEffect(() => {
    if (!isAdmin) {
      showError('Only super admins can create sub-admins');
      router.push('/dashboard');
    }
  }, [isAdmin, router, showError]);

  const validate = () => {
    const newErrors = {};
    
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }
    
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }
    
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    
    if (formData.username && formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate() || !isAdmin) {
      showError('Please fix all errors before submitting');
      return;
    }
    
    setLoading(true);
    try {
      await adminApi.createSubAdmin(formData);
      showSuccess('✅ Sub-admin created successfully!');
      router.push('/admin/sub-admins');
    } catch (err) {
      console.error('Create sub-admin error:', err);
      showError(err.response?.data?.message || 'Failed to create sub-admin');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  return (
    <PageTemplate 
      title="Create Sub-Admin" 
      subtitle="Add a new sub-administrator to your platform"
      icon={MdPersonAdd}
    >
      <div className="max-w-4xl mx-auto space-y-6">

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
              <h4 className="font-bold" style={{ color: accentHex }}>Sub-Admin Permissions</h4>
              <p className="text-sm text-zinc-700">
                Sub-admins can view analytics but cannot modify platform settings or manage other admins
              </p>
            </div>
          </div>
        </div>

        {/* Form Container with Glass Morphism */}
        <div
          className="rounded-2xl shadow-2xl p-8 backdrop-blur-xl border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08) 0%, rgba(255, 255, 255, 0.95) 50%, rgba(${accentRgb}, 0.05) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.2)`,
            boxShadow: `0 20px 60px rgba(${accentRgb}, 0.15)`,
          }}
        >
          {/* Decorative gradient bar */}
          <div
            className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{
              background: `linear-gradient(90deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
            }}
          />

          {/* Form Title */}
          <div className="flex items-center gap-3 mb-8">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                boxShadow: `0 8px 20px rgba(${accentRgb}, 0.3)`,
              }}
            >
              <MdPersonAdd className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">New Sub-Administrator</h3>
              <p className="text-sm text-zinc-600">Fill in the details to create a new sub-admin account</p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">
                  <MdPerson className="inline w-4 h-4 mr-1" />
                  First Name *
                </label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleChange('firstName', e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border-2 transition-all focus:outline-none ${
                    errors.firstName 
                      ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                      : 'border-zinc-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                  }`}
                  placeholder="Enter first name"
                  maxLength={100}
                />
                {errors.firstName && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{errors.firstName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-bold text-zinc-700 mb-2">
                  <MdPerson className="inline w-4 h-4 mr-1" />
                  Last Name *
                </label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => handleChange('lastName', e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border-2 transition-all focus:outline-none ${
                    errors.lastName 
                      ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                      : 'border-zinc-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                  }`}
                  placeholder="Enter last name"
                  maxLength={100}
                />
                {errors.lastName && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{errors.lastName}</p>
                )}
              </div>
            </div>

            {/* Email Field */}
            <div>
              <label className="block text-sm font-bold text-zinc-700 mb-2">
                <MdEmail className="inline w-4 h-4 mr-1" />
                Email Address *
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border-2 transition-all focus:outline-none ${
                  errors.email 
                    ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                    : 'border-zinc-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                }`}
                placeholder="admin@example.com"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600 font-medium">{errors.email}</p>
              )}
            </div>

            {/* Username Field */}
            <div>
              <label className="block text-sm font-bold text-zinc-700 mb-2">
                <MdSupervisorAccount className="inline w-4 h-4 mr-1" />
                Username (Optional)
              </label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => handleChange('username', e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border-2 transition-all focus:outline-none ${
                  errors.username 
                    ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                    : 'border-zinc-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                }`}
                placeholder="Optional username for login"
                minLength={3}
                maxLength={30}
              />
              {errors.username && (
                <p className="mt-1 text-xs text-red-600 font-medium">{errors.username}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-sm font-bold text-zinc-700 mb-2">
                <MdLock className="inline w-4 h-4 mr-1" />
                Password *
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                className={`w-full px-4 py-3 rounded-xl border-2 transition-all focus:outline-none ${
                  errors.password 
                    ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                    : 'border-zinc-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                }`}
                placeholder="Minimum 8 characters"
                minLength={8}
                maxLength={50}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600 font-medium">{errors.password}</p>
              )}
              <p className="mt-1 text-xs text-zinc-500">
                Password must be at least 8 characters long
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 pt-6">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-6 py-3 rounded-xl font-bold text-white transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{
                  background: loading 
                    ? '#9ca3af' 
                    : `linear-gradient(135deg, ${accentHex}, var(--theme-secondary, ${accentHex}))`,
                  boxShadow: loading 
                    ? 'none' 
                    : `0 8px 20px rgba(${accentRgb}, 0.3)`
                }}
              >
                <MdSave className="w-5 h-5" />
                {loading ? 'Creating Sub-Admin...' : 'Create Sub-Admin'}
              </button>

              <button
                type="button"
                onClick={() => router.push('/admin/sub-admins')}
                disabled={loading}
                className="px-6 py-3 rounded-xl font-bold bg-gray-200 text-gray-700 hover:bg-gray-300 transition-all shadow-md hover:shadow-lg disabled:opacity-50 flex items-center gap-2"
              >
                <MdCancel className="w-5 h-5" />
                Cancel
              </button>
            </div>
          </form>
        </div>

        {/* Help Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="View Access"
            value="✅ Granted"
            change="Can view all analytics"
            icon={MdSupervisorAccount}
            variant="green"
          />
          <StatCard
            title="Edit Access"
            value="❌ Restricted"
            change="Cannot modify settings"
            icon={MdLock}
            variant="orange"
          />
          <StatCard
            title="Admin Management"
            value="❌ Restricted"
            change="Cannot manage other admins"
            icon={MdPerson}
            variant="rose"
          />
        </div>

      </div>
    </PageTemplate>
  );
}
