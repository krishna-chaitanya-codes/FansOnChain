'use client';

import { useState, useEffect } from 'react';
import { useTheme } from '@/app/contexts/ThemeContext';
import { MdPerson, MdEmail, MdPhone, MdEdit, MdDelete, MdAdd, MdSearch, MdPeople } from 'react-icons/md';
import { PageTemplate } from '@/app/components/ui';
import { api } from '@/app/api';

export default function UserManagementPage() {
  const { theme } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [topCreators, setTopCreators] = useState([]);
  const [agentStats, setAgentStats] = useState({});

  // Mock data for demonstration
  const [users, setUsers] = useState([
    { id: 1, name: 'John Doe', email: 'john@example.com', role: 'Subadmin', phone: '+1234567890', status: 'Active' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: 'User', phone: '+1234567891', status: 'Active' },
    { id: 3, name: 'Bob Johnson', email: 'bob@example.com', role: 'User', phone: '+1234567892', status: 'Inactive' },
    { id: 4, name: 'Alice Williams', email: 'alice@example.com', role: 'Subadmin', phone: '+1234567893', status: 'Active' },
    { id: 5, name: 'Charlie Brown', email: 'charlie@example.com', role: 'User', phone: '+1234567894', status: 'Active' },
  ]);

  // Fetch top performers data
  useEffect(() => {
    const fetchTopPerformers = async () => {
      try {
        const [creatorsData, dashboardData] = await Promise.all([
          api.admin.getTopCreators(10),
          api.admin.getDashboard()
        ]);

        if (creatorsData) {
          setTopCreators(Array.isArray(creatorsData) ? creatorsData : []);
        }

        if (dashboardData && dashboardData.agentStats) {
          setAgentStats(dashboardData.agentStats);
        }
      } catch (error) {
        console.error('Error fetching top performers:', error);
      }
    };

    fetchTopPerformers();
  }, []);

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (userId) => {

    // Implement edit functionality
  };

  const handleDelete = (userId) => {
    if (confirm('Are you sure you want to delete this user?')) {
      setUsers(users.filter(user => user.id !== userId));
    }
  };

  const handleAddUser = () => {
    console.log('Add new user');
    // Implement add user functionality
  };

  return (
    <PageTemplate
      title="User Management"
      description="Manage all users, roles, and permissions"
    >
      <div className="space-y-6">
        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            />
            <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          </div>

          {/* Add User Button */}
          <button
            onClick={handleAddUser}
            className="flex items-center gap-2 px-4 py-2.5 text-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
            style={{
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            }}
          >
            <MdAdd className="w-5 h-5" />
            Add User
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Users</p>
                <p className="text-3xl font-bold text-blue-900 mt-1">{users.length}</p>
              </div>
              <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <MdPerson className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Active Users</p>
                <p className="text-3xl font-bold text-green-900 mt-1">
                  {users.filter(u => u.status === 'Active').length}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <MdPerson className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Subadmins</p>
                <p className="text-3xl font-bold text-purple-900 mt-1">
                  {users.filter(u => u.role === 'Subadmin').length}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                <MdPerson className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Phone
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                          {user.name.charAt(0)}
                        </div>
                        <span className="font-medium text-gray-900">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MdEmail className="w-4 h-4 text-gray-400" />
                        {user.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MdPhone className="w-4 h-4 text-gray-400" />
                        {user.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          user.role === 'Subadmin'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          user.status === 'Active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(user.id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit user"
                        >
                          <MdEdit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(user.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete user"
                        >
                          <MdDelete className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredUsers.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No users found</p>
              <p className="text-gray-400 text-sm mt-1">Try adjusting your search criteria</p>
            </div>
          )}
        </div>

        {/* Top Performers Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          {/* Top Creators by Earnings */}
          <div 
            className="group/table rounded-3xl border-2 overflow-hidden transition-all duration-400 hover:shadow-2xl"
            style={{
              background: 'linear-gradient(to bottom right, #ffffff, #fafafa)',
              borderColor: '#10b98135',
              boxShadow: '0 15px 45px #10b98120, inset 0 1px 0 rgba(255,255,255,0.95)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = '0 25px 60px #10b98135';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = '0 15px 45px #10b98120, inset 0 1px 0 rgba(255,255,255,0.95)';
            }}
          >
            <div 
              className="px-7 py-5 border-b-2"
              style={{
                background: 'linear-gradient(135deg, #d1fae5 0%, #ecfdf5 50%, transparent 100%)',
                borderColor: '#10b98125'
              }}
            >
              <h3 className="text-xl font-black text-gray-900 flex items-center gap-3">
                <span className="text-3xl">🏆</span>
                <span>Top Creators by Earnings</span>
              </h3>
            </div>
            <div className="p-5 max-h-96 overflow-y-auto">
              {topCreators.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-400 text-sm">No creator data available yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {topCreators.slice(0, 10).map((creator, index) => (
                    <div 
                      key={index}
                      className="group/item relative rounded-xl p-4 transition-all duration-300 cursor-pointer overflow-hidden"
                      style={{
                        background: index < 3 
                          ? ['linear-gradient(135deg, #fef3c7, #fffbeb)', 'linear-gradient(135deg, #e0e7ff, #eff6ff)', 'linear-gradient(135deg, #f3e8ff, #faf5ff)'][index]
                          : 'linear-gradient(135deg, #f9fafb, #ffffff)',
                        border: `2px solid ${index < 3 ? ['#fbbf24', '#94a3b8', '#cd7f32'][index] + '30' : 'transparent'}`
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateX(8px) scale(1.02)';
                        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateX(0) scale(1)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover/item:translate-x-full transition-transform duration-1000" />
                      
                      <div className="relative z-10 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div
                            className="w-11 h-11 rounded-full flex items-center justify-center font-black text-base shadow-xl transition-all duration-400 group-hover/item:scale-125 group-hover/item:rotate-12"
                            style={{
                              background: index === 0 ? 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)' : 
                                         index === 1 ? 'linear-gradient(135deg, #94a3b8 0%, #64748b 100%)' : 
                                         index === 2 ? 'linear-gradient(135deg, #cd7f32 0%, #b45309 100%)' : 
                                         'linear-gradient(135deg, #e5e7eb 0%, #d1d5db 100%)',
                              color: '#ffffff',
                              boxShadow: index < 3 ? `0 8px 20px ${['#fbbf24', '#94a3b8', '#cd7f32'][index]}50` : '0 4px 12px rgba(0,0,0,0.15)'
                            }}
                          >
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-extrabold text-gray-900 text-base">{creator.name || 'Unknown'}</p>
                            <p className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                              <MdPeople className="w-3 h-3" />
                              {creator.subscribers || 0} subscribers
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-black text-green-600">
                            ${(creator.earnings || 0).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Top Agents by Creators */}
          <div 
            className="group/table rounded-3xl border-2 overflow-hidden transition-all duration-400 hover:shadow-2xl"
            style={{
              background: 'linear-gradient(to bottom right, #ffffff, #fafafa)',
              borderColor: `${theme.primary}35`,
              boxShadow: `0 15px 45px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.15)` : 'rgba(59, 130, 246, 0.15)'}, inset 0 1px 0 rgba(255,255,255,0.95)`
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = `0 25px 60px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.25)` : 'rgba(59, 130, 246, 0.25)'}`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = `0 15px 45px ${theme.primaryRgb ? `rgba(${theme.primaryRgb}, 0.15)` : 'rgba(59, 130, 246, 0.15)'}, inset 0 1px 0 rgba(255,255,255,0.95)`;
            }}
          >
            <div 
              className="px-7 py-5 border-b-2"
              style={{ 
                background: `linear-gradient(135deg, ${theme.primary}12 0%, ${theme.secondary}08 50%, transparent 100%)`,
                borderColor: `${theme.primary}20`
              }}
            >
              <h3 className="text-xl font-black text-gray-900 flex items-center gap-3">
                <span className="text-3xl">🎖️</span>
                <span>Top Agents by Creators</span>
              </h3>
            </div>
            <div className="p-5 max-h-96 overflow-y-auto">
              {(agentStats.topAgentsByCreators || []).length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-400 text-sm">No agent data available yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {(agentStats.topAgentsByCreators || []).slice(0, 10).map((agent, index) => (
                    <div 
                      key={index}
                      className="group/item relative rounded-xl p-4 transition-all duration-300 cursor-pointer overflow-hidden"
                      style={{
                        background: index < 3 
                          ? ['linear-gradient(135deg, #fef3c7, #fffbeb)', 'linear-gradient(135deg, #e0e7ff, #eff6ff)', 'linear-gradient(135deg, #f3e8ff, #faf5ff)'][index]
                          : 'linear-gradient(135deg, #f9fafb, #ffffff)',
                        border: `2px solid ${index < 3 ? ['#fbbf24', '#94a3b8', '#cd7f32'][index] + '30' : 'transparent'}`
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateX(8px) scale(1.02)';
                        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.12)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateX(0) scale(1)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover/item:translate-x-full transition-transform duration-1000" />
                      
                      <div className="relative z-10 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div
                            className="w-11 h-11 rounded-full flex items-center justify-center font-black text-base shadow-xl transition-all duration-400 group-hover/item:scale-125 group-hover/item:rotate-12"
                            style={{
                              background: index === 0 ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : 
                                         index === 1 ? 'linear-gradient(135deg, #94a3b8, #64748b)' : 
                                         index === 2 ? 'linear-gradient(135deg, #cd7f32, #b45309)' : 
                                         'linear-gradient(135deg, #e5e7eb, #d1d5db)',
                              color: '#ffffff',
                              boxShadow: index < 3 ? `0 8px 20px ${['#fbbf24', '#94a3b8', '#cd7f32'][index]}50` : '0 4px 12px rgba(0,0,0,0.15)'
                            }}
                          >
                            {index + 1}
                          </div>
                          <p className="font-extrabold text-gray-900 text-base">{agent.agentName || 'Unknown'}</p>
                        </div>
                        <div 
                          className="px-4 py-2 rounded-xl font-black text-xl transition-all duration-300 group-hover/item:scale-110"
                          style={{
                            background: `linear-gradient(135deg, ${theme.primary}15, ${theme.secondary}10)`,
                            color: theme.primary
                          }}
                        >
                          {agent.creatorCount || 0}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageTemplate>
  );
}


