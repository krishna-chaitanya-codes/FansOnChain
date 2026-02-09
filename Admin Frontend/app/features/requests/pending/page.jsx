'use client';

import { useEffect, useState, useMemo, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AutoPageHeader } from '@/app/components/ui';
import ConfirmModal from '@/app/components/ui/Modals/ConfirmModal';
import { InputField } from '@/app/components/ui/Forms';
import ThemedButton from '@/app/components/ui/ThemedButton';
import { api } from '@/app/api';
import SuccessApprovalModal from '@/app/components/agent/SuccessApprovalModal';
import { useAlert } from '@/app/contexts/AlertContext';
import { useTheme } from '@/app/contexts/ThemeContext';
import { exportToCSV } from '@/app/components/ExportCSV/exportUtils';
import styles from '@/app/components/ui/DataTable/TradingTable.module.css';
import {
  MdPending,
  MdPerson,
  MdPercent,
  MdCheckCircle,
  MdRefresh,
  MdCalendarToday,
  MdFileDownload,
  MdThumbUp,
  MdThumbDown,
  MdEmail,
  MdAccountCircle,
  MdPersonAdd,
  MdClose,
  MdFilterList,
} from 'react-icons/md';

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.message ||
  err?.apiError?.data?.message ||
  err?.apiError?.message ||
  err?.response?.data?.error ||
  err?.message ||
  fallback;

