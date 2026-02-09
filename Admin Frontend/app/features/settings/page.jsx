'use client';

import { useEffect, useState, useCallback } from 'react';
import { AutoPageHeader } from '../../components/ui';
import { MdSettings, MdShare, MdRefresh } from 'react-icons/md';
import { api } from '@/app/api';
import { useAlert } from '@/app/contexts/AlertContext';
import { useTheme } from '@/app/contexts/ThemeContext';
import ReferralShareBox from '@/app/components/agent/ReferralShareBox';

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.message ||
  err?.apiError?.data?.message ||
  err?.apiError?.message ||
  err?.response?.data?.error ||
  err?.message ||
  fallback;

export default function Page() {
  const { showError } = useAlert();
  const { theme } = useTheme();
  const [referralData, setReferralData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReferralData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAgentReferralLink();
      setReferralData(data);
    } catch (err) {
      showError('Unable to load referral link', getErrorMessage(err, 'Please try again later.'));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchReferralData();
  }, [fetchReferralData]);

  const accentHex = theme?.primary || 'var(--theme-primary)';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';
  const cardBorder = `1px solid rgba(${accentRgb}, 0.12)`;
  const cardShadow = `0 25px 55px -25px rgba(${accentRgb}, 0.35)`;
  const surfaceBg = `linear-gradient(135deg, rgba(${accentRgb}, 0.035), rgba(255, 255, 255, 0.95))`;

  return (
    <div className="space-y-6">
      <AutoPageHeader 
        icon={MdSettings}
        actions={
          <button
            onClick={fetchReferralData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/70 bg-white/80 px-4 py-2 text-sm font-semibold text-zinc-700 shadow-sm transition-all hover:-translate-y-0.5 disabled:opacity-50"
          >
            <MdRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} style={{ color: accentHex }} />
            Refresh
          </button>
        }
      />

      {/* Referral Link Section */}
      <section
        className="rounded-[32px] border backdrop-blur-2xl shadow-2xl transition-shadow"
        style={{
          background: surfaceBg,
          border: cardBorder,
          boxShadow: cardShadow,
        }}
      >
        <div
          className="p-6 sm:p-8 border-b"
          style={{ borderColor: `rgba(${accentRgb}, 0.12)` }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary))`,
              }}
            >
              <MdShare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 tracking-tight">Your Referral Link</h3>
              <p className="text-sm text-zinc-600/90 mt-0.5">
                Share this link to invite creators to your agency
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-4 py-12 text-zinc-500">
              <div
                className="w-12 h-12 rounded-full border-2 border-dashed animate-spin"
                style={{ borderColor: `rgba(${accentRgb}, 0.35)` }}
              />
              <p className="text-xs uppercase tracking-[0.35em]">Loading...</p>
            </div>
          ) : referralData ? (
            <ReferralShareBox
              referralLink={referralData.referralLink}
              referralCode={referralData.referralCode}
              showTitle={false}
            />
          ) : (
            <div className="text-center py-8">
              <p className="text-sm text-zinc-500">Unable to load referral link</p>
              <button
                onClick={fetchReferralData}
                className="mt-4 px-4 py-2 rounded-lg text-sm font-semibold"
                style={{ color: accentHex }}
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Additional Settings Sections */}
      <section
        className="rounded-[32px] border backdrop-blur-2xl shadow-2xl transition-shadow"
        style={{
          background: surfaceBg,
          border: cardBorder,
          boxShadow: cardShadow,
        }}
      >
        <div
          className="p-6 sm:p-8 border-b"
          style={{ borderColor: `rgba(${accentRgb}, 0.12)` }}
        >
          <h3 className="text-lg font-semibold text-zinc-900 tracking-tight">Account Settings</h3>
          <p className="text-sm text-zinc-600/90 mt-1">
            Manage your account preferences and settings
          </p>
        </div>
        
        <div className="p-6 sm:p-8">
          <p className="text-zinc-600 text-sm">
            Additional settings will be available here.
          </p>
        </div>
      </section>
    </div>
  );
}
