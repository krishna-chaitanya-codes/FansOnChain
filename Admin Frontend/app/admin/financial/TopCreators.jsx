'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, Filter, Calendar, DollarSign, Users,
  TrendingUp, Eye, ChevronLeft, ChevronRight, Crown
} from 'lucide-react';
import { api } from '@/app/api';

const adminApi = api.admin;

const TopCreators = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creators, setCreators] = useState([]);
  const [filteredCreators, setFilteredCreators] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('earnings');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Fetch top creators
  const fetchTopCreators = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getTopCreators(100);

      const creatorsData = response.data.topCreators || [];
      setCreators(creatorsData);
      setFilteredCreators(creatorsData);
      setError(null);
    } catch (err) {
      console.error('Error fetching top creators:', err);
      setError(err.response?.data?.message || 'Failed to load creators');
      
      // Use mock data for demo
      const mockCreators = generateMockCreators();
      setCreators(mockCreators);
      setFilteredCreators(mockCreators);
      
      if (err.response?.status === 401) {
        router.push('/admin/login');
      }
    } finally {
      setLoading(false);
    }
  };

  // Generate mock creators for demo
  const generateMockCreators = () => {
    const names = ['Emma Wilson', 'Sophia Martinez', 'Olivia Johnson', 'Ava Brown', 'Isabella Davis', 'Mia Garcia', 'Charlotte Rodriguez', 'Amelia Lee', 'Harper Taylor', 'Evelyn Anderson'];
    const usernames = ['emma_w', 'sophia_m', 'olivia_j', 'ava_b', 'isabella_d', 'mia_g', 'charlotte_r', 'amelia_l', 'harper_t', 'evelyn_a'];
    
    return names.map((name, index) => ({
      id: index + 1,
      name,
      username: usernames[index],
      earnings: Math.round(50000 - (index * 4000) + Math.random() * 3000),
      subscribers: Math.round(1000 - (index * 80) + Math.random() * 100),
      avgSubValue: Math.round(15 + Math.random() * 10),
      joinedDate: new Date(2023, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28)).toISOString().split('T')[0],
      avatar: `https://ui-avatars.com/api/?name=${name.replace(' ', '+')}&background=random&size=128`
    }));
  };

  useEffect(() => {
    fetchTopCreators();
  }, []);

  // Filter and search logic
  useEffect(() => {
    let result = [...creators];

    // Search filter
    if (searchTerm) {
      result = result.filter(
        (c) =>
          c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.username?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Date filter
    const now = new Date();
    if (dateFilter === 'last30days') {
      const thirtyDaysAgo = new Date(now.setDate(now.getDate() - 30));
      result = result.filter((c) => new Date(c.joinedDate) >= thirtyDaysAgo);
    } else if (dateFilter === 'thismonth') {
      result = result.filter((c) => {
        const date = new Date(c.joinedDate);
        return date.getMonth() === new Date().getMonth();
      });
    }

    // Sort
    result.sort((a, b) => {
      const aVal = a[sortBy] || 0;
      const bVal = b[sortBy] || 0;
      return sortOrder === 'desc' ? bVal - aVal : aVal - bVal;
    });

    setFilteredCreators(result);
    setCurrentPage(1);
  }, [searchTerm, dateFilter, sortBy, sortOrder, creators]);

  // Pagination
  const totalPages = Math.ceil(filteredCreators.length / itemsPerPage);
  const paginatedCreators = filteredCreators.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Handle row click
  const handleRowClick = (creatorId) => {
    router.push(`/admin/users/${creatorId}`);
  };

  // Handle sort
  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-12 bg-gray-300 rounded w-96 mb-8"></div>
            <div className="h-16 bg-gray-300 rounded-2xl mb-6"></div>
            <div className="space-y-4">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="h-20 bg-gray-300 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-black text-gray-900 mb-2 flex items-center gap-3">
            <Crown className="w-10 h-10 text-yellow-500" />
            Top Creators Leaderboard
          </h1>
          <p className="text-gray-600">Ranked by total earnings - the money makers</p>
        </div>

        {/* Filters Bar */}
        <div className="bg-white rounded-3xl p-6 shadow-xl border-2 border-gray-100 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or username..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-all font-semibold"
              />
            </div>

            {/* Date Filter */}
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-all font-semibold cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="last30days">Last 30 Days</option>
              <option value="thismonth">This Month</option>
            </select>

            {/* Sort By */}
            <select
              value={sortBy}
              onChange={(e) => handleSort(e.target.value)}
              className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-all font-semibold cursor-pointer"
            >
              <option value="earnings">Sort by Earnings</option>
              <option value="subscribers">Sort by Subscribers</option>
              <option value="avgSubValue">Sort by Avg Sub Value</option>
            </select>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-3">
              <Users className="w-6 h-6 text-white" />
              <p className="text-white/90 text-sm font-bold">Total Creators</p>
            </div>
            <p className="text-4xl font-black text-white">{filteredCreators.length}</p>
          </div>

          <div className="bg-gradient-to-br from-green-600 to-green-700 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-3">
              <DollarSign className="w-6 h-6 text-white" />
              <p className="text-white/90 text-sm font-bold">Total Earnings</p>
            </div>
            <p className="text-4xl font-black text-white">
              ${filteredCreators.reduce((sum, c) => sum + (c.earnings || 0), 0).toLocaleString()}
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-3 mb-3">
              <TrendingUp className="w-6 h-6 text-white" />
              <p className="text-white/90 text-sm font-bold">Avg Earnings</p>
            </div>
            <p className="text-4xl font-black text-white">
              ${Math.round(filteredCreators.reduce((sum, c) => sum + (c.earnings || 0), 0) / filteredCreators.length || 0).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-3xl shadow-2xl border-2 border-gray-100 overflow-hidden">
          {/* Table Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4">
            <h3 className="text-xl font-black text-white flex items-center gap-2">
              <Crown className="w-6 h-6" />
              Rankings
            </h3>
          </div>

          {/* Table Content */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-700 uppercase tracking-wider">Rank</th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-700 uppercase tracking-wider">Creator</th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-700 uppercase tracking-wider cursor-pointer hover:text-blue-600" onClick={() => handleSort('earnings')}>
                    Total Earnings {sortBy === 'earnings' && (sortOrder === 'desc' ? '↓' : '↑')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-700 uppercase tracking-wider cursor-pointer hover:text-blue-600" onClick={() => handleSort('subscribers')}>
                    Subscribers {sortBy === 'subscribers' && (sortOrder === 'desc' ? '↓' : '↑')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-700 uppercase tracking-wider cursor-pointer hover:text-blue-600" onClick={() => handleSort('avgSubValue')}>
                    Avg Sub Value {sortBy === 'avgSubValue' && (sortOrder === 'desc' ? '↓' : '↑')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-700 uppercase tracking-wider">Joined Date</th>
                  <th className="px-6 py-4 text-center text-xs font-black text-gray-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedCreators.map((creator, index) => {
                  const globalRank = (currentPage - 1) * itemsPerPage + index + 1;
                  return (
                    <tr
                      key={creator.id}
                      className="hover:bg-blue-50 transition-all duration-200 cursor-pointer group"
                      onClick={() => handleRowClick(creator.id)}
                    >
                      {/* Rank */}
                      <td className="px-6 py-4">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center font-black text-sm"
                          style={{
                            background: globalRank === 1
                              ? 'linear-gradient(135deg, #fbbf24, #f59e0b)'
                              : globalRank === 2
                              ? 'linear-gradient(135deg, #94a3b8, #64748b)'
                              : globalRank === 3
                              ? 'linear-gradient(135deg, #cd7f32, #b45309)'
                              : 'linear-gradient(135deg, #e5e7eb, #d1d5db)',
                            color: globalRank <= 3 ? '#ffffff' : '#4b5563',
                            boxShadow: globalRank <= 3 ? '0 4px 12px rgba(0,0,0,0.2)' : 'none'
                          }}
                        >
                          {globalRank}
                        </div>
                      </td>

                      {/* Creator Info */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={creator.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(creator.name || 'User')}&background=random`}
                            alt={creator.name}
                            className="w-12 h-12 rounded-full border-2 border-blue-200 group-hover:border-blue-500 transition-all"
                          />
                          <div>
                            <p className="font-bold text-gray-900">{creator.name || 'Unknown'}</p>
                            <p className="text-sm text-gray-500">@{creator.username || 'username'}</p>
                          </div>
                        </div>
                      </td>

                      {/* Earnings */}
                      <td className="px-6 py-4">
                        <p className="text-xl font-black text-green-600">
                          ${(creator.earnings || 0).toLocaleString()}
                        </p>
                      </td>

                      {/* Subscribers */}
                      <td className="px-6 py-4">
                        <p className="font-bold text-gray-900">
                          {(creator.subscribers || 0).toLocaleString()}
                        </p>
                      </td>

                      {/* Avg Sub Value */}
                      <td className="px-6 py-4">
                        <p className="font-bold text-blue-600">
                          ${(creator.avgSubValue || 0).toFixed(2)}
                        </p>
                      </td>

                      {/* Joined Date */}
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-600">
                          {creator.joinedDate ? new Date(creator.joinedDate).toLocaleDateString() : 'N/A'}
                        </p>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRowClick(creator.id);
                          }}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2 mx-auto"
                        >
                          <Eye className="w-4 h-4" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-t-2 border-gray-200">
            <p className="text-sm text-gray-600">
              Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredCreators.length)} of {filteredCreators.length} creators
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-white border-2 border-gray-300 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-all flex items-center gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <div className="flex items-center gap-2">
                {[...Array(totalPages)].slice(Math.max(0, currentPage - 3), Math.min(totalPages, currentPage + 2)).map((_, i) => {
                  const pageNum = Math.max(0, currentPage - 3) + i + 1;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-10 h-10 rounded-lg font-bold transition-all ${
                        currentPage === pageNum
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border-2 border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-white border-2 border-gray-300 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-all flex items-center gap-2"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filteredCreators.length === 0 && !loading && (
          <div className="bg-white rounded-3xl p-12 shadow-xl text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">No Creators Found</h3>
            <p className="text-gray-600">Try adjusting your search or filters</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TopCreators;

