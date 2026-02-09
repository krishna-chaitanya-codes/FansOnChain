'use client';

import { useEffect, useState, useMemo, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AutoPageHeader } from '@/app/components/ui';
import { api } from '@/app/api';
import { useAlert } from '@/app/contexts/AlertContext';
import { useTheme } from '@/app/contexts/ThemeContext';
import { exportToCSV } from '@/app/components/ExportCSV/exportUtils';
import Pagination from '@/app/components/Pagination/Pagination';
import styles from '@/app/components/ui/DataTable/TradingTable.module.css';
import {
  MdPeople,
  MdPerson,
  MdPercent,
  MdRefresh,
  MdCalendarToday,
  MdFileDownload,
  MdEmail,
  MdAccountCircle,
  MdLock,
  MdLockOpen,
  MdPersonAdd,
  MdLink,
  MdCheckCircle,
  MdClose,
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

function ApprovedCreatorsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const creatorIdFromUrl = searchParams?.get('creatorId');
  const { showError } = useAlert();
  const { theme } = useTheme();
  
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const fetchCreators = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAgentCreators();
      setCreators(Array.isArray(data) ? data : []);
    } catch (err) {
      showError('Unable to load creators', getErrorMessage(err, 'Please try again later.'));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchCreators();
  }, [fetchCreators]);

  // Filter and paginate
  const filteredCreators = useMemo(() => {
    let filtered = creators;
    
    // Filter by specific creator if creatorId is provided in URL
    if (creatorIdFromUrl) {
      filtered = filtered.filter(rel => rel.creatorId === creatorIdFromUrl);
    }
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((rel) => {
        const name = rel.creator
          ? `${rel.creator.firstName || ''} ${rel.creator.lastName || ''}`.toLowerCase()
          : '';
        const username = rel.creator?.username?.toLowerCase() || '';
        const email = rel.creator?.email?.toLowerCase() || '';
        
        return name.includes(term) || username.includes(term) || email.includes(term);
      });
    }
    
    return filtered;
  }, [creators, searchTerm, creatorIdFromUrl]);

  const paginatedCreators = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredCreators.slice(start, end);
  }, [filteredCreators, currentPage, itemsPerPage]);

  const exportColumns = useMemo(
    () => [
      { key: 'creatorName', label: 'Creator Name' },
      { key: 'username', label: 'Username' },
      { key: 'email', label: 'Email' },
      { key: 'type', label: 'Joined Via' },
      { key: 'commission', label: 'Commission (%)' },
      { key: 'lockPeriod', label: 'Lock Period (months)' },
      { key: 'lockStatus', label: 'Lock Status' },
      { key: 'validUntil', label: 'Valid Until' },
      { key: 'joinedAt', label: 'Joined Date' },
    ],
    []
  );

  const exportRows = useMemo(
    () =>
      filteredCreators.map((rel) => ({
        creatorName: rel.creator
          ? `${rel.creator.firstName || ''} ${rel.creator.lastName || ''}`.trim() ||
            rel.creator.username ||
            'N/A'
          : 'N/A',
        username: rel.creator?.username || 'N/A',
        email: rel.creator?.email || 'N/A',
        type: rel.relationshipType === 'referral' ? 'Referral' : 'Manual Request',
        commission: rel.commissionPercent || '0.00',
        lockPeriod: rel.lockPeriodMonths || 'N/A',
        lockStatus: rel.validUntil && new Date(rel.validUntil) > new Date() ? 'Active' : 'Expired',
        validUntil: rel.validUntil ? new Date(rel.validUntil).toLocaleDateString() : 'N/A',
        joinedAt: new Date(rel.createdAt).toLocaleDateString(),
      })),
    [filteredCreators]
  );

  const handleExportCsv = useCallback(() => {
    if (!exportRows.length) {
      showError('No creators to export', 'No active creators available.');
      return;
    }
    exportToCSV(exportRows, exportColumns, 'active_creators');
  }, [exportRows, exportColumns, showError]);

  const accentHex = theme?.primary || 'var(--theme-primary)';
  const accentRgb = theme?.primaryRgb || '59, 130, 246';
  const cardBorder = `1px solid rgba(${accentRgb}, 0.12)`;
  const cardShadow = `0 25px 55px -25px rgba(${accentRgb}, 0.35)`;
  const surfaceBg = `linear-gradient(135deg, rgba(${accentRgb}, 0.035), rgba(255, 255, 255, 0.95))`;
  const themeGradient = `linear-gradient(135deg, ${accentHex}, var(--theme-secondary))`;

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

  const isLockActive = (validUntil) => {
    if (!validUntil) return false;
    return new Date(validUntil) > new Date();
  };

  const getDaysRemaining = (validUntil) => {
    if (!validUntil) return 0;
    const now = new Date();
    const expiry = new Date(validUntil);
    const diffMs = expiry - now;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  return (
    <div className="space-y-6">
      <AutoPageHeader
        title="Active Creators"
        subtitle={`Manage your ${creators.length} active creator relationships`}
        icon={MdPeople}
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
              onClick={fetchCreators}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/70 bg-white/80 px-4 py-2 text-sm font-semibold text-zinc-700 shadow-sm transition-all hover:-translate-y-0.5 disabled:opacity-50"
            >
              <MdRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} style={{ color: accentHex }} />
              Refresh
            </button>
          </div>
        }
      />

      {/* Creator Highlight Banner */}
      {creatorIdFromUrl && filteredCreators.length > 0 && (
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
              <MdCheckCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Viewing newly approved creator
              </p>
              <p className="text-xs text-zinc-600">
                This creator was just activated
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              window.history.pushState({}, '', '/features/approved-creators');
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
            View All Creators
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
            placeholder="Search creators by name, username, or email..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full h-9 pl-10 pr-9 rounded-full border border-slate-200 bg-white text-sm transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-opacity-50"
            style={{ borderColor: searchTerm ? `rgba(${accentRgb}, 0.3)` : undefined }}
          />
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm('');
                setCurrentPage(1);
              }}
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
          {searchTerm && (
            <>
              Found <span className="font-semibold" style={{ color: accentHex }}>{filteredCreators.length}</span> result{filteredCreators.length !== 1 ? 's' : ''}
              {' '}/
            </>
          )}
          <span className="font-semibold">{creators.length}</span> total creators
        </div>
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
          <h3 className="text-lg font-semibold text-zinc-900 tracking-tight">Active Creator Relationships</h3>
          <p className="text-sm text-zinc-600/90 mt-1 max-w-2xl">
            Showing {filteredCreators.length} active creators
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
          ) : filteredCreators.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-5 py-16 text-center">
              <div
                className="w-20 h-20 rounded-[24px] flex items-center justify-center text-white shadow-2xl"
                style={{
                  background: themeGradient,
                  boxShadow: `0 20px 45px rgba(${accentRgb}, 0.35)`,
                }}
              >
                <MdPeople className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-semibold text-zinc-900 tracking-tight">
                  {searchTerm ? 'No results found' : 'No active creators yet'}
                </h4>
                <p className="text-sm text-zinc-500 max-w-sm">
                  {searchTerm
                    ? 'Try adjusting your search terms'
                    : 'Creators will appear here once you approve their requests'}
                </p>
              </div>
            </div>
          ) : (
            <>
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
                          { label: 'Joined Via', icon: <MdLink /> },
                          { label: 'Commission', icon: <MdPercent /> },
                          { label: 'Lock Status', icon: <MdLock /> },
                          { label: 'Valid Until', icon: <MdCalendarToday /> },
                          { label: 'Joined Date', icon: <MdCalendarToday /> },
                        ].map(({ label, icon }) => (
                          <th key={label} className={styles.headerCell}>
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
                      {paginatedCreators.map((rel) => {
                        const lockActive = isLockActive(rel.validUntil);
                        const daysRemaining = getDaysRemaining(rel.validUntil);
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
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/features/creators/${rel.creatorId}`);
                                }}
                                className="flex items-center gap-3 w-full text-left group hover:bg-zinc-50 px-2 py-1 -mx-2 -my-1 rounded-lg transition-all cursor-pointer"
                              >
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
                                  <span 
                                    className={`${styles.cellText} font-semibold text-zinc-900 truncate group-hover:underline transition-all`}
                                    style={{ 
                                      color: 'inherit',
                                    }}
                                  >
                                    {getCreatorDisplayName(rel)}
                                  </span>
                                  <div className="flex items-center gap-3 text-xs text-zinc-500 group-hover:text-zinc-700 transition-colors flex-wrap">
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
                                
                                <div
                                  className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-semibold flex-shrink-0"
                                  style={{ color: accentHex }}
                                >
                                  View Details →
                                </div>
                              </button>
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
                              <div className="flex items-center gap-2">
                                <MdPercent className="w-4 h-4" style={{ color: accentHex }} />
                                <span className={styles.cellText}>
                                  {rel.commissionPercent ? parseFloat(rel.commissionPercent).toFixed(2) : '0.00'}%
                                </span>
                              </div>
                            </td>
                            <td className={styles.bodyCell}>
                              {lockActive ? (
                                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                                  <MdLock className="w-3.5 h-3.5" />
                                  Active ({daysRemaining}d left)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-green-50 text-green-700">
                                  <MdLockOpen className="w-3.5 h-3.5" />
                                  Expired
                                </span>
                              )}
                            </td>
                            <td className={styles.bodyCell}>
                              {rel.validUntil ? (
                                <div className="flex items-center gap-2">
                                  <MdCalendarToday className="w-4 h-4" style={{ color: accentHex }} />
                                  <span className={styles.cellText}>
                                    {new Date(rel.validUntil).toLocaleDateString()}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-zinc-400">N/A</span>
                              )}
                            </td>
                            <td className={styles.bodyCell}>
                              <span className={styles.cellText}>
                                {new Date(rel.createdAt).toLocaleDateString()}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              
              {/* Pagination */}
              {filteredCreators.length > itemsPerPage && (
                <div className="mt-6">
                  <Pagination
                    totalItems={filteredCreators.length}
                    itemsPerPage={itemsPerPage}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                    onItemsPerPageChange={(newCount) => {
                      setItemsPerPage(newCount);
                      setCurrentPage(1);
                    }}
                    showItemRange={true}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

// Wrap in Suspense to handle useSearchParams
export default function ApprovedCreatorsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 rounded-full border-2 border-dashed animate-spin border-purple-500"></div>
      </div>
    }>
      <ApprovedCreatorsPageContent />
    </Suspense>
  );
}
