'use client';

import { useState, useMemo } from 'react';
import { useTheme } from '@/app/contexts/ThemeContext';
import { MdSearch, MdFileDownload, MdFilterList, MdRefresh } from 'react-icons/md';
import { exportToCSV } from '@/app/components/ExportCSV/exportUtils';
import styles from '@/app/components/ui/DataTable/TradingTable.module.css';

/**
 * 🎨 SHARED DATA TABLE COMPONENT
 * 
 * Beautiful, theme-aware table with search, filters, and CSV export
 * Used across @features and @admin for consistent UI
 * 
 * Features:
 * ✅ Dynamic theme switching (dark/light)
 * ✅ Search with custom keys
 * ✅ Multiple filters
 * ✅ CSV/Excel export
 * ✅ Custom row actions
 * ✅ Pagination support
 * ✅ Loading states
 * ✅ Responsive design
 * ✅ Hover effects
 */
export default function DataTable({
  // Data
  data = [],
  columns = [],
  
  // Search & Filter
  searchable = true,
  searchPlaceholder = 'Search...',
  searchKeys = [],
  filters = [],
  
  // Export
  exportable = true,
  exportFileName = 'data-export',
  
  // Actions
  actions = [],
  onRefresh,
  
  // Pagination
  pagination,
  currentPage,
  totalPages,
  onPageChange,
  
  // Styling
  className = '',
  
  // Loading
  loading = false,
  
  // Empty State
  emptyMessage = 'No data available',
}) {
  const { theme } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState({});

  const isDark = theme.name === 'darkBlue' || theme.name === 'dark';

  // Filter and search data
  const filteredData = useMemo(() => {
    let result = data;

    // Apply search
    if (searchable && searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      result = result.filter((row) => {
        const keysToSearch = searchKeys.length > 0 ? searchKeys : columns.map(col => col.key);
        
        return keysToSearch.some(key => {
          const value = row[key];
          if (value === null || value === undefined) return false;
          return String(value).toLowerCase().includes(query);
        });
      });
    }

    // Apply filters
    Object.entries(activeFilters).forEach(([filterKey, filterValue]) => {
      if (filterValue && filterValue !== 'all') {
        result = result.filter(row => {
          const rowValue = row[filterKey];
          // Handle boolean filters
          if (typeof filterValue === 'boolean') {
            return rowValue === filterValue;
          }
          return rowValue === filterValue;
        });
      }
    });

    return result;
  }, [data, searchTerm, activeFilters, searchable, searchKeys, columns]);

  // Handle CSV export
  const handleExport = () => {
    exportToCSV(
      filteredData,
      columns.map(col => ({ key: col.key, label: col.label })),
      exportFileName
    );
  };

  // Handle filter change
  const handleFilterChange = (filterKey, value) => {
    setActiveFilters(prev => ({ ...prev, [filterKey]: value }));
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Action Bar */}
      <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
        <div className="flex flex-col sm:flex-row gap-4 flex-1 w-full lg:w-auto">
          {/* Search Bar */}
          {searchable && (
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full pl-10 pr-4 py-2.5 border-2 rounded-lg focus:outline-none focus:ring-2 transition-all ${
                  isDark
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/50'
                    : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500/20'
                }`}
                style={{
                  boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 2px 4px rgba(0,0,0,0.05)'
                }}
              />
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            </div>
          )}

          {/* Filters */}
          {filters.map((filter) => (
            <select
              key={filter.key}
              value={activeFilters[filter.key] !== undefined ? String(activeFilters[filter.key]) : 'all'}
              onChange={(e) => {
                const value = e.target.value;
                // Convert back to boolean if needed
                if (value === 'true') handleFilterChange(filter.key, true);
                else if (value === 'false') handleFilterChange(filter.key, false);
                else handleFilterChange(filter.key, value);
              }}
              className={`px-4 py-2.5 border-2 rounded-lg focus:outline-none focus:ring-2 transition-all font-medium ${
                isDark
                  ? 'bg-gray-700 border-gray-600 text-white focus:border-blue-500'
                  : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500'
              }`}
              style={{
                boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 2px 4px rgba(0,0,0,0.05)'
              }}
            >
              <option value="all">{filter.label}: All</option>
              {filter.options.map((option) => (
                <option key={String(option.value)} value={String(option.value)}>
                  {option.label}
                </option>
              ))}
            </select>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          {onRefresh && (
            <button
              onClick={onRefresh}
              className={`px-4 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all hover:scale-105 ${
                isDark
                  ? 'bg-gray-700 text-white hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              style={{
                boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              <MdRefresh className="w-5 h-5" />
              Refresh
            </button>
          )}
          
          {exportable && filteredData.length > 0 && (
            <button
              onClick={handleExport}
              className="px-4 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all hover:scale-105 bg-green-500 text-white hover:bg-green-600"
              style={{
                boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)'
              }}
            >
              <MdFileDownload className="w-5 h-5" />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div
        className={`rounded-xl border-2 overflow-hidden ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}
        style={{
          boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.4)' : '0 4px 12px rgba(0,0,0,0.1)'
        }}
      >
        <div className="overflow-x-auto">
          <table className={`w-full ${styles.tradingTable}`}>
            <thead className={isDark ? 'bg-gray-700' : 'bg-gray-50'}>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${
                      isDark ? 'text-gray-300' : 'text-gray-600'
                    }`}
                    style={{ width: col.width }}
                  >
                    {col.label}
                  </th>
                ))}
                {actions.length > 0 && (
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${
                    isDark ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {loading ? (
                <tr>
                  <td colSpan={columns.length + (actions.length > 0 ? 1 : 0)} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                      <p className={`text-lg font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Loading...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (actions.length > 0 ? 1 : 0)} className="px-6 py-12 text-center">
                    <p className={`text-lg font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {emptyMessage}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredData.map((row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    className={`transition-all ${
                      isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'
                    }`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-6 py-4 ${
                          isDark ? 'text-gray-300' : 'text-gray-900'
                        }`}
                      >
                        {col.render ? col.render(row[col.key], row) : row[col.key]}
                      </td>
                    ))}
                    {actions.length > 0 && (
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {actions.map((action, actionIndex) => (
                            <button
                              key={actionIndex}
                              onClick={() => action.onClick(row)}
                              disabled={action.disabled && action.disabled(row)}
                              className={`px-3 py-1 rounded text-xs font-bold transition-all hover:scale-105 flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed ${
                                action.variant === 'danger'
                                  ? 'bg-red-500 hover:bg-red-600 text-white'
                                  : action.variant === 'success'
                                  ? 'bg-green-500 hover:bg-green-600 text-white'
                                  : action.variant === 'warning'
                                  ? 'bg-yellow-500 hover:bg-yellow-600 text-white'
                                  : 'bg-blue-500 hover:bg-blue-600 text-white'
                              }`}
                            >
                              {action.icon}
                              {action.label}
                            </button>
                          ))}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Results Count & Pagination */}
      <div className="flex justify-between items-center">
        {!loading && filteredData.length > 0 && (
          <div className={`text-sm font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
            Showing {filteredData.length} of {data.length} {filteredData.length === 1 ? 'result' : 'results'}
            {searchTerm && ` for "${searchTerm}"`}
          </div>
        )}
        
        {pagination && totalPages > 1 && (
          <div className="flex gap-2">
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className={`px-4 py-2 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                isDark
                  ? 'bg-gray-700 text-white hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Previous
            </button>
            <span className={`px-4 py-2 font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className={`px-4 py-2 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                isDark
                  ? 'bg-gray-700 text-white hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

