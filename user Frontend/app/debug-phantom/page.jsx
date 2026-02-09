/**
 * Debug Phantom Session Page
 * Interactive page to debug phantom_session data
 */

'use client';

import { useState, useEffect } from 'react';
import { PhantomSessionDebugModal } from '@/components/modals/PhantomSessionDebugModal';
import { Button } from '@/components/ui/button';
import { Bug, RefreshCw } from 'lucide-react';

export default function DebugPhantomPage() {
  const [showModal, setShowModal] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const refreshData = () => {
    if (typeof window === 'undefined') return;
    
    try {
      const { getSessionData } = require('@/lib/utils/phantomEncryption');
      const data = getSessionData();
      setSessionData(data);
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Failed to refresh:', error);
      setSessionData(null);
    }
  };

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 2000);
    return () => clearInterval(interval);
  }, []);

  const hasDappKeyPair = sessionData?.dappKeyPair ? true : false;
  const hasPendingConnection = sessionData?.pendingConnection === true;
  const hasPublicKey = !!sessionData?.publicKey;
  const isConnected = sessionData?.connected === true;

  return (
    <div className="min-h-screen bg-[#1a0b2e] p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-gradient-to-br from-[#1a0b2e] to-[#2d1b3d] rounded-2xl border border-purple-500/30 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Phantom Session Debug</h1>
              <p className="text-white/70 text-sm">
                Last refreshed: {lastRefresh.toLocaleTimeString()}
              </p>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={refreshData}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button
                onClick={() => setShowModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Bug className="h-4 w-4 mr-2" />
                Open Debug Modal
              </Button>
            </div>
          </div>

          {/* Status Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className={`p-4 rounded-lg border ${
              hasDappKeyPair 
                ? 'bg-green-500/10 border-green-500/30' 
                : 'bg-red-500/10 border-red-500/30'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {hasDappKeyPair ? (
                  <span className="text-green-400">✅</span>
                ) : (
                  <span className="text-red-400">❌</span>
                )}
                <span className="font-semibold text-white">dappKeyPair</span>
              </div>
              <p className="text-xs text-white/70">
                {hasDappKeyPair ? 'Found' : 'Missing'}
              </p>
            </div>

            <div className={`p-4 rounded-lg border ${
              hasPendingConnection 
                ? 'bg-yellow-500/10 border-yellow-500/30' 
                : 'bg-gray-500/10 border-gray-500/30'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {hasPendingConnection ? (
                  <span className="text-yellow-400">⚠️</span>
                ) : (
                  <span className="text-gray-400">ℹ️</span>
                )}
                <span className="font-semibold text-white">pendingConnection</span>
              </div>
              <p className="text-xs text-white/70">
                {hasPendingConnection ? 'True' : 'False'}
              </p>
            </div>

            <div className={`p-4 rounded-lg border ${
              hasPublicKey 
                ? 'bg-green-500/10 border-green-500/30' 
                : 'bg-red-500/10 border-red-500/30'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {hasPublicKey ? (
                  <span className="text-green-400">✅</span>
                ) : (
                  <span className="text-red-400">❌</span>
                )}
                <span className="font-semibold text-white">publicKey</span>
              </div>
              <p className="text-xs text-white/70 truncate">
                {hasPublicKey ? sessionData.publicKey.substring(0, 8) + '...' : 'Missing'}
              </p>
            </div>

            <div className={`p-4 rounded-lg border ${
              isConnected 
                ? 'bg-green-500/10 border-green-500/30' 
                : 'bg-red-500/10 border-red-500/30'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {isConnected ? (
                  <span className="text-green-400">✅</span>
                ) : (
                  <span className="text-red-400">❌</span>
                )}
                <span className="font-semibold text-white">connected</span>
              </div>
              <p className="text-xs text-white/70">
                {isConnected ? 'True' : 'False'}
              </p>
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-blue-500/10 rounded-lg p-4 border border-blue-500/30 mb-6">
            <h3 className="text-sm font-semibold text-blue-400 mb-2">Expected Values:</h3>
            <ul className="text-xs text-white/80 space-y-1 list-disc list-inside">
              <li><code className="bg-black/20 px-1 rounded">dappKeyPair</code> should exist with <code className="bg-black/20 px-1 rounded">publicKey</code> and <code className="bg-black/20 px-1 rounded">secretKey</code></li>
              <li><code className="bg-black/20 px-1 rounded">pendingConnection</code> should be <code className="bg-black/20 px-1 rounded">true</code> before redirecting to Phantom</li>
              <li><code className="bg-black/20 px-1 rounded">publicKey</code> (wallet) should appear after successful connection</li>
            </ul>
          </div>

          {/* Raw Data */}
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <h3 className="text-sm font-semibold text-white mb-2">Raw Session Data:</h3>
            <pre className="text-xs font-mono text-white/80 bg-black/20 p-3 rounded overflow-x-auto max-h-96 overflow-y-auto">
              {sessionData ? JSON.stringify(sessionData, null, 2) : 'null'}
            </pre>
          </div>
        </div>
      </div>

      {/* Debug Modal */}
      <PhantomSessionDebugModal 
        open={showModal} 
        onOpenChange={setShowModal} 
      />
    </div>
  );
}

