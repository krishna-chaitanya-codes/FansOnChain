'use client';

import { useState } from 'react';
import { useTheme } from '@/app/contexts/ThemeContext';
import { 
  MdArticle, 
  MdVisibility, 
  MdEdit, 
  MdDelete, 
  MdAdd, 
  MdSearch,
  MdCheckCircle,
  MdPending,
  MdCancel
} from 'react-icons/md';
import { PageTemplate } from '@/app/components/ui';

export default function ContentManagementPage() {
  const { theme } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');

  // Mock data for demonstration
  const [content, setContent] = useState([
    { 
      id: 1, 
      title: 'Introduction to React Hooks', 
      author: 'John Doe', 
      status: 'Published', 
      category: 'Tutorial',
      views: 1234,
      date: '2024-01-15' 
    },
    { 
      id: 2, 
      title: 'Advanced TypeScript Patterns', 
      author: 'Jane Smith', 
      status: 'Draft', 
      category: 'Article',
      views: 0,
      date: '2024-01-20' 
    },
    { 
      id: 3, 
      title: 'Next.js Best Practices', 
      author: 'Bob Johnson', 
      status: 'Published', 
      category: 'Guide',
      views: 892,
      date: '2024-01-18' 
    },
    { 
      id: 4, 
      title: 'Building REST APIs', 
      author: 'Alice Williams', 
      status: 'Under Review', 
      category: 'Tutorial',
      views: 0,
      date: '2024-01-22' 
    },
    { 
      id: 5, 
      title: 'CSS Grid Layout Guide', 
      author: 'Charlie Brown', 
      status: 'Published', 
      category: 'Guide',
      views: 567,
      date: '2024-01-12' 
    },
  ]);

  const filteredContent = content.filter(item => {
    const matchesSearch = 
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === 'All' || item.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  // const handleView = (contentId) => {
  //   console.log('View content:', contentId);
  //   // Implement view functionality
  // };

  // const handleEdit = (contentId) => {
  //   console.log('Edit content:', contentId);
  //   // Implement edit functionality
  // };

  const handleDelete = (contentId) => {
    if (confirm('Are you sure you want to delete this content?')) {
      setContent(content.filter(item => item.id !== contentId));
    }
  };

  const handleAddContent = () => {
    console.log('Add new content');
    // Implement add content functionality
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Published':
        return <MdCheckCircle className="w-4 h-4" />;
      case 'Draft':
        return <MdEdit className="w-4 h-4" />;
      case 'Under Review':
        return <MdPending className="w-4 h-4" />;
      default:
        return <MdCancel className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Published':
        return 'bg-green-100 text-green-700';
      case 'Draft':
        return 'bg-yellow-100 text-yellow-700';
      case 'Under Review':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <PageTemplate
      title="Content Management"
      description="Manage all content, articles, and publications"
    >
      <div className="space-y-6">
        {/* Action Bar */}
        <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
          <div className="flex flex-col sm:flex-row gap-4 flex-1 w-full lg:w-auto">
            {/* Search Bar */}
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search content..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
              />
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>

            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="All">All Status</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="Under Review">Under Review</option>
            </select>
          </div>

          {/* Add Content Button */}
          <button
            onClick={handleAddContent}
            className="flex items-center gap-2 px-4 py-2.5 text-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200 whitespace-nowrap"
            style={{
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            }}
          >
            <MdAdd className="w-5 h-5" />
            Add Content
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Content</p>
                <p className="text-3xl font-bold text-blue-900 mt-1">{content.length}</p>
              </div>
              <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <MdArticle className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Published</p>
                <p className="text-3xl font-bold text-green-900 mt-1">
                  {content.filter(c => c.status === 'Published').length}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <MdCheckCircle className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-6 border border-yellow-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-yellow-600 font-medium">Drafts</p>
                <p className="text-3xl font-bold text-yellow-900 mt-1">
                  {content.filter(c => c.status === 'Draft').length}
                </p>
              </div>
              <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                <MdEdit className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Total Views</p>
                <p className="text-3xl font-bold text-purple-900 mt-1">
                  {content.reduce((sum, c) => sum + c.views, 0).toLocaleString()}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                <MdVisibility className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Content Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Author
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Views
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredContent.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white">
                          <MdArticle className="w-5 h-5" />
                        </div>
                        <span className="font-medium text-gray-900">{item.title}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                      {item.author}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit ${getStatusColor(item.status)}`}>
                        {getStatusIcon(item.status)}
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                      {item.views.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                      {new Date(item.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          // onClick={() => handleView(item.id)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="View content"
                        >
                          <MdVisibility className="w-5 h-5" />
                        </button>
                        <button
                          // onClick={() => handleEdit(item.id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit content"
                        >
                          <MdEdit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete content"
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

          {filteredContent.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No content found</p>
              <p className="text-gray-400 text-sm mt-1">Try adjusting your search criteria or filters</p>
            </div>
          )}
        </div>
      </div>
    </PageTemplate>
  );
}


