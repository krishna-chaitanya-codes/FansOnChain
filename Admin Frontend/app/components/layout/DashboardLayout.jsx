'use client';

import { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from '../sidebar';
import Navbar from './Navbar';

// Persistent state stored outside component to survive remounts
let persistentSidebarState = {
  isOpen: false,
  scrollPosition: 0,
  expandedMenus: {}
};

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(persistentSidebarState.isOpen);
  const layoutRef = useRef(null);
  const previousPathname = useRef(pathname);

  // Save sidebar state to persistent storage
  useEffect(() => {
    persistentSidebarState.isOpen = sidebarOpen;
  }, [sidebarOpen]);

  // Prevent sidebar from remounting on route change
  useEffect(() => {
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      // Don't reset sidebar state on route change
    }
  }, [pathname]);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div ref={layoutRef} className="h-screen bg-zinc-100 flex p-3 gap-3 overflow-hidden">
      {/* Persistent Sidebar - mounted once, never unmounts */}
      <Sidebar 
        isOpen={sidebarOpen} 
        toggleSidebar={toggleSidebar}
        key="persistent-sidebar" // Static key prevents remounting
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 gap-3 overflow-hidden">
        {/* Navbar */}
        <Navbar toggleSidebar={toggleSidebar} />

        {/* Page Content - only this changes on navigation */}
        <main className="flex-1 bg-white rounded-lg p-6 shadow-sm overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

