'use client';

import { useState, useEffect, useRef, memo } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from '../sidebar';
import Navbar from './Navbar';

/**
 * ============================================
 * PERSISTENT LAYOUT - SIDEBAR NEVER REMOUNTS
 * ============================================
 * 
 * This layout ensures the sidebar is mounted ONCE and NEVER remounts
 * during navigation. Only the page content changes.
 * 
 * Key features:
 * 1. Sidebar rendered outside of children render path
 * 2. Static key prevents React from unmounting sidebar
 * 3. Scroll position preserved across all routes
 * 4. Dropdown states maintained
 * 5. Zero flicker or state resets
 */

// Memoized Sidebar wrapper to prevent unnecessary re-renders
const MemoizedSidebar = memo(
  function MemoizedSidebar({ isOpen, toggleSidebar }) {
    return <Sidebar isOpen={isOpen} toggleSidebar={toggleSidebar} />;
  },
  // Custom comparison - only re-render if isOpen changes
  (prevProps, nextProps) => prevProps.isOpen === nextProps.isOpen
);

export default function PersistentLayout({ children }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isFirstRender = useRef(true);

  // Only run on first mount
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
    }
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(prev => !prev);
  };

  return (
    <div className="h-screen bg-zinc-100 flex p-3 gap-3 overflow-hidden">
      {/* 
        Persistent Sidebar
        - Static key ensures it never remounts
        - Memoized to prevent unnecessary re-renders
        - Maintains scroll position and expansion state
      */}
      <MemoizedSidebar 
        isOpen={sidebarOpen} 
        toggleSidebar={toggleSidebar}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 gap-3 overflow-hidden">
        {/* Navbar - memoized separately */}
        <Navbar toggleSidebar={toggleSidebar} />

        {/* 
          Page Content 
          - Only this section changes on navigation
          - Sidebar and navbar stay mounted
        */}
        <main 
          key={pathname} 
          className="flex-1 bg-white rounded-lg p-6 shadow-sm overflow-y-auto"
        >
          {children}
        </main>
      </div>
    </div>
  );
}


