'use client';

import { MdClose, MdCheckCircle } from 'react-icons/md';
import { useTheme } from '@/app/contexts/ThemeContext';
import ReferralShareBox from './ReferralShareBox';

export default function SuccessApprovalModal({
  isOpen,
  onClose,
  creatorName,
  username,
  commissionPercent,
  lockPeriodMonths,
  referralLink,
  referralCode,
}) {
  const { theme } = useTheme();

  if (!isOpen) return null;

  const accentHex = theme?.primary || 'var(--theme-primary)';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 backdrop-blur-md transition-opacity"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="rounded-2xl shadow-2xl max-w-lg w-full p-8 transform transition-all backdrop-blur-xl border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.1) 0%, rgba(255, 255, 255, 0.95) 100%)`,
            borderColor: `rgba(${accentRgb}, 0.3)`,
            boxShadow: `0 20px 60px rgba(${accentRgb}, 0.3)`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 transition-colors"
          >
            <MdClose className="w-6 h-6" />
          </button>

          {/* Success Icon */}
          <div className="flex justify-center mb-6">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center shadow-2xl"
              style={{
                background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary))`,
                boxShadow: `0 20px 40px rgba(${accentRgb}, 0.4)`,
              }}
            >
              <MdCheckCircle className="w-12 h-12 text-white" />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-zinc-900 text-center mb-2">
            Creator Activated Successfully!
          </h2>

          {/* Message */}
          <p className="text-center text-zinc-600 mb-1">
            <span className="font-semibold" style={{ color: accentHex }}>
              @{username}
            </span>{' '}
            is now under your agency
          </p>

          <p className="text-center text-sm text-zinc-500 mb-6">
            Terms: <strong>{commissionPercent}%</strong> commission, <strong>{lockPeriodMonths}</strong> months lock period
          </p>

          {/* Referral Sharing Section - Reusable Component */}
          <div
            className="rounded-xl p-5 mb-6 border"
            style={{
              background: 'rgba(255, 255, 255, 0.7)',
              borderColor: `rgba(${accentRgb}, 0.2)`,
            }}
          >
            <ReferralShareBox
              referralLink={referralLink}
              referralCode={referralCode}
              creatorName={creatorName}
              showTitle={true}
            />
          </div>

          {/* Done Button */}
          <button
            onClick={onClose}
            className="w-full py-3 rounded-lg text-white font-bold transition-all hover:-translate-y-0.5 shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${accentHex}, var(--theme-secondary))`,
              boxShadow: `0 10px 25px rgba(${accentRgb}, 0.3)`,
            }}
          >
            Done
          </button>
        </div>
      </div>
    </>
  );
}

