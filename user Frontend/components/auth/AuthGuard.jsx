'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { isPublicRoute, getDashboardPath } from '@/lib/utils/auth';

/**
 * AuthGuard Component
 * Protects routes that require authentication
 * Uses AuthContext for authentication state (waits for async verification)
 * Redirects to sign-in if not authenticated
 * Only allows public routes if not authenticated
 */
export default function AuthGuard({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    // Wait for auth check to complete
    if (loading) {
      return;
    }

    const isPublic = isPublicRoute(pathname);

    // If route is public (home, sign-in, sign-up), allow access
    if (isPublic) {
      return;
    }

    // If route is protected and user is not authenticated, redirect to sign-in
    if (!isAuthenticated) {
      router.replace('/sign-in');
      return;
    }
  }, [pathname, router, isAuthenticated, loading]);

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/30 to-slate-900">
        <div className="text-white/60">Loading...</div>
      </div>
    );
  }

  // If not authenticated and not on public route, don't render (redirecting)
  const isPublic = isPublicRoute(pathname);
  if (!isAuthenticated && !isPublic) {
    return null;
  }

  return <>{children}</>;
}

