'use client';

import { MdRefresh } from 'react-icons/md';
import Link from 'next/link';

/**
 * Beautiful Admin Page Template
 * 
 * Features:
 * - Consistent page header
 * - Theme-aware
 * - Action buttons
 * - Breadcrumb support
 * - Responsive layout
 */
export default function AdminPageTemplate({
  title,
  description,
  icon: Icon,
  actions = [],
  onRefresh,
  breadcrumbs = [],
  isDarkMode = false,
  children,
  className = '',
}) {
  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      isDarkMode ? 'bg-gray-900' : 'bg-gray-50'
    } ${className}`}>
      <div className="space-y-6">
        {/* Breadcrumbs */}
        {breadcrumbs.length > 0 && (
          <nav className="flex" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-3">
              {breadcrumbs.map((crumb, index) => (
                <li key={index} className="inline-flex items-center">
                  {index > 0 && (
                    <svg
                      className={`w-6 h-6 ${isDarkMode ? 'text-gray-600' : 'text-gray-400'}`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                  {index === breadcrumbs.length - 1 ? (
                    <span
                    className={`inline-flex items-center text-sm font-medium ${
                        isDarkMode
                          ? 'text-blue-400'
                          : 'text-blue-600'
                      }`}
                    >
                      {crumb.label}
                    </span>
                  ) : (
                    <Link
                      href={crumb.href}
                      className={`inline-flex items-center text-sm font-medium ${
                        isDarkMode
                        ? 'text-gray-400 hover:text-gray-300'
                        : 'text-gray-700 hover:text-gray-900'
                    }`}
                  >
                    {crumb.label}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}

        {/* Page Header */}
        <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
          <div className="flex items-start gap-4">
            {Icon && (
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                }}
              >
                <Icon className="w-8 h-8 text-white" />
              </div>
            )}
            <div>
              <h1
                className={`text-4xl font-extrabold mb-2 ${
                  isDarkMode ? 'text-white' : 'text-gray-900'
                }`}
              >
                {title}
              </h1>
              {description && (
                <p className={`text-lg ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  {description}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            {onRefresh && (
              <button
                onClick={onRefresh}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 ${
                  isDarkMode
                    ? 'bg-gray-700 text-white hover:bg-gray-600'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                }`}
              >
                <MdRefresh className="w-5 h-5" />
                Refresh
              </button>
            )}
            {actions.map((action, index) => (
              <button
                key={index}
                onClick={action.onClick}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 ${
                  action.variant === 'primary'
                    ? 'bg-blue-500 text-white hover:bg-blue-600'
                    : action.variant === 'success'
                    ? 'bg-green-500 text-white hover:bg-green-600'
                    : action.variant === 'danger'
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : isDarkMode
                    ? 'bg-gray-700 text-white hover:bg-gray-600'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
                }`}
              >
                {action.icon}
                {action.label}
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

