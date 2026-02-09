/**
 * Phantom Session Debug Modal
 * Shows phantom_session data from sessionStorage for mobile debugging
 */

'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Copy, RefreshCw, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getSessionData } from '@/lib/utils/phantomEncryption';

export function PhantomSessionDebugModal({ open, onOpenChange }) {
  const [sessionData, setSessionData] = useState(null);
  const [rawSessionStorage, setRawSessionStorage] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const refreshData = () => {
    try {
      // Get parsed session data
      const parsed = getSessionData();
      setSessionData(parsed);

      // Get raw sessionStorage string
      if (typeof window !== 'undefined') {
        const raw = sessionStorage.getItem('phantom_session');
        setRawSessionStorage(raw);
      }

      setLastRefresh(new Date());
      toast.success('Session data refreshed');
    } catch (error) {
      console.error('Failed to refresh session data:', error);
      toast.error('Failed to refresh data');
    }
  };

  useEffect(() => {
    if (open) {
      refreshData();
      // Auto-refresh every 2 seconds when modal is open
      const interval = setInterval(refreshData, 2000);
      return () => clearInterval(interval);
    }
  }, [open]);

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const formatJSON = (obj) => {
    if (!obj) return 'null';
    try {
      return JSON.stringify(obj, null, 2);
    } catch {
      return String(obj);
    }
  };

  const hasDappKeyPair = sessionData?.dappKeyPair ? true : false;
  const hasPendingConnection = sessionData?.pendingConnection === true;
  const hasPublicKey = !!sessionData?.publicKey;
  const isConnected = sessionData?.connected === true;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-gradient-to-br from-slate-900/95 via-purple-900/30 to-slate-900/95 backdrop-blur-xl border border-purple-500/20 shadow-2xl shadow-purple-500/20 rounded-2xl max-w-2xl w-full p-0 text-white sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="relative p-6 border-b border-purple-500/20 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold text-white">
              Phantom Session Debug
            </DialogTitle>
            <button
              onClick={() => onOpenChange(false)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 text-white/70" />
            </button>
          </div>
          <p className="text-sm text-[#D8B4FE] mt-2">
            Last refreshed: {lastRefresh.toLocaleTimeString()}
          </p>
        </DialogHeader>

        <div className="p-6 space-y-4">
          {/* Status Indicators */}
          <div className="grid grid-cols-2 gap-3">
            <div className={`p-3 rounded-lg border ${
              hasDappKeyPair 
                ? 'bg-green-500/10 border-green-500/30' 
                : 'bg-red-500/10 border-red-500/30'
            }`}>
              <div className="flex items-center gap-2">
                {hasDappKeyPair ? (
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-400" />
                )}
                <span className="text-sm font-semibold">dappKeyPair</span>
              </div>
              <p className="text-xs text-white/70 mt-1">
                {hasDappKeyPair ? 'Present' : 'Missing'}
              </p>
            </div>

            <div className={`p-3 rounded-lg border ${
              hasPendingConnection 
                ? 'bg-yellow-500/10 border-yellow-500/30' 
                : 'bg-gray-500/10 border-gray-500/30'
            }`}>
              <div className="flex items-center gap-2">
                {hasPendingConnection ? (
                  <AlertCircle className="h-4 w-4 text-yellow-400" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-gray-400" />
                )}
                <span className="text-sm font-semibold">pendingConnection</span>
              </div>
              <p className="text-xs text-white/70 mt-1">
                {hasPendingConnection ? 'True' : 'False'}
              </p>
            </div>

            <div className={`p-3 rounded-lg border ${
              hasPublicKey 
                ? 'bg-green-500/10 border-green-500/30' 
                : 'bg-red-500/10 border-red-500/30'
            }`}>
              <div className="flex items-center gap-2">
                {hasPublicKey ? (
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-400" />
                )}
                <span className="text-sm font-semibold">publicKey</span>
              </div>
              <p className="text-xs text-white/70 mt-1 truncate">
                {hasPublicKey ? sessionData.publicKey.substring(0, 8) + '...' : 'Missing'}
              </p>
            </div>

            <div className={`p-3 rounded-lg border ${
              isConnected 
                ? 'bg-green-500/10 border-green-500/30' 
                : 'bg-red-500/10 border-red-500/30'
            }`}>
              <div className="flex items-center gap-2">
                {isConnected ? (
                  <CheckCircle2 className="h-4 w-4 text-green-400" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-400" />
                )}
                <span className="text-sm font-semibold">connected</span>
              </div>
              <p className="text-xs text-white/70 mt-1">
                {isConnected ? 'True' : 'False'}
              </p>
            </div>
          </div>

          {/* Refresh Button */}
          <Button
            onClick={refreshData}
            className="w-full bg-purple-500 hover:bg-purple-600 text-white"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Data
          </Button>

          {/* dappKeyPair Section */}
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-white">dappKeyPair</h3>
              {sessionData?.dappKeyPair && (
                <Button
                  onClick={() => copyToClipboard(formatJSON(sessionData.dappKeyPair), 'dappKeyPair')}
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              )}
            </div>
            {sessionData?.dappKeyPair ? (
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-[#D8B4FE] mb-1">publicKey:</p>
                  <p className="text-xs font-mono text-white/80 break-all bg-black/20 p-2 rounded">
                    {sessionData.dappKeyPair.publicKey || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#D8B4FE] mb-1">secretKey:</p>
                  <p className="text-xs font-mono text-white/80 break-all bg-black/20 p-2 rounded">
                    {sessionData.dappKeyPair.secretKey 
                      ? sessionData.dappKeyPair.secretKey.substring(0, 20) + '...' + sessionData.dappKeyPair.secretKey.substring(sessionData.dappKeyPair.secretKey.length - 10)
                      : 'N/A'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-red-400">❌ dappKeyPair not found</p>
            )}
          </div>

          {/* pendingConnection Section */}
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-white">pendingConnection</h3>
            </div>
            <p className="text-xs font-mono text-white/80">
              {hasPendingConnection ? (
                <span className="text-yellow-400">✅ true</span>
              ) : (
                <span className="text-gray-400">❌ false / not set</span>
              )}
            </p>
          </div>

          {/* publicKey Section */}
          {sessionData?.publicKey && (
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-white">publicKey (Wallet)</h3>
                <Button
                  onClick={() => copyToClipboard(sessionData.publicKey, 'Wallet Address')}
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              </div>
              <p className="text-xs font-mono text-white/80 break-all bg-black/20 p-2 rounded">
                {sessionData.publicKey}
              </p>
            </div>
          )}

          {/* Full Session Data */}
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-white">Full Session Data (JSON)</h3>
              {sessionData && (
                <Button
                  onClick={() => copyToClipboard(formatJSON(sessionData), 'Full Session Data')}
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              )}
            </div>
            <pre className="text-xs font-mono text-white/80 bg-black/20 p-3 rounded overflow-x-auto max-h-60 overflow-y-auto">
              {formatJSON(sessionData)}
            </pre>
          </div>

          {/* Raw sessionStorage */}
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-white">Raw sessionStorage</h3>
              {rawSessionStorage && (
                <Button
                  onClick={() => copyToClipboard(rawSessionStorage, 'Raw sessionStorage')}
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Copy
                </Button>
              )}
            </div>
            {rawSessionStorage ? (
              <pre className="text-xs font-mono text-white/80 bg-black/20 p-3 rounded overflow-x-auto max-h-40 overflow-y-auto">
                {rawSessionStorage}
              </pre>
            ) : (
              <p className="text-xs text-red-400">❌ phantom_session not found in sessionStorage</p>
            )}
          </div>

          {/* Instructions */}
          <div className="bg-blue-500/10 rounded-lg p-4 border border-blue-500/30">
            <h3 className="text-sm font-semibold text-blue-400 mb-2">Expected Values:</h3>
            <ul className="text-xs text-white/80 space-y-1 list-disc list-inside">
              <li><code className="bg-black/20 px-1 rounded">dappKeyPair</code> should exist with <code className="bg-black/20 px-1 rounded">publicKey</code> and <code className="bg-black/20 px-1 rounded">secretKey</code></li>
              <li><code className="bg-black/20 px-1 rounded">pendingConnection</code> should be <code className="bg-black/20 px-1 rounded">true</code> before redirecting to Phantom</li>
              <li><code className="bg-black/20 px-1 rounded">publicKey</code> (wallet) should appear after successful connection</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