// Avatar component with image error handling
function CreatorAvatar({ creator, displayName, initials, accentHex, accentRgb }) {
  const [imgError, setImgError] = useState(false);
  
  // Get profile image URL with fallbacks
  const getProfileImage = () => {
    if (!creator) return null;
    
    const profileImage = creator.profileImage || 
                        creator.avatar || 
                        creator.profilePicture ||
                        creator.profile_image ||
                        creator.image ||
                        null;
    
    if (profileImage) {
      if (profileImage.startsWith('http://') || profileImage.startsWith('https://')) {
        return profileImage;
      }
      return profileImage;
    }
    
    // Generate avatar using ui-avatars.com as fallback
    const rgbValues = accentRgb.split(',').map(c => parseInt(c.trim()));
    const bgColor = rgbValues.length === 3 
      ? rgbValues.map(c => c.toString(16).padStart(2, '0')).join('')
      : '3b82f6';
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=${bgColor}&color=fff&size=128&bold=true&font-size=0.5`;
  };
  
  const profileImageUrl = getProfileImage();
  
  if (profileImageUrl && !imgError) {
    return (
      <img
        src={profileImageUrl}
        alt={displayName}
        className="w-12 h-12 rounded-xl object-cover shadow-md border-2 bg-zinc-100"
        style={{
          borderColor: `rgba(${accentRgb}, 0.2)`,
          objectFit: 'cover',
          objectPosition: 'center',
        }}
        onError={() => setImgError(true)}
        loading="lazy"
      />
    );
  }
  
  // Fallback to initials
  return (
    <div
      className="w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold shadow-md border-2"
      style={{
        background: `linear-gradient(135deg, rgba(${accentRgb}, 0.15), rgba(${accentRgb}, 0.25))`,
        color: accentHex,
        borderColor: `rgba(${accentRgb}, 0.3)`,
      }}
    >
      {initials}
    </div>
  );
}

function PendingCreatorsPageContent() {
  const { showSuccess, showError } = useAlert();
  const { theme } = useTheme();
  const searchParams = useSearchParams();
  const creatorIdFromUrl = searchParams?.get('creatorId');
  
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'referral', 'request'
  const [searchQuery, setSearchQuery] = useState('');
  
  // Approval/Rejection modals
  const [approveModal, setApproveModal] = useState({ isOpen: false, relationship: null });
  const [rejectModal, setRejectModal] = useState({ isOpen: false, relationship: null });
  const [termsModal, setTermsModal] = useState({ isOpen: false, relationship: null });
  const [counterOfferModal, setCounterOfferModal] = useState({ isOpen: false, relationship: null });
  
  // Success modal state
  const [successModal, setSuccessModal] = useState({
    isOpen: false,
    creatorName: '',
    username: '',
    commissionPercent: 0,
    lockPeriodMonths: 0,
  });
  
  // Referral link state
  const [referralData, setReferralData] = useState({ referralLink: '', referralCode: '' });
  
  // Fetch agent's referral link
  useEffect(() => {
    const fetchReferralLink = async () => {
      try {
        const data = await api.getAgentReferralLink();
        setReferralData({
          referralLink: data.referralLink || '',
          referralCode: data.referralCode || '',
        });
      } catch (err) {
        console.error('Failed to load referral link:', err);
      }
    };
    fetchReferralLink();
  }, []);
  
  // Form states
  const [commission, setCommission] = useState(15);
  const [lockPeriod, setLockPeriod] = useState(12);
  const [customCommission, setCustomCommission] = useState(15);
  const [customLockPeriod, setCustomLockPeriod] = useState(12);
  
  const [processing, setProcessing] = useState(false);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAgentPendingCreators();
      setPending(Array.isArray(data) ? data : []);
    } catch (err) {
      showError('Unable to load pending creators', getErrorMessage(err, 'Please try again later.'));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  // Filter by tab and search
  const filteredPending = useMemo(() => {
    let filtered = pending;
    
    // Filter by specific creator if creatorId is provided in URL
    if (creatorIdFromUrl) {
      filtered = filtered.filter(p => p.creatorId === creatorIdFromUrl);
    } else {
      // Filter by tab only if no specific creator is being viewed
      if (activeTab === 'referral') {
        filtered = filtered.filter(p => p.relationshipType === 'referral');
      } else if (activeTab === 'request') {
        filtered = filtered.filter(p => p.relationshipType === 'request');
      }
    }
    
    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((rel) => {
        const name = rel.creator
          ? `${rel.creator.firstName || ''} ${rel.creator.lastName || ''}`.toLowerCase()
          : '';
        const username = rel.creator?.username?.toLowerCase() || '';
        const email = rel.creator?.email?.toLowerCase() || '';
        
        return name.includes(query) || username.includes(query) || email.includes(query);
      });
    }
    
    return filtered;
  }, [pending, activeTab, searchQuery, creatorIdFromUrl]);

  // Set terms for referral signups
  const handleSetTerms = async () => {
    if (!termsModal.relationship) return;
    
    setProcessing(true);
    try {
      const response = await api.setCreatorTerms(termsModal.relationship.creatorId, {
        commissionPercent: commission,
        lockPeriodMonths: lockPeriod,
      });
      
      // Close terms modal
      setTermsModal({ isOpen: false, relationship: null });
      
      showSuccess('Creator Activated!', `@${termsModal.relationship.creator?.username} is now active`);
      
      // Redirect to approved creators page with the specific creator
      const creatorId = termsModal.relationship.creatorId || response?.creatorId;
      if (creatorId) {
        window.location.href = `/features/approved-creators?creatorId=${creatorId}`;
      } else {
        window.location.href = '/features/approved-creators';
      }
    } catch (err) {
      showError('Failed to set terms', getErrorMessage(err, 'Please try again.'));
      setProcessing(false);
    }
  };

  // Approve with proposal (for manual requests)
  const handleApproveWithProposal = async () => {
    if (!approveModal.relationship) return;
    
    setProcessing(true);
    try {
      const response = await api.approveCreatorRequest(approveModal.relationship.id, true, null);
      
      // Close approve modal
      setApproveModal({ isOpen: false, relationship: null });
      
      showSuccess('Creator Approved', 'Accepted with their proposed terms');
      
      // Redirect to approved creators page with the specific creator
      const creatorId = approveModal.relationship.creatorId || response?.creatorId;
      if (creatorId) {
        window.location.href = `/features/approved-creators?creatorId=${creatorId}`;
      } else {
        window.location.href = '/features/approved-creators';
      }
    } catch (err) {
      showError('Failed to approve', getErrorMessage(err, 'Please try again.'));
      setProcessing(false);
    }
  };

  // Approve with custom terms
  const handleApproveWithCustomTerms = async () => {
    if (!counterOfferModal.relationship) return;
    
    setProcessing(true);
    try {
      const response = await api.approveCreatorRequest(
        counterOfferModal.relationship.id, 
        false, 
        {
          commissionPercent: customCommission,
          lockPeriodMonths: customLockPeriod,
        }
      );
      
      // Close counter offer modal
      setCounterOfferModal({ isOpen: false, relationship: null });
      
      showSuccess('Creator Approved', `Commission: ${customCommission}%, Lock: ${customLockPeriod} months`);
      
      // Redirect to approved creators page with the specific creator
      const creatorId = counterOfferModal.relationship.creatorId || response?.creatorId;
      if (creatorId) {
        window.location.href = `/features/approved-creators?creatorId=${creatorId}`;
      } else {
        window.location.href = '/features/approved-creators';
      }
    } catch (err) {
      showError('Failed to approve', getErrorMessage(err, 'Please try again.'));
      setProcessing(false);
    }
  };

  // Reject creator
  const handleReject = async () => {
    if (!rejectModal.relationship) return;
    
    setProcessing(true);
    try {
      await api.rejectCreatorRequest(rejectModal.relationship.id);
      showSuccess('Request Rejected', 'Creator request has been declined');
      setRejectModal({ isOpen: false, relationship: null });
      fetchPending();
    } catch (err) {
      showError('Failed to reject', getErrorMessage(err, 'Please try again.'));
    } finally {
      setProcessing(false);
    }
  };

  const exportColumns = useMemo(
    () => [
      { key: 'creatorName', label: 'Creator Name' },
      { key: 'username', label: 'Username' },
      { key: 'email', label: 'Email' },
      { key: 'type', label: 'Type' },
      { key: 'proposedCommission', label: 'Proposed Commission (%)' },
      { key: 'proposedLockPeriod', label: 'Proposed Lock (months)' },
      { key: 'createdAt', label: 'Requested Date' },
    ],
    []
  );

  const exportRows = useMemo(
    () =>
      filteredPending.map((rel) => ({
        creatorName: rel.creator
          ? `${rel.creator.firstName || ''} ${rel.creator.lastName || ''}`.trim() ||
            rel.creator.username ||
            'N/A'
          : 'N/A',
        username: rel.creator?.username || 'N/A',
        email: rel.creator?.email || 'N/A',
        type: rel.relationshipType === 'referral' ? 'Referral Signup' : 'Manual Request',
        proposedCommission: rel.proposedCommissionPercent || 'N/A',
        proposedLockPeriod: rel.proposedLockPeriodMonths || 'N/A',
        createdAt: new Date(rel.createdAt).toLocaleString(),
      })),
    [filteredPending]
  );

  const handleExportCsv = useCallback(() => {
    if (!exportRows.length) {
      showError('No data to export', 'No pending creators available.');
      return;
    }
    exportToCSV(exportRows, exportColumns, 'pending_creators');
  }, [exportRows, exportColumns, showError]);

  const accentHex = theme?.primary || 'var(--theme-primary)';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';
  const cardBorder = `1px solid rgba(${accentRgb}, 0.12)`;
  const cardShadow = `0 25px 55px -25px rgba(${accentRgb}, 0.35)`;
  const surfaceBg = `linear-gradient(135deg, rgba(${accentRgb}, 0.035), rgba(255, 255, 255, 0.95))`;
  const themeGradient = `linear-gradient(135deg, ${accentHex}, var(--theme-secondary))`;
  const themeShadow = `0 10px 25px rgba(${accentRgb}, 0.18)`;

  const getCreatorDisplayName = (rel) => {
    if (!rel.creator) return 'Unknown Creator';
    const firstName = rel.creator.firstName || '';
    const lastName = rel.creator.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim();
    return fullName || rel.creator.username || rel.creator.email || 'Unknown Creator';
  };

  const getCreatorInitials = (rel) => {
    if (!rel.creator) return 'UC';
    const firstName = rel.creator.firstName || '';
    const lastName = rel.creator.lastName || '';
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    const username = rel.creator.username || '';
    if (username) return username.substring(0, 2).toUpperCase();
    return 'UC';
  };

  return (
    <div className="space-y-6">
      <AutoPageHeader
        title="Pending Creator Requests"
        subtitle="Review and approve creators waiting for your approval"
        icon={MdPending}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/70 bg-white/80 px-4 py-2 text-sm font-semibold text-zinc-700 shadow-sm transition-all hover:-translate-y-0.5"
            >
              <MdFileDownload className="w-4 h-4" style={{ color: accentHex }} />
              Export CSV
            </button>
            <button
              onClick={fetchPending}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/70 bg-white/80 px-4 py-2 text-sm font-semibold text-zinc-700 shadow-sm transition-all hover:-translate-y-0.5 disabled:opacity-50"
            >
              <MdRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} style={{ color: accentHex }} />
              Refresh
            </button>
          </div>
        }
      />

      {/* Creator Filter Banner */}
      {creatorIdFromUrl && (
        <div 
          className="rounded-2xl border p-4 flex items-center justify-between gap-4"
          style={{
            background: `linear-gradient(135deg, rgba(${accentRgb}, 0.08), rgba(${accentRgb}, 0.03))`,
            borderColor: `rgba(${accentRgb}, 0.25)`,
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{
                background: `rgba(${accentRgb}, 0.15)`,
                color: accentHex,
              }}
            >
              <MdFilterList className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Viewing specific creator request
              </p>
              <p className="text-xs text-zinc-600">
                Showing request from notification
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              window.history.pushState({}, '', '/features/requests/pending');
              window.location.reload();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl border-2 transition-all hover:-translate-y-0.5"
            style={{
              borderColor: accentHex,
              color: accentHex,
              backgroundColor: 'white',
            }}
          >
            <MdClose className="w-4 h-4" />
            View All Requests
          </button>
        </div>
      )}

      {/* Search & Filter Bar - Matches OCO page design */}
      <div className="flex items-center justify-between gap-4">
        {/* Search Bar */}
        <div className="relative flex-1 max-w-md">
          <div 
            className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
            style={{ backgroundColor: `rgba(${accentRgb}, 0.1)` }}
          >
            <MdPerson className="w-3.5 h-3.5" style={{ color: accentHex }} />
          </div>
          <input
            type="text"
            placeholder="Search pending creators..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-10 pr-9 rounded-full border border-slate-200 bg-white text-sm transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-opacity-50"
            style={{ borderColor: searchQuery ? `rgba(${accentRgb}, 0.3)` : undefined }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
              aria-label="Clear search"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Results Counter */}
        <div className="text-sm text-zinc-600 flex items-center gap-2">
          {searchQuery && (
            <>
              Found <span className="font-semibold" style={{ color: accentHex }}>{filteredPending.length}</span> result{filteredPending.length !== 1 ? 's' : ''}
              {' '}/
            </>
          )}
          <span className="font-semibold">{pending.length}</span> total pending
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-zinc-200">
        {[
          { key: 'all', label: 'All Pending', count: pending.length },
          { key: 'referral', label: 'Referral Signups', count: pending.filter(p => p.relationshipType === 'referral').length },
          { key: 'request', label: 'Manual Requests', count: pending.filter(p => p.relationshipType === 'request').length },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-semibold transition-colors border-b-2 ${
              activeTab === tab.key
                ? 'border-current'
                : 'border-transparent text-zinc-600 hover:text-zinc-900'
            }`}
            style={activeTab === tab.key ? { color: accentHex } : {}}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Table */}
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
          <h3 className="text-lg font-semibold text-zinc-900 tracking-tight">
            {activeTab === 'all' && 'All Pending Creators'}
            {activeTab === 'referral' && 'Referral Signups'}
            {activeTab === 'request' && 'Manual Requests'}
          </h3>
          <p className="text-sm text-zinc-600/90 mt-1 max-w-2xl">
            {activeTab === 'all' && `${filteredPending.length} creators waiting for approval`}
            {activeTab === 'referral' && 'Creators who signed up via your referral link - set commission and lock period'}
            {activeTab === 'request' && 'Creators who manually requested to join you - accept their proposal or counter offer'}
          </p>
        </div>

        <div className="p-4 sm:p-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-4 py-16 text-zinc-500">
              <div
                className="w-12 h-12 rounded-full border-2 border-dashed animate-spin"
                style={{ borderColor: `rgba(${accentRgb}, 0.35)` }}
              />
              <p className="text-xs uppercase tracking-[0.35em]">Loading...</p>
            </div>
          ) : filteredPending.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-5 py-16 text-center">
              <div
                className="w-20 h-20 rounded-[24px] flex items-center justify-center text-white shadow-2xl"
                style={{
                  background: themeGradient,
                  boxShadow: `0 20px 45px rgba(${accentRgb}, 0.35)`,
                }}
              >
                <MdCheckCircle className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-semibold text-zinc-900 tracking-tight">All caught up!</h4>
                <p className="text-sm text-zinc-500 max-w-sm">
                  No pending creator requests at the moment
                </p>
              </div>
            </div>
          ) : (
            <div className={styles.tableCard}>
              <div className={styles.tableContainer}>
                <table className={styles.table}>
                  <thead>
                    <tr
                      className={styles.headerRow}
                      style={{
                        background: `linear-gradient(to right, 
                          rgba(var(--theme-primary-rgb, ${accentRgb}), 0.15), 
                          rgba(var(--theme-primary-rgb, ${accentRgb}), 0.10))`,
                        borderBottom: `2px solid rgba(var(--theme-primary-rgb, ${accentRgb}), 0.25)`,
                      }}
                    >
                      {[
                        { label: 'Creator', icon: <MdPerson /> },
                        { label: 'Type', icon: <MdFilterList /> },
                        { label: 'Proposed Terms', icon: <MdPercent /> },
                        { label: 'Requested', icon: <MdCalendarToday /> },
                        { label: 'Actions', icon: <MdThumbUp />, align: 'text-right' },
                      ].map(({ label, icon, align }) => (
                        <th
                          key={label}
                          className={`${styles.headerCell} ${align === 'text-right' ? 'text-right' : ''}`}
                        >
                          <span className={styles.headerText}>
                            <span className={styles.headerIcon} style={{ color: `var(--theme-primary, ${accentHex})` }}>
                              {icon}
                            </span>
                            {label}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPending.map((rel) => {
                      const isHighlighted = creatorIdFromUrl && rel.creatorId === creatorIdFromUrl;
                      return (
                      <tr 
                        key={rel.id} 
                        className={styles.bodyRow}
                        style={isHighlighted ? {
                          background: `linear-gradient(90deg, rgba(${accentRgb}, 0.15), rgba(${accentRgb}, 0.05))`,
                          borderLeft: `4px solid ${accentHex}`,
                        } : {}}
                      >
                        <td className={styles.bodyCell}>
                          <div className="flex items-center gap-3">
                            {/* Profile Image/Avatar */}
                            <div className="relative flex-shrink-0">
                              <CreatorAvatar
                                creator={rel.creator}
                                displayName={getCreatorDisplayName(rel)}
                                initials={getCreatorInitials(rel)}
                                accentHex={accentHex}
                                accentRgb={accentRgb}
                              />
                            </div>
                            
                            {/* Creator Info */}
                            <div className="flex flex-col gap-1 min-w-0 flex-1">
                              <span className={`${styles.cellText} font-semibold text-zinc-900 truncate`}>
                                {getCreatorDisplayName(rel)}
                              </span>
                              <div className="flex items-center gap-3 text-xs text-zinc-500 flex-wrap">
                                {rel.creator?.username && (
                                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                                    <MdAccountCircle className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span className="truncate">{rel.creator.username}</span>
                                  </span>
                                )}
                                {rel.creator?.email && (
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    <MdEmail className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span className="truncate">{rel.creator.email}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className={styles.bodyCell}>
                          <span
                            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold"
                            style={{
                              backgroundColor: `rgba(${accentRgb}, 0.12)`,
                              color: accentHex,
                            }}
                          >
                            {rel.relationshipType === 'referral' ? (
                              <>
                                <MdPersonAdd className="w-3.5 h-3.5" />
                                Referral
                              </>
                            ) : (
                              <>
                                <MdPerson className="w-3.5 h-3.5" />
                                Request
                              </>
                            )}
                          </span>
                        </td>
                        <td className={styles.bodyCell}>
                          {rel.relationshipType === 'request' ? (
                            <div className="flex items-center gap-3 text-xs">
                              <span className="font-semibold" style={{ color: accentHex }}>
                                {rel.proposedCommissionPercent}%
                              </span>
                              <span className="text-zinc-400">•</span>
                              <span className="font-semibold" style={{ color: accentHex }}>
                                {rel.proposedLockPeriodMonths} months
                              </span>
                            </div>
                          ) : (
                            <span className="text-zinc-400 text-xs">Not set</span>
                          )}
                        </td>
                        <td className={styles.bodyCell}>
                          <span className={styles.cellText}>
                            {new Date(rel.createdAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className={`${styles.bodyCell} text-right`}>
                          <div className="flex items-center justify-end gap-2">
                            {rel.relationshipType === 'referral' ? (
                              <>
                                <button
                                  onClick={() => {
                                    setTermsModal({ isOpen: true, relationship: rel });
                                    setCommission(15);
                                    setLockPeriod(12);
                                  }}
                                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5"
                                  style={{
                                    background: themeGradient,
                                    boxShadow: themeShadow,
                                  }}
                                >
                                  <MdThumbUp className="w-4 h-4" />
                                  Set Terms
                                </button>
                                <button
                                  onClick={() => setRejectModal({ isOpen: true, relationship: rel })}
                                  className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold border-2 border-red-500 text-red-600 hover:bg-red-50 transition-all hover:-translate-y-0.5"
                                  title="Reject"
                                >
                                  <MdThumbDown className="w-4 h-4" />
                                  Reject
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={() => setApproveModal({ isOpen: true, relationship: rel })}
                                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-lg transition-all hover:-translate-y-0.5"
                                  style={{
                                    background: 'linear-gradient(135deg, #10b981, #059669)',
                                    boxShadow: '0 10px 25px rgba(16, 185, 129, 0.25)',
                                  }}
                                >
                                  <MdThumbUp className="w-4 h-4" />
                                  Accept
                                </button>
                                <button
                                  onClick={() => setRejectModal({ isOpen: true, relationship: rel })}
                                  className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold border-2 border-red-500 text-red-600 hover:bg-red-50 transition-all hover:-translate-y-0.5"
                                  title="Reject"
                                >
                                  <MdThumbDown className="w-4 h-4" />
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Set Terms Modal (for referral signups) - Theme-aware */}
      {termsModal.isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-50 backdrop-blur-md transition-opacity"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
            onClick={() => setTermsModal({ isOpen: false, relationship: null })}
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="rounded-2xl shadow-2xl max-w-xl w-full p-8 transform transition-all backdrop-blur-xl border"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderColor: `rgba(${accentRgb}, 0.25)`,
                boxShadow: `0 20px 60px rgba(${accentRgb}, 0.35)`,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-zinc-900" style={{ color: 'var(--theme-dark)' }}>
                  Set Commission & Lock Period
                </h3>
                <button
                  onClick={() => setTermsModal({ isOpen: false, relationship: null })}
                  className="text-zinc-400 hover:text-zinc-600 transition-colors p-1 hover:bg-zinc-100 rounded-lg"
                >
                  <MdClose className="w-5 h-5" />
                </button>
              </div>

              {/* Description */}
              <p className="text-sm text-zinc-600 mb-6">
                Set terms for{' '}
                <strong style={{ color: accentHex }}>
                  {getCreatorDisplayName(termsModal.relationship)}
                </strong>
              </p>

              {/* Form */}
              <div className="space-y-4">
                <InputField
                  label="Commission Percentage"
                  type="number"
                  value={commission}
                  onChange={(e) => setCommission(Number(e.target.value))}
                  helperText="Enter commission percentage (0-100)"
                  required
                />
                <InputField
                  label="Lock Period (months)"
                  type="number"
                  value={lockPeriod}
                  onChange={(e) => setLockPeriod(Number(e.target.value))}
                  helperText="Minimum 1 month"
                  required
                />

                {/* Action Buttons - Theme-aware */}
                <div className="flex gap-3 pt-4">
                  <div className="flex-1">
                    <ThemedButton
                      variant="secondary"
                      onClick={() => setTermsModal({ isOpen: false, relationship: null })}
                      disabled={processing}
                      className="w-full"
                    >
                      Cancel
                    </ThemedButton>
                  </div>
                  <div className="flex-1">
                    <ThemedButton
                      variant="primary"
                      onClick={handleSetTerms}
                      disabled={processing}
                      className="w-full"
                    >
                      {processing ? 'Activating...' : 'Set Terms & Activate'}
                    </ThemedButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Approve with Proposal Modal */}
      <ConfirmModal
        isOpen={approveModal.isOpen}
        onClose={() => setApproveModal({ isOpen: false, relationship: null })}
        onConfirm={handleApproveWithProposal}
        title="Accept Proposed Terms?"
        message={
          approveModal.relationship
            ? `Accept ${getCreatorDisplayName(approveModal.relationship)}'s proposal: ${approveModal.relationship.proposedCommissionPercent}% commission and ${approveModal.relationship.proposedLockPeriodMonths} months lock period?`
            : ''
        }
        confirmText="Accept Proposal"
        variant="success"
        isLoading={processing}
      />

      {/* Counter Offer Modal - Theme-aware */}
      {counterOfferModal.isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-50 backdrop-blur-md transition-opacity"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
            onClick={() => setCounterOfferModal({ isOpen: false, relationship: null })}
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="rounded-2xl shadow-2xl max-w-xl w-full p-8 transform transition-all backdrop-blur-xl border"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                borderColor: `rgba(${accentRgb}, 0.25)`,
                boxShadow: `0 20px 60px rgba(${accentRgb}, 0.35)`,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-zinc-900" style={{ color: 'var(--theme-dark)' }}>
                  Counter Offer
                </h3>
                <button
                  onClick={() => setCounterOfferModal({ isOpen: false, relationship: null })}
                  className="text-zinc-400 hover:text-zinc-600 transition-colors p-1 hover:bg-zinc-100 rounded-lg"
                >
                  <MdClose className="w-5 h-5" />
                </button>
              </div>

              {/* Proposed Terms */}
              <div
                className="rounded-lg p-3 mb-4 border"
                style={{
                  backgroundColor: `rgba(${accentRgb}, 0.05)`,
                  borderColor: `rgba(${accentRgb}, 0.15)`,
                }}
              >
                <p className="text-xs font-medium text-zinc-600 mb-1">Creator&apos;s Proposal:</p>
                <p className="text-sm font-semibold" style={{ color: accentHex }}>
                  {counterOfferModal.relationship?.proposedCommissionPercent}% commission,{' '}
                  {counterOfferModal.relationship?.proposedLockPeriodMonths} months lock
                </p>
              </div>

              {/* Description */}
              <p className="text-sm text-zinc-600 mb-6">
                Set your custom terms for{' '}
                <strong style={{ color: accentHex }}>
                  {getCreatorDisplayName(counterOfferModal.relationship)}
                </strong>
              </p>

              {/* Form */}
              <div className="space-y-4">
                <InputField
                  label="Your Commission Percentage"
                  type="number"
                  value={customCommission}
                  onChange={(e) => setCustomCommission(Number(e.target.value))}
                  helperText="Enter commission percentage (0-100)"
                  required
                />
                <InputField
                  label="Your Lock Period (months)"
                  type="number"
                  value={customLockPeriod}
                  onChange={(e) => setCustomLockPeriod(Number(e.target.value))}
                  helperText="Minimum 1 month"
                  required
                />

                {/* Action Buttons - Theme-aware */}
                <div className="flex gap-3 pt-4">
                  <div className="flex-1">
                    <ThemedButton
                      variant="secondary"
                      onClick={() => setCounterOfferModal({ isOpen: false, relationship: null })}
                      disabled={processing}
                      className="w-full"
                    >
                      Cancel
                    </ThemedButton>
                  </div>
                  <div className="flex-1">
                    <ThemedButton
                      variant="primary"
                      onClick={handleApproveWithCustomTerms}
                      disabled={processing}
                      className="w-full"
                    >
                      {processing ? 'Approving...' : 'Approve with Custom Terms'}
                    </ThemedButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Reject Modal */}
      <ConfirmModal
        isOpen={rejectModal.isOpen}
        onClose={() => setRejectModal({ isOpen: false, relationship: null })}
        onConfirm={handleReject}
        title="Reject Creator Request?"
        message={
          rejectModal.relationship
            ? `Are you sure you want to reject ${getCreatorDisplayName(rejectModal.relationship)}'s request? This action cannot be undone.`
            : ''
        }
        confirmText="Reject Request"
        variant="danger"
        isLoading={processing}
      />

      {/* Success Approval Modal */}
      <SuccessApprovalModal
        isOpen={successModal.isOpen}
        onClose={() => setSuccessModal({ ...successModal, isOpen: false })}
        creatorName={successModal.creatorName}
        username={successModal.username}
        commissionPercent={successModal.commissionPercent}
        lockPeriodMonths={successModal.lockPeriodMonths}
        referralLink={referralData.referralLink}
        referralCode={referralData.referralCode}
      />
    </div>
  );
}

// Wrap in Suspense to handle useSearchParams
export default function PendingCreatorsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 rounded-full border-2 border-dashed animate-spin border-purple-500"></div>
      </div>
    }>
      <PendingCreatorsPageContent />
    </Suspense>
  );
}
