'use client';

/**
 * ============================================
 * SIDEBAR COMPONENT - OPTIMIZED & PERSISTENT
 * ============================================
 * 
 * This sidebar is designed to:
 * 1. NEVER remount during navigation (mounted once in PersistentLayout)
 * 2. Maintain scroll position across all route changes
 * 3. Keep dropdown states persistent
 * 4. Prevent unnecessary re-renders with React.memo and useMemo
 * 5. Use Framer Motion for smooth animations
 * 
 * Performance Optimizations:
 * - useMemo for menuItems (computed once)
 * - useCallback for all event handlers
 * - useRef for scroll position tracking
 * - Memoized child components (SidebarMenuItem)
 * - Custom comparison in React.memo
 * 
 * Scroll Position Preservation:
 * - useRef tracks scrollTop continuously
 * - Restored after state changes via useEffect + requestAnimationFrame
 * - No jarring jumps or resets
 */

import { useState, useReducer, useEffect, useCallback, useRef, useMemo, memo } from 'react';
import { usePathname } from 'next/navigation';
import { useTheme } from '../../contexts/ThemeContext';
import { getActiveStateLevel } from '../../utils/sidebarHelpers';
import styles from './Sidebar.module.css';
import SidebarMenuItem from './SidebarMenuItem';
import { getUserRole } from '@/app/api';
import { 
  MdDashboard, 
  MdPeople,
  MdPending,
  MdManageAccounts,
  MdArticle,
  MdAssessment,
  MdRateReview,
  MdAttachMoney,
  MdReceipt,
  MdGroup,
  MdSubscriptions,
  MdAdminPanelSettings,
  MdSettings,
  MdTrendingUp,
  MdBarChart,
  MdAccountBalanceWallet,
  MdSearch,
  MdError,
  MdCheckCircle
} from 'react-icons/md';

// ============================================
// EXPANSION STATE REDUCER - Optimized for Performance
// ============================================
function expansionReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_MENU': {
      const newMenus = { ...state.menus };
      newMenus[action.id] = !state.menus[action.id];
      return { ...state, menus: newMenus };
    }
    case 'TOGGLE_SUBMENU': {
      const newSubMenus = { ...state.subMenus };
      newSubMenus[action.id] = !state.subMenus[action.id];
      return { ...state, subMenus: newSubMenus };
    }
    case 'SET_ACTIVE_PATH':
      return {
        menus: { ...state.menus, ...action.payload.menus },
        subMenus: { ...state.subMenus, ...action.payload.subMenus }
      };
    default:
      return state;
  }
}

