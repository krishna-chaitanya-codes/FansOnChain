/**
 * Floating Debug Button
 * Shows a floating button on mobile to open the debug modal
 */

'use client';

import { useState } from 'react';
import { Bug } from 'lucide-react';
import { PhantomSessionDebugModal } from './PhantomSessionDebugModal';
import { isMobileOrTablet } from '@/lib/utils/deviceDetection';

export function PhantomSessionDebugButton() {
  const [showDebugModal, setShowDebugModal] = useState(false);

  // Only show on mobile/tablet
  if (typeof window === 'undefined' || !isMobileOrTablet()) {
    return null;
  }

  return (
    <>
      {/* Floating Debug Button */}
      <button
        onClick={() => setShowDebugModal(true)}
        className="fixed bottom-20 right-4 z-50 bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-full shadow-lg transition-all flex items-center justify-center gap-2 border-2 border-purple-400/50"
        title="Debug Phantom Session"
      >
        <Bug className="w-5 h-5" />
      </button>

      {/* Debug Modal */}
      <PhantomSessionDebugModal 
        open={showDebugModal} 
        onOpenChange={setShowDebugModal} 
      />
    </>
  );
}
