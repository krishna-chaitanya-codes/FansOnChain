'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SignIn from '@/features/auth/SignIn';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPath } from '@/lib/utils/auth';

export default function SignInPage() {
  const router = useRouter();
  const { isAuthenticated, loading, user } = useAuth();

  useEffect(() => {
    // Wait for auth check to complete
    if (loading) {
      return;
    }

    // Only redirect if user is authenticated AND we have user data
    // This prevents redirect loops when token exists but API verification fails
    if (isAuthenticated && user) {
      // Redirect to appropriate dashboard based on user role
      const dashboardPath = getDashboardPath();
      router.replace(dashboardPath);
    }
  }, [router, isAuthenticated, loading, user]);

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/30 to-slate-900">
        <div className="text-white/60">Loading...</div>
      </div>
    );
  }

  // Don't render sign-in page if authenticated (will redirect)
  if (isAuthenticated) {
    return null;
  }

  return <SignIn />;
}

