'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import PersistentLayout from './PersistentLayout';

/**
 * ============================================
 * CONDITIONAL LAYOUT - PERSISTENT SIDEBAR
 * ============================================
 * 
 * This layout ensures:
 * 1. Auth page (/) → No layout
 * 2. All other pages → Persistent layout with sidebar
 * 3. Sidebar NEVER remounts during navigation
 * 4. Only page content changes, sidebar stays mounted
 * 
 * Key optimization:
 * - PersistentLayout mounted once in root
 * - Sidebar state preserved across all route changes
 * - Zero sidebar refreshes or state resets
 */

export default function ConditionalLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthPage = pathname === '/' || pathname === '/admin/login';
  
  // Check authentication only for protected routes
  useEffect(() => {
    // Skip check for auth pages
    if (isAuthPage) {
      return;
    }
    
    // Check token for all other pages
    const token = sessionStorage.getItem('token');
    
    // Redirect to login if no token (check both main and admin login)
    if (!token) {
      // If trying to access admin pages, go to admin login
      if (pathname.startsWith('/admin')) {
        router.push('/admin/login');
      } else {
      router.push('/');
      }
    }
  }, [pathname, router, isAuthPage]);
  
  // Auth pages - no layout, render immediately
  if (isAuthPage) {
    return <>{children}</>;
  }
  
  // Protected pages - use persistent layout (sidebar never remounts)
  return <PersistentLayout>{children}</PersistentLayout>;
}