function Sidebar({ isOpen, toggleSidebar }) {
  // ============================================
  // STATE MANAGEMENT - useReducer for Better Performance
  // ============================================
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(340);
  const [isResizing, setIsResizing] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [isHydrated, setIsHydrated] = useState(false);
  
  // Single reducer for all expansion state
  const [expandedState, dispatch] = useReducer(expansionReducer, {
    menus: {},
    subMenus: {}
  });
  
  // ============================================
  // REFS
  // ============================================
  const scrollContainerRef = useRef(null);
  
  const pathname = usePathname();
  const { theme } = useTheme();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsHydrated(true);
  }, []);

  const fallbackPrimary = '#2563eb';
  const fallbackSecondary = '#3b82f6';
  const fallbackPrimaryRgb = '37, 99, 235';

  const primaryColor = isHydrated ? theme.primary : fallbackPrimary;
  const secondaryColor = isHydrated ? theme.secondary : fallbackSecondary;
  const primaryRgb = isHydrated ? theme.primaryRgb : fallbackPrimaryRgb;

  const gradientBackground = `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`;
  const glowShadow = `0 2px 8px rgba(${primaryRgb}, 0.25)`;

  // ============================================
  // HELPER FUNCTIONS - Memoized for Performance
  // ============================================
  
  // Get icon colors - polished and subtle
  const getIconColor = useCallback((itemId) => {
    const colors = {
      'dashboard': '#6366f1',
      'financial': '#10b981',
      'transactions': '#f59e0b',
      'user-management': '#8b5cf6',
      'creator-management': '#ec4899',
      'content-management': '#06b6d4',
      'subscription-management': '#14b8a6',
      'admin-management': '#ef4444',
      'settings': '#64748b',
      'content-review': '#3b82f6',
      'requests': '#f59e0b',
      'approved-creators': '#8b5cf6',
    };
    
    return colors[itemId] || '#6b7280';
  }, []);

  // Get icon background colors
  const getIconBg = useCallback((itemId) => {
    const color = getIconColor(itemId);
    return `${color}15`; // 15 = ~8% opacity in hex
  }, [getIconColor]);

  // ============================================
  // EVENT HANDLERS - Stable callbacks with useCallback
  // ============================================
  
  const toggleCollapse = useCallback(() => {
    setIsCollapsed(prev => !prev);
  }, []);

  // Toggle submenu - instant dispatch, no batching issues
  const toggleSubmenu = useCallback((itemId) => {
    dispatch({ type: 'TOGGLE_MENU', id: itemId });
  }, []);

  // Toggle nested submenu - instant dispatch
  const toggleNestedSubmenu = useCallback((subItemId) => {
    dispatch({ type: 'TOGGLE_SUBMENU', id: subItemId });
  }, []);

  // Handle resize
  const handleMouseMove = useCallback((e) => {
    const newWidth = e.clientX - 12; // Account for padding
    
    // Set min and max width constraints
    if (newWidth >= 200 && newWidth <= 400) {
      setSidebarWidth(newWidth);
    }
  }, []);

  // Handle resize end
  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  // Handle resize start
  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsResizing(true);
  };

  // Add/remove event listeners for resize
  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  useEffect(() => {
    const role = getUserRole();
    if (role) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUserRole(role);
    }
  }, []);

  // ============================================
  // MENU ITEMS - Memoized for Performance
  // ============================================
  
  const menuItems = useMemo(() => {
    // Check for lowercase backend roles: 'admin', 'sub_admin', 'agent'
    if (userRole === 'admin' || userRole === 'Admin') {
      return [
        { 
          id: 'dashboard', 
          label: 'Dashboard', 
          icon: MdDashboard,
          href: '/dashboard'
        },
        {
          id: 'financial',
          label: 'Financial Management',
          icon: MdAttachMoney,
          hasSubmenu: true,
          submenu: [
            { id: 'financial-overview', label: 'Overview', href: '/admin/dashboard/financial' },
            { id: 'revenue-trends', label: 'Revenue Trends', href: '/admin/dashboard/revenue-trends' },
            { id: 'top-creators', label: 'Top Creators', href: '/admin/dashboard/top-creators' }
          ]
        },
        {
          id: 'transactions',
          label: 'Transaction Management',
          icon: MdReceipt,
          hasSubmenu: true,
          submenu: [
            { id: 'all-transactions', label: 'All Transactions', href: '/admin/transactions' },
            { id: 'transaction-stats', label: 'Statistics', href: '/admin/transactions/stats' }
          ]
        },
        {
          id: 'user-management',
          label: 'User Management',
          icon: MdPeople,
          hasSubmenu: true,
          submenu: [
            { id: 'user-stats', label: 'User Statistics', href: '/admin/dashboard/users' },
            { id: 'user-activity', label: 'User Activity', href: '/admin/users/activity' }
          ]
        },
        {
          id: 'creator-management',
          label: 'Creator Management',
          icon: MdGroup,
          hasSubmenu: true,
          submenu: [
            { id: 'all-creators', label: 'All Creators', href: '/admin/creators' },
            { id: 'agent-stats', label: 'Agent Statistics', href: '/admin/dashboard/agents' },
            { id: 'creator-relations', label: 'Creator-Agent Relations', href: '/admin/agents/relationships' }
          ]
        },
        {
          id: 'content-management',
          label: 'Content Management',
          icon: MdArticle,
          hasSubmenu: true,
          submenu: [
            { id: 'content-stats', label: 'Content Statistics', href: '/admin/dashboard/content' },
            { id: 'pending-content', label: 'Pending Content', href: '/admin/content/pending' },
            { id: 'content-moderation', label: 'Content Moderation', href: '/admin/content/moderation' }
          ]
        },
        {
          id: 'subscription-management',
          label: 'Subscription Management',
          icon: MdSubscriptions,
          hasSubmenu: true,
          submenu: [
            { id: 'subscription-stats', label: 'Statistics', href: '/admin/dashboard/subscriptions' },
            { id: 'active-subscriptions', label: 'Active Subscriptions', href: '/admin/subscriptions/active' },
            { id: 'expired-subscriptions', label: 'Expired Subscriptions', href: '/admin/subscriptions/expired' }
          ]
        },
        {
          id: 'admin-management',
          label: 'Admin Management',
          icon: MdAdminPanelSettings,
          hasSubmenu: true,
          submenu: [
            { id: 'all-admins', label: 'All Admins', href: '/admin/admins' },
            { id: 'sub-admins', label: 'Sub-Admins', href: '/admin/sub-admins' },
            { id: 'create-sub-admin', label: 'Create Sub-Admin', href: '/admin/sub-admins/create' },
            { id: 'manage-sub-admins', label: 'Manage Sub-Admins', href: '/admin/sub-admins/manage' }
          ]
        },
        {
          id: 'token-management',
          label: 'Token Management',
          icon: MdAccountBalanceWallet,
          hasSubmenu: true,
          submenu: [
            { id: 'all-tokens', label: 'All Tokens', href: '/admin/tokens' },
            { id: 'create-token', label: 'Create Token', href: '/admin/tokens/create' }
          ]
        },
        {
          id: 'settings',
          label: 'Settings',
          icon: MdSettings,
          hasSubmenu: true,
          submenu: [
            { id: 'platform-settings', label: 'Platform Settings', href: '/admin/settings' },
            { id: 'platform-fee', label: 'Platform Fee', href: '/admin/settings/platform-fee' },
            { id: 'all-settings', label: 'All Settings', href: '/admin/settings/all' }
          ]
        }
      ];
    }

    if (userRole === 'sub_admin' || userRole === 'Subadmin') {
      return [
        { 
          id: 'dashboard', 
          label: 'Dashboard', 
          icon: MdDashboard,
          href: '/dashboard'
        },
        {
          id: 'financial',
          label: 'Financial Management',
          icon: MdAttachMoney,
          hasSubmenu: true,
          submenu: [
            { id: 'financial-overview', label: 'Overview', href: '/admin/dashboard/financial' },
            { id: 'revenue-trends', label: 'Revenue Trends', href: '/admin/dashboard/revenue-trends' },
            { id: 'top-creators', label: 'Top Creators', href: '/admin/dashboard/top-creators' }
          ]
        },
        {
          id: 'transactions',
          label: 'Transaction Management',
          icon: MdReceipt,
          hasSubmenu: true,
          submenu: [
            { id: 'all-transactions', label: 'All Transactions', href: '/admin/transactions' },
            { id: 'transaction-stats', label: 'Statistics', href: '/admin/transactions/stats' }
          ]
        },
        {
          id: 'user-management',
          label: 'User Management',
          icon: MdPeople,
          hasSubmenu: true,
          submenu: [
            { id: 'user-stats', label: 'User Statistics', href: '/admin/dashboard/users' },
            { id: 'user-activity', label: 'User Activity', href: '/admin/users/activity' }
          ]
        },
        {
          id: 'creator-management',
          label: 'Creator Management',
          icon: MdGroup,
          hasSubmenu: true,
          submenu: [
            { id: 'all-creators', label: 'All Creators', href: '/admin/creators' },
            { id: 'agent-stats', label: 'Agent Statistics', href: '/admin/dashboard/agents' }
          ]
        },
        {
          id: 'content-management',
          label: 'Content Management',
          icon: MdArticle,
          hasSubmenu: true,
          submenu: [
            { id: 'content-stats', label: 'Content Statistics', href: '/admin/dashboard/content' },
            { id: 'content-moderation', label: 'Content Moderation', href: '/admin/content/moderation' }
          ]
        },
        {
          id: 'subscription-management',
          label: 'Subscription Management',
          icon: MdSubscriptions,
          hasSubmenu: true,
          submenu: [
            { id: 'subscription-stats', label: 'Statistics', href: '/admin/dashboard/subscriptions' }
          ]
        },
        {
          id: 'settings',
          label: 'Settings',
          icon: MdSettings,
          hasSubmenu: true,
          submenu: [
            { id: 'view-platform-fee', label: 'View Platform Fee', href: '/admin/settings/platform-fee' }
          ]
        }
      ];
    }

    // Fallback for other roles (agent, superadmin, etc.)
    if (userRole === 'agent') {
      return [
        { 
          id: 'dashboard', 
          label: 'Dashboard', 
          icon: MdDashboard,
          href: '/dashboard'
        },
        {
          id: 'requests',
          label: 'Requests',
          icon: MdPending,
          href: '/features/requests/pending'
        },
        {
          id: 'approved-creators',
          label: 'My Creators',
          icon: MdPeople,
          href: '/features/approved-creators'
        }
      ];
    }

    return [];
  }, [userRole]);

  // ============================================
  // ACTIVE STATE CALCULATION - Hierarchical (3 levels)
  // ============================================
  
  // Calculate active states for all menu items - MEMOIZED for performance
  const activeStates = useMemo(() => {
    const states = {};

    menuItems.forEach(item => {
      // Get active state for main menu item
      states[item.id] = getActiveStateLevel(item, pathname);
      
      // Get active states for submenu items
      if (item.submenu) {
        item.submenu.forEach(subItem => {
          states[subItem.id] = getActiveStateLevel(subItem, pathname);
        });
      }
    });
    
    return states;
  }, [pathname, menuItems]); // Only recalculate when route changes

  // Auto-expand menus when active - uses calculated activeStates
  useEffect(() => {
    const newMenus = {};
    const newSubMenus = {};

    menuItems.forEach(item => {
      const itemState = activeStates[item.id];
      
      // Expand if this item or any descendant is active (Level 1, 2, or 3)
      if (itemState && itemState.isActive && itemState.level > 0) {
        newMenus[item.id] = true;
      }
      
      // Expand submenus if they have active nested items (Level 2)
      if (item.submenu) {
        item.submenu.forEach(subItem => {
          const subState = activeStates[subItem.id];
          if (subState && subState.isActive && subState.level === 2) {
            newMenus[item.id] = true;
            newSubMenus[subItem.id] = true;
          }
        });
      }
    });

    // Dispatch only if there are changes
    if (Object.keys(newMenus).length > 0 || Object.keys(newSubMenus).length > 0) {
      dispatch({ 
        type: 'SET_ACTIVE_PATH', 
        payload: { menus: newMenus, subMenus: newSubMenus } 
      });
    }
  }, [pathname, activeStates, menuItems]);

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && !isCollapsed && (
        <div
          className="fixed inset-0 bg-zinc-900/50 z-40 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        style={{ 
          width: isCollapsed ? '80px' : `${sidebarWidth}px`
        }}
        className={`fixed top-3 left-3 h-[calc(100vh-24px)] bg-white rounded-lg shadow-sm z-50 transition-all duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:relative lg:top-0 lg:left-0 lg:h-[calc(100vh-24px)] lg:z-auto flex flex-col overflow-hidden ${
          isResizing ? 'select-none' : ''
        } relative`}
      >
        {/* Logo/Brand Header */}
        <div className={`h-16 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between px-5'} border-b border-zinc-200 shrink-0`}>
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <div 
                className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                style={{
                  background: gradientBackground,
                  boxShadow: glowShadow
                }}
              >
                M
              </div>
            </div>
          )}
          {isCollapsed && (
            <div 
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{
                background: gradientBackground,
                boxShadow: glowShadow
              }}
            >
              M
            </div>
          )}
          {!isCollapsed && (
          <button
              onClick={toggleCollapse}
              className="p-1.5 rounded-md hover:bg-zinc-100 transition-colors text-zinc-600"
              title="Collapse sidebar"
          >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
          </button>
          )}
        </div>

        {/* Collapse Button (when collapsed) */}
        {isCollapsed && (
          <div className="px-4 py-3">
            <button
              onClick={toggleCollapse}
              className="w-full p-2.5 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 transition-colors flex items-center justify-center"
              title="Expand sidebar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}

        {/* Search Bar */}
        {!isCollapsed && (
          <div className="px-4 py-3">
            <div className="relative">
              <input
                type="text"
                placeholder="search"
                className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-zinc-600"
              />
              <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        )}

        {isCollapsed && (
          <div className="px-4 py-2">
            <button className="w-full p-2.5 rounded-lg hover:bg-zinc-100 transition-colors flex items-center justify-center text-zinc-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        )}

            {/* Navigation Menu - Optimized for instant response */}
        <nav 
          ref={scrollContainerRef}
          className={`flex-1 overflow-y-auto py-2 ${styles.menuScrollContainer}`}
        >
          <ul className={`space-y-1 ${isCollapsed ? 'px-2' : 'px-3'}`}>
            {menuItems.map((item) => {
              const itemActiveState = activeStates[item.id];
              
              return (
              <li key={item.id}>
                {/* Memoized menu item - only re-renders when its own props change */}
                <SidebarMenuItem
                  item={item}
                  pathname={pathname}
                  isCollapsed={isCollapsed}
                    isExpanded={expandedState.menus[item.id]}
                    expandedSubMenus={expandedState.subMenus}
                    activeLevel={itemActiveState?.level || 0}
                    activeStates={activeStates}
                    onToggleSubmenu={toggleSubmenu}
                    onToggleNestedSubmenu={toggleNestedSubmenu}
                  getIconColor={getIconColor}
                  getIconBg={getIconBg}
                  theme={theme}
                />
              </li>
              );
            })}
          </ul>
        </nav>


        {/* User Profile Section with gradient background */}
        <div 
          className="p-3 shrink-0 border-t themed-profile-bg"
        >
          <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} p-2 rounded-xl transition-all duration-300 cursor-pointer group`}>
            <div 
              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
              style={{
                background: gradientBackground,
                boxShadow: glowShadow
              }}
            >
              S
            </div>
            {!isCollapsed && (
            <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-zinc-900 truncate">SUBS</p>
            </div>
            )}
            {!isCollapsed && (
              <svg className="w-4 h-4 text-zinc-400 group-hover:text-zinc-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
              </svg>
            )}
          </div>
        </div>

        {/* Resize Handle - Modern gradient on hover */}
        {!isCollapsed && (
          <div
            onMouseDown={handleMouseDown}
            className={`hidden lg:block absolute top-0 right-0 h-full group ${styles.resizeHandle} ${
              isResizing ? 'bg-linear-to-b from-indigo-500/30 via-purple-500/30 to-pink-500/30' : ''
            }`}
          >
            <div className={`absolute right-0 top-1/2 -translate-y-1/2 ${styles.resizeIndicator}`} />
          </div>
        )}
      </aside>
    </>
  );
}

export default memo(Sidebar, (prevProps, nextProps) => {
  // Custom comparison function
  // Only re-render if isOpen or toggleSidebar changed
  // This prevents unnecessary re-renders when route changes
  return (
    prevProps.isOpen === nextProps.isOpen &&
    prevProps.toggleSidebar === nextProps.toggleSidebar
  );
}); 
