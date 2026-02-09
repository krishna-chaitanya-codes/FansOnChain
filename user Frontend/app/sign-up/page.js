'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import SignUpFan from '@/features/auth/SignUpFan';
import SignUpCreator from '@/features/auth/SignUpCreator';
import Link from 'next/link';
import { isAuthenticated, getDashboardPath } from '@/lib/utils/auth';

function SignUpContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  // Get role parameter - handle both correct format and potential malformed URLs
  const role = searchParams?.get('role') || null;

  useEffect(() => {
    // Check if user is already authenticated
    if (isAuthenticated()) {
      // Redirect to appropriate dashboard based on user role
      const dashboardPath = getDashboardPath();
      router.replace(dashboardPath);
    }
  }, [router]);

  // Don't render sign-up page if authenticated (will redirect)
  if (isAuthenticated()) {
    return null;
  }

  // If role is specified, show the appropriate form
  if (role === 'fan') {
    return <SignUpFan />;
  }

  if (role === 'creator') {
    return <SignUpCreator />;
  }

  // Otherwise, show role selection
  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-[#f1f4ff] to-white px-4 py-12">
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#dbe3ff] text-lg font-semibold text-[#0f1f4b]">
              SP
            </span>
            <span className="text-lg font-semibold text-slate-900">String PayX</span>
          </Link>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900">
            Sign up for String PayX
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Choose how you want to join
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Link
            href="/sign-up?role=fan"
            className="group flex flex-col rounded-3xl border border-[#d9e1ff] bg-white p-8 shadow-[0px_18px_40px_rgba(15,15,15,0.05)] transition hover:-translate-y-2 hover:border-[#bcc8ff] hover:shadow-[0px_24px_60px_rgba(15,15,15,0.08)]"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#dbe3ff] text-2xl">
              👥
            </div>
            <h2 className="text-xl font-semibold text-slate-900">Sign up as Fan</h2>
            <p className="mt-2 text-sm text-slate-600">
              Support creators and access exclusive content
            </p>
            <span className="mt-4 text-sm font-medium text-[#123c91] group-hover:text-[#0f1f4b]">
              Sign up →
            </span>
          </Link>

          <Link
            href="/sign-up?role=creator"
            className="group flex flex-col rounded-3xl border border-[#d9e1ff] bg-white p-8 shadow-[0px_18px_40px_rgba(15,15,15,0.05)] transition hover:-translate-y-2 hover:border-[#bcc8ff] hover:shadow-[0px_24px_60px_rgba(15,15,15,0.08)]"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#dbe3ff] text-2xl">
              ✨
            </div>
            <h2 className="text-xl font-semibold text-slate-900">Sign up as Creator</h2>
            <p className="mt-2 text-sm text-slate-600">
              Monetize your content and grow your audience
            </p>
            <span className="mt-4 text-sm font-medium text-[#123c91] group-hover:text-[#0f1f4b]">
              Sign up →
            </span>
          </Link>
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-slate-600">
            Already have an account?{' '}
            <Link href="/sign-in" className="font-medium text-[#123c91] hover:text-[#0f1f4b]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-[#f1f4ff] to-white">
        <div className="text-slate-600">Loading...</div>
      </div>
    }>
      <SignUpContent />
    </Suspense>
  );
}

