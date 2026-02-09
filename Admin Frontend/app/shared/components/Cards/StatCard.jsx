'use client';

import { useTheme } from '@/app/contexts/ThemeContext';

/**
 * 🎨 SHARED STAT CARD COMPONENT
 * 
 * Beautiful gradient stat cards with icons
 * Used across @features and @admin for consistent UI
 * 
 * Features:
 * ✅ Dynamic theme switching
 * ✅ Gradient backgrounds
 * ✅ Icon support
 * ✅ Click actions
 * ✅ Hover effects
 * ✅ Trend indicators
 * ✅ Shimmer animation
 */
export default function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  gradient = ['#3b82f6', '#2563eb'],
  bgColor = '#eff6ff',
  iconBg,
  trend,
  onClick,
  className = '',
}) {
  const { theme } = useTheme();
  const isDark = theme.name === 'darkBlue' || theme.name === 'dark';
  
  const iconBackground = iconBg || `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`;

  return (
    <div
      onClick={onClick}
      className={`group relative rounded-xl p-6 border-2 overflow-hidden transition-all duration-300 ${
        onClick ? 'cursor-pointer hover:shadow-xl hover:-translate-y-1' : ''
      } ${className}`}
      style={{
        background: isDark 
          ? 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)'
          : bgColor,
        borderColor: isDark ? gradient[0] + '60' : gradient[0] + '30',
        boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.08)'
      }}
    >
      {/* Shimmer effect on hover */}
      {onClick && (
        <div
          className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"
          style={{
            background: `linear-gradient(90deg, transparent, ${gradient[0]}15, transparent)`
          }}
        />
      )}

      <div className="relative z-10">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p
              className={`text-sm font-medium mb-2 ${
                isDark ? 'text-gray-300' : 'text-gray-600'
              }`}
              style={{ color: isDark ? undefined : gradient[0] }}
            >
              {label}
            </p>
            <p
              className={`text-3xl font-bold mb-1 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}
            >
              {value}
            </p>
            {subtitle && (
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {subtitle}
              </p>
            )}
          </div>
          {Icon && (
            <div
              className="w-12 h-12 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300"
              style={{
                background: iconBackground
              }}
            >
              <Icon className="w-6 h-6 text-white" />
            </div>
          )}
        </div>

        {trend !== undefined && (
          <div className="flex items-center gap-2 mt-3">
            <span
              className={`text-sm font-bold ${
                trend >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {trend >= 0 ? '+' : ''}
              {trend}%
            </span>
            <span className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              vs last period
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

