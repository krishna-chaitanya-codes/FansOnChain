'use client';

import { useState, useEffect, useRef } from 'react';
import { MdNotifications, MdPerson, MdPersonAdd, MdCheckCircle } from 'react-icons/md';
import { api } from '@/app/api';
import { useRouter } from 'next/navigation';
import { getUserRole } from '@/app/api';

export default function NotificationBell() {
  const router = useRouter();
  const [showDropdown, setShowDropdown] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const dropdownRef = useRef(null);

  // Check user role on mount
  useEffect(() => {
    const role = getUserRole();
    setUserRole(role?.toLowerCase());
  }, []);

  // Fetch notifications
  const fetchNotifications = async () => {
    // Only fetch agent notifications if user is an agent or creator
    // Skip for admin/sub_admin to avoid 403 errors
    if (userRole === 'admin' || userRole === 'sub_admin') {
      // Admins don't have agent notifications
      setPendingCount(0);
      setNotifications([]);
      return;
    }

    try {
      setLoading(true);
      const data = await api.getAgentNotifications();
      const notifs = Array.isArray(data) ? data : [];
      
      // Count unread notifications
      const unreadCount = notifs.filter(n => !n.isRead).length;
      setPendingCount(unreadCount);

      // Get latest 5 notifications
      setNotifications(notifs.slice(0, 5));
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      // Gracefully handle errors without breaking the app
      setPendingCount(0);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch notifications on mount only (polling disabled)
  useEffect(() => {
    if (userRole && userRole !== 'admin' && userRole !== 'sub_admin') {
      fetchNotifications();
      // Polling disabled - notifications will only be fetched on mount
      // To refresh, user can click the notification bell or navigate to the page
    }
  }, [userRole]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showDropdown]);

  const getNotificationIcon = (notif) => {
    const iconMap = {
      'creator_signup_referral': MdPersonAdd,
      'creator_request_agent': MdPerson,
      'creator_left': MdPerson,
    };
    const IconComponent = iconMap[notif.notificationType] || MdPerson;
    return <IconComponent className="w-4 h-4" style={{ color: 'var(--theme-primary)' }} />;
  };

  const getTimeAgo = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const handleViewAll = () => {
    setShowDropdown(false);
    router.push('/features/requests/pending');
  };

  const handleNotificationClick = (notif) => {
    setShowDropdown(false);
    
    // Handle old route redirects
    if (notif.linkTo) {
      // If linkTo is the old pending creators route, redirect to new route
      if (notif.linkTo === '/agent/pending-creators' || notif.linkTo.includes('/agent/pending-creators')) {
        // Use creatorId if available, otherwise just go to pending page
        if (notif.creatorId) {
          router.push(`/features/requests/pending?creatorId=${notif.creatorId}`);
        } else {
          router.push('/features/requests/pending');
        }
      } else {
        router.push(notif.linkTo);
      }
    } else if (notif.creatorId) {
      // Redirect to pending page with specific creator filter
      router.push(`/features/requests/pending?creatorId=${notif.creatorId}`);
    } else {
      handleViewAll();
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => {
          setShowDropdown(!showDropdown);
          // Refresh notifications when opening the dropdown
          if (!showDropdown && userRole && userRole !== 'admin' && userRole !== 'sub_admin') {
            fetchNotifications();
          }
        }}
        className="relative p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors"
        aria-label="Notifications"
      >
        <MdNotifications className="w-5 h-5" />
        
        {/* Badge */}
        {pendingCount > 0 && (
          <span 
            className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shadow-md"
            style={{ 
              background: 'linear-gradient(135deg, var(--theme-primary), var(--theme-secondary))' 
            }}
          >
            {pendingCount > 9 ? '9+' : pendingCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {showDropdown && (
        <div 
          className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-zinc-200 overflow-hidden z-50"
          style={{
            maxHeight: '500px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.15)'
          }}
        >
          {/* Header */}
          <div 
            className="px-4 py-3 border-b border-zinc-200"
            style={{
              background: 'linear-gradient(135deg, rgba(var(--theme-primary-rgb), 0.08), rgba(var(--theme-primary-rgb), 0.12))'
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                <MdNotifications className="w-4 h-4" style={{ color: 'var(--theme-primary)' }} />
                Pending Approvals
              </h3>
              {pendingCount > 0 && (
                <span 
                  className="px-2 py-0.5 rounded-full text-xs font-semibold"
                  style={{
                    background: 'rgba(var(--theme-primary-rgb), 0.15)',
                    color: 'var(--theme-primary)'
                  }}
                >
                  {pendingCount} new
                </span>
              )}
            </div>
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="px-4 py-12 text-center">
                <div 
                  className="w-8 h-8 rounded-full border-2 border-dashed animate-spin mx-auto mb-2"
                  style={{ borderColor: 'rgba(var(--theme-primary-rgb), 0.35)' }}
                />
                <p className="text-xs text-zinc-500">Loading...</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <MdCheckCircle className="w-12 h-12 mx-auto mb-2 text-zinc-300" />
                <p className="text-sm font-medium text-zinc-900">All caught up!</p>
                <p className="text-xs text-zinc-500 mt-1">No pending creator requests</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <button
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`w-full px-4 py-3 border-b border-zinc-100 hover:bg-zinc-50 transition-colors text-left ${
                    !notif.isRead ? 'bg-blue-50/50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {notif.profileUrl ? (
                      <img
                        src={notif.profileUrl}
                        alt={notif.userName}
                        className="w-8 h-8 rounded-full object-cover shrink-0 mt-0.5"
                      />
                    ) : (
                      <div 
                        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          background: 'rgba(var(--theme-primary-rgb), 0.12)',
                          color: 'var(--theme-primary)'
                        }}
                      >
                        {getNotificationIcon(notif)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      {!notif.isRead && (
                        <div className="w-2 h-2 rounded-full bg-blue-500 float-right mt-1" />
                      )}
                      <p className="text-xs font-semibold text-zinc-900 mb-0.5">
                        {notif.title}
                      </p>
                      <p className="text-xs text-zinc-700 line-clamp-2">
                        {notif.message}
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-1">
                        {notif.timeAgo || getTimeAgo(notif.createdAt)}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2 border-t border-zinc-200 bg-zinc-50">
              <button
                onClick={handleViewAll}
                className="w-full text-center text-sm font-semibold py-1.5 rounded-lg hover:bg-white transition-colors"
                style={{ color: 'var(--theme-primary)' }}
              >
                View All Pending Requests ({pendingCount})
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

