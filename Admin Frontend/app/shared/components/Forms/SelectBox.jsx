'use client';

import { useTheme } from '@/app/contexts/ThemeContext';

/**
 * 🎨 SHARED SELECT BOX COMPONENT
 * 
 * Beautiful select dropdown with theme support
 * Used across @features and @admin for consistent UI
 */
export default function SelectBox({
  label,
  value,
  onChange,
  options = [],
  error,
  required = false,
  disabled = false,
  className = '',
  placeholder = 'Select an option',
  ...props
}) {
  const { theme } = useTheme();
  const isDark = theme.name === 'darkBlue' || theme.name === 'dark';

  return (
    <div className={className}>
      {label && (
        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <select
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`w-full px-4 py-2.5 border-2 rounded-lg focus:outline-none focus:ring-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
          error
            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
            : isDark
            ? 'bg-gray-700 border-gray-600 text-white focus:border-blue-500 focus:ring-blue-500/50'
            : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500/20'
        }`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="mt-1 text-sm text-red-500 font-medium">{error}</p>
      )}
    </div>
  );
}

