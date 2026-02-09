'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useTheme } from '@/app/contexts/ThemeContext';
import { generateBreadcrumbsMemo } from '@/app/utils/breadcrumbHelper';
import Breadcrumb from '@/app/components/ui/Breadcrumb';
import { MdRefresh } from 'react-icons/md';

/**
 * 🎨 PAGE WITH BREADCRUMBS COMPONENT
 * 
 * Beautiful page layout with automatic breadcrumb generation
 * Used across @features and @admin for consistent navigation
 * 
 * Features:
 * ✅ Auto-generates breadcrumbs from URL
 * ✅ Theme-aware styling
 * ✅ Icon support
 * ✅ Action buttons
 * ✅ Refresh button
 * ✅ Custom breadcrumb overrides
 */
export default function PageWithBreadcrumbs({
  // Header
  title,
  subtitle,
  icon: Icon,
  
  // Breadcrumbs
  breadcrumbs,  // Manual override
  showBreadcrumbs = true,
  
  // Actions
  actions = [],
  onRefresh,
  refreshing = false,
  
  // Content
  children,
  className = '',
}) {
  const pathname = usePathname();
  const { theme } = useTheme();
  
  const isDark = theme.name === 'darkBlue' || theme.name === 'dark';

  // Auto-generate breadcrumbs if not provided
  const autoBreadcrumbs = useMemo(() => {
    if (breadcrumbs) return breadcrumbs;
    return showBreadcrumbs ? generateBreadcrumbsMemo(pathname) : [];
  }, [pathname, breadcrumbs, showBreadcrumbs]);

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-gray-900' : 'bg-gray-50'} ${className}`}>
      <div className="space-y-6">
        {/* Breadcrumbs */}
        {autoBreadcrumbs.length > 0 && (
          <Breadcrumb items={autoBreadcrumbs} />
        )}

        {/* Page Header */}
        <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
          <div className="flex items-start gap-4">
            {Icon && (
              <div
                className="w-14 h-14 md:w-16 md:h-16 rounded-2xl flex items-center justify-center shadow-lg shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  boxShadow: `0 10px 25px rgba(${theme.primaryRgb}, 0.3)`
                }}
              >
                <Icon className="w-7 h-7 md:w-8 md:h-8 text-white" />
              </div>
            )}
            <div>
              <h1 className={`text-3xl md:text-4xl font-extrabold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {title}
              </h1>
              {subtitle && (
                <p className={`text-base md:text-lg ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 flex-wrap">
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={refreshing}
                className={`flex items-center gap-2 px-4 md:px-5 py-2.5 md:py-3 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 disabled:opacity-50 ${
                  isDark
                    ? 'bg-gray-700 text-white hover:bg-gray-600'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                }`}
              >
                <MdRefresh className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{refreshing ? 'Refreshing...' : 'Refresh'}</span>
              </button>
            )}
            {actions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                disabled={action.disabled}
                className={`flex items-center gap-2 px-4 md:px-5 py-2.5 md:py-3 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 disabled:opacity-50 ${
                  action.variant === 'primary'
                    ? 'bg-blue-500 text-white hover:bg-blue-600'
                    : action.variant === 'success'
                    ? 'bg-green-500 text-white hover:bg-green-600'
                    : action.variant === 'danger'
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : isDark
                    ? 'bg-gray-700 text-white hover:bg-gray-600'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                }`}
              >
                {action.icon}
                <span className="hidden sm:inline">{action.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Page Content */}
        {children}
      </div>
    </div>
  );
}

