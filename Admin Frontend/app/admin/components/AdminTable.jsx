'use client';

import { useState, useMemo } from 'react';
import { MdSearch, MdFileDownload, MdFilterList, MdRefresh } from 'react-icons/md';
import { exportToCSV } from '@/app/components/ExportCSV/exportUtils';
import styles from '@/app/components/ui/DataTable/TradingTable.module.css';

/**
 * Beautiful Admin Table Component with Search, Filter, and Export
 * 
 * Features:
 * - Theme-aware design
 * - Search functionality
 * - Filter dropdowns
 * - CSV/Excel export
 * - Responsive layout
 * - Hover effects
 * - Loading states
 */
export default function AdminTable({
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
  exportFileName = 'admin-data',
  
  // Actions
  actions = [],
  onRefresh,
  
  // Styling
  isDarkMode = false,
  className = '',
  
  // Loading
  loading = false,
  
  // Empty State
  emptyMessage = 'No data available',
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState({});

  // Filter and search data
  const filteredData = useMemo(() => {
    let result = data;

    // Apply search
    if (searchable && searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      result = result.filter((row) => {
        // If searchKeys provided, search only those keys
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
        result = result.filter(row => row[filterKey] === filterValue);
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
                  isDarkMode
                    ? 'bg-gray-700 border-gray-600 text-white focus:border-blue-500 focus:ring-blue-500/50'
                    : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500 focus:ring-blue-500/20'
                }`}
              />
              <MdSearch className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${
                isDarkMode ? 'text-gray-400' : 'text-gray-400'
              }`} />
            </div>
          )}

          {/* Filters */}
          {filters.map((filter) => (
            <select
              key={filter.key}
              value={activeFilters[filter.key] || 'all'}
              onChange={(e) => handleFilterChange(filter.key, e.target.value)}
              className={`px-4 py-2.5 border-2 rounded-lg focus:outline-none focus:ring-2 transition-all ${
                isDarkMode
                  ? 'bg-gray-700 border-gray-600 text-white focus:border-blue-500'
                  : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500'
              }`}
            >
              <option value="all">{filter.label}: All</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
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
                isDarkMode
                  ? 'bg-gray-700 text-white hover:bg-gray-600'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <MdRefresh className="w-5 h-5" />
              Refresh
            </button>
          )}
          
          {exportable && filteredData.length > 0 && (
            <button
              onClick={handleExport}
              className={`px-4 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all hover:scale-105 ${
                isDarkMode
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'bg-green-500 text-white hover:bg-green-600'
              }`}
            >
              <MdFileDownload className="w-5 h-5" />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className={`rounded-xl border-2 overflow-hidden shadow-lg ${
        isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <div className="overflow-x-auto">
          <table className={`w-full ${styles.tradingTable}`}>
            <thead className={isDarkMode ? 'bg-gray-700' : 'bg-gray-50'}>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${
                      isDarkMode ? 'text-gray-300' : 'text-gray-600'
                    }`}
                    style={{ width: col.width }}
                  >
                    {col.label}
                  </th>
                ))}
                {actions.length > 0 && (
                  <th className={`px-6 py-4 text-left text-xs font-bold uppercase tracking-wider ${
                    isDarkMode ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className={`divide-y ${isDarkMode ? 'divide-gray-700' : 'divide-gray-200'}`}>
              {loading ? (
                <tr>
                  <td colSpan={columns.length + (actions.length > 0 ? 1 : 0)} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                      <p className={`text-lg font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Loading...
                      </p>
                    </div>
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (actions.length > 0 ? 1 : 0)} className="px-6 py-12 text-center">
                    <p className={`text-lg font-semibold ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {emptyMessage}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredData.map((row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    className={`transition-colors ${
                      isDarkMode ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'
                    }`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-6 py-4 ${
                          isDarkMode ? 'text-gray-300' : 'text-gray-900'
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
                              className={`px-3 py-1 rounded text-xs font-bold transition-all hover:scale-105 flex items-center gap-1 ${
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

      {/* Results Count */}
      {!loading && filteredData.length > 0 && (
        <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
          Showing {filteredData.length} of {data.length} {filteredData.length === 1 ? 'result' : 'results'}
          {searchTerm && ` for "${searchTerm}"`}
        </div>
      )}
    </div>
  );
}

