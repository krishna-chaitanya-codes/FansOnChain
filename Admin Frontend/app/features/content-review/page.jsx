'use client';

import { useState } from 'react';
import { useTheme } from '@/app/contexts/ThemeContext';
import { 
  MdRateReview, 
  MdVisibility, 
  MdThumbUp, 
  MdThumbDown, 
  MdComment,
  MdSearch,
  MdCheckCircle,
  MdCancel,
  MdPending,
  MdArticle
} from 'react-icons/md';
import { PageTemplate } from '@/app/components/ui';

export default function ContentReviewPage() {
  const { theme } = useTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('Pending');

  // Mock data for demonstration
  const [reviews, setReviews] = useState([
    { 
      id: 1, 
      title: 'Getting Started with React', 
      author: 'John Doe', 
      status: 'Pending',
      submittedDate: '2024-01-20',
      category: 'Tutorial',
      priority: 'High',
      comments: 3
    },
    { 
      id: 2, 
      title: 'Advanced TypeScript Tips', 
      author: 'Jane Smith', 
      status: 'Pending',
      submittedDate: '2024-01-21',
      category: 'Article',
      priority: 'Medium',
      comments: 1
    },
    { 
      id: 3, 
      title: 'CSS Grid Best Practices', 
      author: 'Bob Johnson', 
      status: 'Approved',
      submittedDate: '2024-01-19',
      category: 'Guide',
      priority: 'Low',
      comments: 5
    },
    { 
      id: 4, 
      title: 'Node.js Performance Guide', 
      author: 'Alice Williams', 
      status: 'Pending',
      submittedDate: '2024-01-22',
      category: 'Tutorial',
      priority: 'High',
      comments: 2
    },
    { 
      id: 5, 
      title: 'MongoDB Query Optimization', 
      author: 'Charlie Brown', 
      status: 'Rejected',
      submittedDate: '2024-01-18',
      category: 'Guide',
      priority: 'Medium',
      comments: 4
    },
  ]);

  const filteredReviews = reviews.filter(item => {
    const matchesSearch = 
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === 'All' || item.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const handleView = (reviewId) => {
    console.log('View content:', reviewId);
    // Implement view functionality
  };

  const handleApprove = (reviewId) => {
    setReviews(reviews.map(review => 
      review.id === reviewId ? { ...review, status: 'Approved' } : review
    ));
  };

  const handleReject = (reviewId) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (reason) {
      setReviews(reviews.map(review => 
        review.id === reviewId ? { ...review, status: 'Rejected' } : review
      ));
    }
  };

  const handleComment = (reviewId) => {
    console.log('Add comment to:', reviewId);
    // Implement comment functionality
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-700';
      case 'Rejected':
        return 'bg-red-100 text-red-700';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Approved':
        return <MdCheckCircle className="w-4 h-4" />;
      case 'Rejected':
        return <MdCancel className="w-4 h-4" />;
      case 'Pending':
        return <MdPending className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High':
        return 'bg-red-100 text-red-700 border-red-300';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'Low':
        return 'bg-blue-100 text-blue-700 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  return (
    <PageTemplate
      title="Content Review"
      description="Review and approve pending content submissions"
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
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-6 border border-yellow-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-yellow-600 font-medium">Pending Review</p>
                <p className="text-3xl font-bold text-yellow-900 mt-1">
                  {reviews.filter(r => r.status === 'Pending').length}
                </p>
              </div>
              <div className="w-12 h-12 bg-yellow-500 rounded-lg flex items-center justify-center">
                <MdPending className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Approved</p>
                <p className="text-3xl font-bold text-green-900 mt-1">
                  {reviews.filter(r => r.status === 'Approved').length}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                <MdCheckCircle className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 border border-red-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-red-600 font-medium">Rejected</p>
                <p className="text-3xl font-bold text-red-900 mt-1">
                  {reviews.filter(r => r.status === 'Rejected').length}
                </p>
              </div>
              <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                <MdCancel className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Reviews</p>
                <p className="text-3xl font-bold text-blue-900 mt-1">{reviews.length}</p>
              </div>
              <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                <MdRateReview className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Content
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Author
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Priority
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Submitted
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredReviews.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white">
                          <MdArticle className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-900">{item.title}</span>
                          <div className="flex items-center gap-1 mt-1">
                            <MdComment className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-500">{item.comments} comments</span>
                          </div>
                        </div>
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
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getPriorityColor(item.priority)}`}>
                        {item.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit ${getStatusColor(item.status)}`}>
                        {getStatusIcon(item.status)}
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                      {new Date(item.submittedDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleView(item.id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View content"
                        >
                          <MdVisibility className="w-5 h-5" />
                        </button>
                        {item.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(item.id)}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Approve"
                            >
                              <MdThumbUp className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleReject(item.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Reject"
                            >
                              <MdThumbDown className="w-5 h-5" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleComment(item.id)}
                          className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                          title="Add comment"
                        >
                          <MdComment className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredReviews.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No content found for review</p>
              <p className="text-gray-400 text-sm mt-1">Try adjusting your search criteria or filters</p>
            </div>
          )}
        </div>
      </div>
    </PageTemplate>
  );
}


