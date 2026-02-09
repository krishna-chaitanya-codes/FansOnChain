'use client';

import { useEffect, useState } from 'react';

/**
 * SessionInvalidatedModal Component
 * Shows a modal when session is invalidated by another device
 * Listens for 'session-invalidated' custom event
 */
export function SessionInvalidatedModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState(null);

  useEffect(() => {
    const handleSessionInvalidated = (event) => {
      // Don't show modal if we're on login page or if message indicates login error
      const isOnLoginPage = window.location.pathname.includes('/sign-in') || 
                           window.location.pathname.includes('/login');
      const isLoginError = event.detail?.message?.toLowerCase().includes('invalid email') ||
                          event.detail?.message?.toLowerCase().includes('invalid password') ||
                          event.detail?.message?.toLowerCase().includes('wrong password');
      
      // Only show modal for actual session invalidation, not login errors
      if (!isOnLoginPage && !isLoginError) {
        setData(event.detail);
        setIsOpen(true);
      }
    };

    window.addEventListener('session-invalidated', handleSessionInvalidated);

    return () => {
      window.removeEventListener('session-invalidated', handleSessionInvalidated);
    };
  }, []);

  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
        <div className="flex items-center mb-4">
          <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="ml-3 text-lg font-semibold text-gray-900">
            Session Invalidated
          </h3>
        </div>
        
        <p className="text-gray-700 mb-4">
          {data.message}
        </p>
        
        {data.deviceName && (
          <div className="bg-gray-50 rounded p-3 mb-4">
            <p className="text-sm text-gray-600">
              <strong>Device:</strong> {data.deviceName}
            </p>
          </div>
        )}
        
        <div className="flex justify-end">
          <button
            onClick={() => {
              setIsOpen(false);
              window.location.href = '/sign-in';
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    </div>
  );
}

