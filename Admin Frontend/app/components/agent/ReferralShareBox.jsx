'use client';

import { useState, useRef } from 'react';
import { MdContentCopy, MdCheckCircle, MdQrCode, MdFileDownload, MdEmail } from 'react-icons/md';
import { FaWhatsapp, FaTelegramPlane, FaTwitter } from 'react-icons/fa';
import { useTheme } from '@/app/contexts/ThemeContext';
import toast from 'react-hot-toast';
import dynamic from 'next/dynamic';

// Lazy load QR code to avoid SSR issues
const QRCodeSVG = dynamic(
  () => import('qrcode.react').then((mod) => mod.QRCodeSVG),
  { ssr: false }
);

export default function ReferralShareBox({
  referralLink,
  referralCode,
  creatorName = null,
  showTitle = true,
  className = '',
}) {
  const { theme } = useTheme();
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const qrRef = useRef(null);

  const accentHex = theme?.primary || 'var(--theme-primary)';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';

  // Generate share message
  const shareMessage = creatorName
    ? `Hey ${creatorName}! Welcome to the team! Use my referral link to get started: ${referralLink}`
    : `Join my agency on FansOnChain! Use my referral link: ${referralLink}`;

  const shareMessageEncoded = encodeURIComponent(shareMessage);

  // Copy to clipboard
  const handleCopy = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    toast.success('Link copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  // Download QR code
  const handleDownloadQR = () => {
    const svg = document.getElementById(`referral-qr-${referralCode}`);
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = 220;
      canvas.height = 220;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 220, 220);
      ctx.drawImage(img, 10, 10);

      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const downloadLink = document.createElement('a');
        downloadLink.download = `referral-qr-${referralCode}.png`;
        downloadLink.href = url;
        downloadLink.click();
        URL.revokeObjectURL(url);
        toast.success('QR Code downloaded!');
      });
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  // Share handlers
  const handleEmailShare = () => {
    window.open(
      `mailto:?subject=Join My Agency&body=${shareMessageEncoded}`,
      '_blank'
    );
  };

  const handleWhatsAppShare = () => {
    window.open(`https://wa.me/?text=${shareMessageEncoded}`, '_blank');
  };

  const handleTelegramShare = () => {
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(shareMessage)}`,
      '_blank'
    );
  };

  const handleTwitterShare = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${shareMessageEncoded}`,
      '_blank'
    );
  };

  if (!referralLink) {
    return (
      <div className={className}>
        <p className="text-sm text-zinc-500 text-center py-4">
          Loading referral link...
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Title */}
      {showTitle && (
        <p className="text-sm font-medium text-zinc-700 mb-3">
          {creatorName
            ? `Share your referral link with ${creatorName}:`
            : 'Share your referral link:'}
        </p>
      )}

      {/* Referral Code Badge */}
      {referralCode && (
        <div className="mb-4">
          <p className="text-xs font-medium text-zinc-600 mb-1">Referral Code</p>
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-base font-bold shadow-md"
            style={{
              background: `rgba(${accentRgb}, 0.08)`,
              color: accentHex,
            }}
          >
            {referralCode}
          </div>
        </div>
      )}

      {/* Link Display with Copy Button */}
      <div className="mb-4">
        <p className="text-xs font-medium text-zinc-600 mb-2">Referral URL</p>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={referralLink}
            readOnly
            className="flex-1 px-4 py-2 bg-zinc-50 border-2 rounded-lg text-sm font-mono text-zinc-700 focus:outline-none"
            style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
          />
          <button
            onClick={handleCopy}
            className="px-4 py-2 rounded-lg text-white font-semibold transition-all hover:-translate-y-0.5 shadow-lg flex items-center gap-2 min-w-[100px] justify-center"
            style={{
              background: copied
                ? 'linear-gradient(135deg, #10b981, #059669)'
                : `linear-gradient(135deg, ${accentHex}, var(--theme-secondary))`,
              boxShadow: `0 8px 20px rgba(${accentRgb}, 0.25)`,
            }}
          >
            {copied ? (
              <>
                <MdCheckCircle className="w-5 h-5" />
                Copied!
              </>
            ) : (
              <>
                <MdContentCopy className="w-5 h-5" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Share Buttons Grid - Premium 3D Design */}
      <div className="mb-4">
        <p className="text-xs font-medium text-zinc-600 mb-3">Share via</p>
        <div className="grid grid-cols-2 gap-3">
          {/* Email Button */}
          <button
            onClick={handleEmailShare}
            className="group relative px-4 py-3 bg-gradient-to-br from-zinc-600 to-zinc-700 rounded-xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-zinc-500/30 hover:-translate-y-1 active:translate-y-0 border border-zinc-500/20"
          >
            {/* Shimmer effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            
            <div className="relative flex items-center justify-center gap-2 text-white">
              <MdEmail className="w-5 h-5" />
              <span className="font-semibold text-sm">Email</span>
            </div>

            {/* 3D bottom edge */}
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-t from-zinc-800/60 to-transparent" />
          </button>

          {/* WhatsApp Button */}
          <button
            onClick={handleWhatsAppShare}
            className="group relative px-4 py-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-green-500/40 hover:-translate-y-1 active:translate-y-0 border border-green-400/20"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            
            <div className="relative flex items-center justify-center gap-2 text-white">
              <FaWhatsapp className="w-5 h-5" />
              <span className="font-semibold text-sm">WhatsApp</span>
            </div>

            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-t from-green-700/60 to-transparent" />
          </button>

          {/* Telegram Button */}
          <button
            onClick={handleTelegramShare}
            className="group relative px-4 py-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/40 hover:-translate-y-1 active:translate-y-0 border border-blue-400/20"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            
            <div className="relative flex items-center justify-center gap-2 text-white">
              <FaTelegramPlane className="w-5 h-5" />
              <span className="font-semibold text-sm">Telegram</span>
            </div>

            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-t from-blue-700/60 to-transparent" />
          </button>

          {/* Twitter/X Button */}
          <button
            onClick={handleTwitterShare}
            className="group relative px-4 py-3 bg-gradient-to-br from-slate-700 to-slate-800 rounded-xl overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-slate-600/40 hover:-translate-y-1 active:translate-y-0 border border-slate-600/20"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            
            <div className="relative flex items-center justify-center gap-2 text-white">
              <FaTwitter className="w-5 h-5" />
              <span className="font-semibold text-sm">X / Twitter</span>
            </div>

            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-t from-slate-900/60 to-transparent" />
          </button>
        </div>
      </div>

      {/* QR Code Section */}
      <div>
        <button
          onClick={() => setShowQR(!showQR)}
          className="w-full px-4 py-2 rounded-lg border-2 text-sm font-semibold transition-all hover:bg-white flex items-center justify-center gap-2 mb-3"
          style={{
            borderColor: accentHex,
            color: accentHex,
          }}
        >
          <MdQrCode className="w-5 h-5" />
          {showQR ? 'Hide QR Code' : 'Show QR Code'}
        </button>

        {showQR && (
          <div
            className="p-4 bg-white rounded-lg border-2 flex flex-col items-center"
            style={{ borderColor: `rgba(${accentRgb}, 0.2)` }}
          >
            <div ref={qrRef} className="bg-white p-3 rounded-lg">
              <QRCodeSVG
                id={`referral-qr-${referralCode}`}
                value={referralLink}
                size={180}
                level="H"
                includeMargin={false}
                fgColor={accentHex}
              />
            </div>
            <p className="text-xs text-zinc-500 mt-2 mb-3">Scan to join</p>
            <button
              onClick={handleDownloadQR}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold border transition-all hover:bg-zinc-50 flex items-center gap-2"
              style={{
                borderColor: `rgba(${accentRgb}, 0.3)`,
                color: accentHex,
              }}
            >
              <MdFileDownload className="w-4 h-4" />
              Download QR Code
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

