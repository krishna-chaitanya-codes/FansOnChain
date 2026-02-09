// "use client";

// import React, { useState, useEffect } from "react";
// import { motion } from "framer-motion";
// import { Settings, ExternalLink, Receipt, ChevronLeft, ChevronRight } from "lucide-react";
// import { StatusAvatar } from "@/components/ui/StatusAvatar";
// import { Button } from "@/components/ui/button";
// import {
//   Dialog,
//   DialogContent,
//   DialogDescription,
//   DialogHeader,
//   DialogTitle,
// } from "@/components/ui/dialog";
// import { getImageUrl } from "@/lib/utils/imageUrl";
// import FanProfileEditForm from "@/app/fan/dashboard/profile/FanProfileEditForm";
// import { getTransactionHistory } from "@/lib/utils/transactionHistory";
// import { SOLANA_NETWORK } from "@/lib/config/solana";
// import { api } from "@/lib/api";
// import { useProfileImage } from "@/hooks/useProfileImage";

// export function ProfileTab({ fan, fanData, onRefresh }) {
//   const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
//   const [status, setStatus] = useState("active"); // Default: Active
//   const [transactionHistory, setTransactionHistory] = useState([]);
//   const [currentPage, setCurrentPage] = useState(1);
//   const itemsPerPage = 10;

//   // Prepare user data for the form - use fanData if available, otherwise fallback to fan
//   // Note: profileImage is kept as relative URL for form submission, but displayed with getImageUrl
//   const userData = {
//     firstName: fanData?.firstName || fan.name?.split(" ")[0] || "",
//     lastName: fanData?.lastName || fan.name?.split(" ").slice(1).join(" ") || "",
//     username: fanData?.username || "",
//     bio: fanData?.bio || "",
//     // subscriptionPrice: fanData?.subscriptionPrice != null ? String(fanData.subscriptionPrice) : "",
//     profileImage: fanData?.profileImage || fan.avatar || "",
//   };

//   // Load transaction history
//   useEffect(() => {
//     const loadHistory = () => {
//       const history = getTransactionHistory();
//       setTransactionHistory(history);
//     };

//     loadHistory();

//     // Listen for storage changes to update history when new transactions are added
//     const handleStorageChange = () => {
//       loadHistory();
//     };

//     window.addEventListener('storage', handleStorageChange);
//     // Also check periodically for changes (in case same window adds transaction)
//     const interval = setInterval(loadHistory, 2000);

//     return () => {
//       window.removeEventListener('storage', handleStorageChange);
//       clearInterval(interval);
//     };
//   }, []);

//   // Format date for display
//   const formatDate = (timestamp) => {
//     const date = new Date(timestamp);
//     return date.toLocaleDateString('en-US', {
//       year: 'numeric',
//       month: 'short',
//       day: 'numeric',
//       hour: '2-digit',
//       minute: '2-digit',
//     });
//   };

//   // Pagination calculations
//   const totalPages = Math.ceil(transactionHistory.length / itemsPerPage);
//   const startIndex = (currentPage - 1) * itemsPerPage;
//   const endIndex = startIndex + itemsPerPage;
//   const currentTransactions = transactionHistory.slice(startIndex, endIndex);
//   const { imageUrl, isLoading, error, reload } = useProfileImage({
//     returnObject: true,
//     autoRefresh: true
//   });
//   // Reset to page 1 when transaction history changes
//   useEffect(() => {
//     setCurrentPage(1);
//   }, [transactionHistory.length]);

//   // Pagination handlers
//   const goToPage = (page) => {
//     setCurrentPage(Math.max(1, Math.min(page, totalPages)));
//   };

//   const goToPrevious = () => {
//     setCurrentPage((prev) => Math.max(1, prev - 1));
//   };

//   const goToNext = () => {
//     setCurrentPage((prev) => Math.min(totalPages, prev + 1));
//   };
//   const handleProfileUpdateSuccess = () => {
//     setIsEditDialogOpen(false);
//     reload(); // 🆕 Reload image to get new one
//     if (onRefresh) onRefresh();
//   }

//   return (
//     <div className="mt-8">
//       <motion.div
//         initial={{ opacity: 0, y: 20 }}
//         animate={{ opacity: 1, y: 0 }}
//         exit={{ opacity: 0, y: -20 }}
//         transition={{ duration: 0.3, ease: "easeInOut" }}
//       >
//         <div className="flex justify-center">
//           <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-linear-to-br from-white/15 via-white/5 to-transparent p-10 text-center shadow-[0_30px_80px_rgba(15,10,40,0.45)] backdrop-blur-2xl">
//             <motion.div
//               initial={{ opacity: 0, y: 20 }}
//               animate={{ opacity: 1, y: 0 }}
//               transition={{ duration: 0.6 }}
//               className="flex flex-col items-center gap-6"
//             >
//               {/* Avatar with Status Indicator */}
//               {/* <StatusAvatar
//                 src={useProfileImage()} // Fan's own profile - no userId
//                 alt={fan.name}
//                 initials={fan.name.charAt(0)}
//                 status={status}
//                 size="lg"
//                 onError={(e) => {
//                   // Hide image on error, fallback will show
//                   e.target.style.display = 'none';
//                 }}
//               /> */}
//               <StatusAvatar
//                 src={imageUrl}
//                 alt={fan.name}
//                 isLoading={isLoading}
//                 onError={(e) => {
//                   console.error('[ProfileTab] Image load error:', error);
//                 }}
//                 onContextMenu={(e) => e.preventDefault()} // Block right-click
//                 draggable={false} // Block drag
//                 style={{ userSelect: 'none' }} // Block selection
//               />
//               <div>
//                 <h2 className="text-3xl font-semibold text-white">{fan.name}</h2>
//                 {/* <p className="text-sm text-white/70">{fanData?.username ? `@${fanData.username}` : fanData?.email || "alex@example.com"}</p> */}
//               </div>

//               {/* Status Toggle Control */}
//               <div className="flex items-center gap-3 rounded-full bg-white/10 border border-white/20 p-1 shadow-lg backdrop-blur-xl">
//                 <button
//                   onClick={() => setStatus("active")}
//                   className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${status === "active"
//                     ? "bg-linear-to-r from-green-500 to-emerald-500 text-white shadow-[0_0_15px_rgba(34,197,94,0.5)]"
//                     : "text-white/70 hover:text-white hover:bg-white/5"
//                     }`}
//                 >
//                   Active
//                 </button>
//                 <button
//                   onClick={() => setStatus("inactive")}
//                   className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${status === "inactive"
//                     ? "bg-linear-to-r from-gray-600 to-gray-700 text-white shadow-[0_0_10px_rgba(107,114,128,0.4)]"
//                     : "text-white/70 hover:text-white hover:bg-white/5"
//                     }`}
//                 >
//                   Inactive
//                 </button>
//               </div>

//               <div className="grid w-full gap-4 md:grid-cols-2">
//                 {[
//                   { label: "Subscriptions", value: "2" },
//                   { label: "Fan Rank", value: "15" },
//                 ].map((stat) => (
//                   <div
//                     key={stat.label}
//                     className="rounded-2xl border border-white/10 bg-white/10 py-5 shadow-inner shadow-white/10"
//                   >
//                     <p className="text-2xl font-semibold text-white">{stat.value}</p>
//                     <p className="text-sm text-white/70">{stat.label}</p>
//                   </div>
//                 ))}
//               </div>

//               <Button
//                 onClick={() => setIsEditDialogOpen(true)}
//                 className="mt-2 w-full rounded-lg bg-linear-to-r from-[#a855f7] to-[#ec4899] py-3 px-85 text-lg font-semibold text-white shadow-[0_20px_40px_rgba(236,72,153,0.45)] flex items-center justify-center gap-2"
//               >
//                 <Settings className="w-5 h-5" />
//                 Edit Profile
//               </Button>
//             </motion.div>
//           </div>
//         </div>
//       </motion.div>

//       {/* Transaction History - Outside the profile box */}
//       {transactionHistory.length > 0 && (
//         <>
//           <style dangerouslySetInnerHTML={{
//             __html: `
//             .transaction-history-scrollbar {
//               scrollbar-width: thin;
//               scrollbar-color: rgba(168, 85, 247, 0.5) rgba(255, 255, 255, 0.05);
//             }
//             .transaction-history-scrollbar:hover {
//               scrollbar-color: rgba(168, 85, 247, 0.7) rgba(255, 255, 255, 0.05);
//             }
//           `}} />
//           <motion.div
//             initial={{ opacity: 0, y: 20 }}
//             animate={{ opacity: 1, y: 0 }}
//             transition={{ duration: 0.3, delay: 0.2, ease: "easeInOut" }}
//             className="mt-8"
//           >
//             <div className="flex justify-center">
//               <div className="w-full max-w-7xl rounded-2xl border border-white/15 bg-linear-to-br from-white/15 via-white/5 to-transparent p-4 shadow-[0_30px_80px_rgba(15,10,40,0.45)] backdrop-blur-2xl">
//                 <div className="flex items-center justify-between mb-3">
//                   <div className="flex items-center gap-2">
//                     <Receipt className="h-4 w-4 text-purple-400" />
//                     <h3 className="text-lg font-semibold text-white">Transaction History</h3>
//                   </div>
//                   {transactionHistory.length > 0 && (
//                     <p className="text-xs text-white/60">
//                       Showing {startIndex + 1}-{Math.min(endIndex, transactionHistory.length)} of {transactionHistory.length}
//                     </p>
//                   )}
//                 </div>
//                 <div className="space-y-1.5 min-h-[180px]">
//                   {currentTransactions.map((tx, index) => (
//                     <motion.div
//                       key={`${tx.hash}-${index}`}
//                       initial={{ opacity: 0, y: 10 }}
//                       animate={{ opacity: 1, y: 0 }}
//                       transition={{ delay: index * 0.05 }}
//                       className="rounded-lg border border-white/10 bg-white/5 p-2.5 hover:bg-white/10 transition-colors"
//                     >
//                       <div className="flex items-center justify-between gap-2">
//                         <div className="flex-1 min-w-0">
//                           <div className="flex items-center gap-2 mb-1">
//                             <span className={`text-xs px-1.5 py-0.5 rounded-full ${tx.type === 'ppv'
//                               ? 'bg-purple-500/20 text-purple-300'
//                               : 'bg-blue-500/20 text-blue-300'
//                               }`}>
//                               {tx.type === 'ppv' ? 'PPV' : 'Subscription'}
//                             </span>
//                             <span className="text-xs text-white/60">
//                               {formatDate(tx.timestamp)}
//                             </span>
//                           </div>
//                           <p className="text-xs font-mono text-white/80 truncate">
//                             {tx.hash}
//                           </p>
//                         </div>
//                         <a
//                           href={`https://solscan.io/tx/${tx.hash}?cluster=${SOLANA_NETWORK === 'mainnet' ? 'mainnet-beta' : SOLANA_NETWORK}`}
//                           target="_blank"
//                           rel="noopener noreferrer"
//                           className="text-purple-400 hover:text-purple-300 transition-colors shrink-0"
//                           title="View Transaction"
//                         >
//                           <ExternalLink className="h-4 w-4" />
//                         </a>
//                       </div>
//                     </motion.div>
//                   ))}
//                 </div>

//                 {/* Pagination Controls */}
//                 {totalPages > 1 && (
//                   <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
//                     <Button
//                       onClick={goToPrevious}
//                       disabled={currentPage === 1}
//                       className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all"
//                     >
//                       <ChevronLeft className="h-4 w-4" />
//                       Previous
//                     </Button>

//                     <div className="flex items-center gap-2">
//                       {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
//                         // Show first page, last page, current page, and pages around current
//                         if (
//                           page === 1 ||
//                           page === totalPages ||
//                           (page >= currentPage - 1 && page <= currentPage + 1)
//                         ) {
//                           return (
//                             <button
//                               key={page}
//                               onClick={() => goToPage(page)}
//                               className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${currentPage === page
//                                 ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30'
//                                 : 'bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10'
//                                 }`}
//                             >
//                               {page}
//                             </button>
//                           );
//                         } else if (
//                           page === currentPage - 2 ||
//                           page === currentPage + 2
//                         ) {
//                           return (
//                             <span key={page} className="text-white/40 px-1">
//                               ...
//                             </span>
//                           );
//                         }
//                         return null;
//                       })}
//                     </div>

//                     <Button
//                       onClick={goToNext}
//                       disabled={currentPage === totalPages}
//                       className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all"
//                     >
//                       Next
//                       <ChevronRight className="h-4 w-4" />
//                     </Button>
//                   </div>
//                 )}
//               </div>
//             </div>
//           </motion.div>
//         </>
//       )}

//       <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
//         <DialogContent className="bg-black/95 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-6 sm:max-w-lg max-h-[90vh] overflow-y-auto">
//           <DialogHeader>
//             <DialogTitle className="text-xl font-semibold text-white">
//               Edit Profile
//             </DialogTitle>
//             <DialogDescription className="text-sm text-gray-400">
//               Update your profile information
//             </DialogDescription>
//           </DialogHeader>
//           <FanProfileEditForm
//             initialUser={userData}
//             onSuccess={() => {
//               setIsEditDialogOpen(false);
//               if (onRefresh) {
//                 onRefresh();
//               }
//             }}
//             onCancel={() => setIsEditDialogOpen(false)}
//           />
//         </DialogContent>
//       </Dialog>
//       {error && (
//         <div className="text-xs text-red-400 flex items-center gap-2">
//           <span>⚠️ {error}</span>
//           <button onClick={reload} className="underline hover:text-red-300">
//             Retry
//           </button>
//         </div>
//       )}
//     </div>

//   );
// }

"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Settings, ExternalLink, Receipt, ChevronLeft, ChevronRight, Loader2, Filter, ChevronDown, ChevronUp, ChevronsLeft, ChevronsRight } from "lucide-react";
import { StatusAvatar } from "@/components/ui/StatusAvatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import FanProfileEditForm from "@/app/fan/dashboard/profile/FanProfileEditForm";
import { SOLANA_NETWORK } from "@/lib/config/solana";
import { useProfileImage } from "@/hooks/useProfileImage";
import { useTransactionHistory } from "./hooks/useTransactionHistory";
import { useTransactionStats } from "./hooks/useTransactionStats";
import { api } from "@/lib/api/services";

export function ProfileTab({ fan, fanData, onRefresh }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [status, setStatus] = useState("active");
  
  // Initialize pagination from URL query params
  const pageFromUrl = parseInt(searchParams.get('page') || '1', 10);
  const pageSizeFromUrl = parseInt(searchParams.get('pageSize') || '10', 10);
  const typeFromUrl = searchParams.get('type') || null;
  
  const [currentPage, setCurrentPage] = useState(pageFromUrl);
  const [itemsPerPage, setItemsPerPage] = useState(pageSizeFromUrl);
  const [transactionTypeFilter, setTransactionTypeFilter] = useState(typeFromUrl);
  const [isTransactionHistoryOpen, setIsTransactionHistoryOpen] = useState(false); // Collapsed by default
  const [showHeaderTitle, setShowHeaderTitle] = useState(true); // Show title when collapsed
  const [goToPageInput, setGoToPageInput] = useState('');

  // Fetch transaction history from backend
  const { data: transactionData, loading: transactionsLoading, error: transactionsError, refetch: refetchTransactions } = useTransactionHistory(
    currentPage,
    itemsPerPage,
    transactionTypeFilter
  );

  // Fetch transaction statistics
  const { stats, loading: statsLoading, error: statsError, refetch: refetchStats } = useTransactionStats();

  // Set auth token in cookie for secure API routes (profile images)
  useEffect(() => {
    const authToken = typeof window !== 'undefined' 
      ? sessionStorage.getItem('token') 
      : null;
    
    if (authToken && typeof document !== 'undefined') {
      const isSecure = window.location.protocol === 'https:';
      document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
    }
  }, []);

  // 🔒 SECURE IMAGE LOADING - Get profile image with base64 (no blob URLs)
  const { imageUrl, isLoading: imageLoading, error: imageError, reload: reloadImage } = useProfileImage({ 
    returnObject: true,
    fallback: '/default-avatar.png',
    autoRefresh: true
  });

  // Prepare user data for the form
  const userData = {
    firstName: fanData?.firstName || fan.name?.split(" ")[0] || "",
    lastName: fanData?.lastName || fan.name?.split(" ").slice(1).join(" ") || "",
    username: fanData?.username || "",
    bio: fanData?.bio || "",
    profileImage: fanData?.profileImage || fan.avatar || "",
  };

  // Update URL query params when page, pageSize or filter changes
  const updateQueryParams = (page, pageSize, type) => {
    const params = new URLSearchParams();
    if (page > 1) {
      params.set('page', page.toString());
    }
    if (pageSize !== 10) {
      params.set('pageSize', pageSize.toString());
    }
    if (type) {
      params.set('type', type);
    }
    
    const queryString = params.toString();
    const newUrl = queryString ? `?${queryString}` : window.location.pathname;
    router.replace(newUrl, { scroll: false });
  };

  // Handle go to page
  const handleGoToPage = () => {
    const page = parseInt(goToPageInput, 10);
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      updateQueryParams(page, itemsPerPage, transactionTypeFilter);
      setGoToPageInput('');
    }
  };

  // Handle page size change
  const handlePageSizeChange = (newPageSize) => {
    setItemsPerPage(newPageSize);
    setCurrentPage(1); // Reset to page 1 when page size changes
    updateQueryParams(1, newPageSize, transactionTypeFilter);
  };

  // Update state when URL params change (e.g., browser back/forward)
  useEffect(() => {
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('pageSize') || '10', 10);
    const type = searchParams.get('type') || null;
    
    if (page !== currentPage) {
      setCurrentPage(page);
    }
    if (pageSize !== itemsPerPage) {
      setItemsPerPage(pageSize);
    }
    if (type !== transactionTypeFilter) {
      setTransactionTypeFilter(type);
    }
  }, [searchParams]);

  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get transaction type label
  const getTypeLabel = (type) => {
    switch (type) {
      case 'subscription': return 'Subscription';
      case 'ppv': return 'PPV Purchase';
      case 'tip': return 'Tip';
      default: return type;
    }
  };

  // Get transaction type badge color
  const getTypeBadgeColor = (type) => {
    switch (type) {
      case 'subscription': return 'bg-blue-500/20 text-blue-300';
      case 'ppv': return 'bg-purple-500/20 text-purple-300';
      case 'tip': return 'bg-yellow-500/20 text-yellow-300';
      default: return 'bg-gray-500/20 text-gray-300';
    }
  };

  // Get status badge color
  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'success': return 'bg-green-500/20 text-green-300';
      case 'pending': return 'bg-yellow-500/20 text-yellow-300';
      case 'processing': return 'bg-blue-500/20 text-blue-300';
      case 'failed': return 'bg-red-500/20 text-red-300';
      case 'refunded': return 'bg-gray-500/20 text-gray-300';
      default: return 'bg-gray-500/20 text-gray-300';
    }
  };

  // Get blockchain explorer URL
  const getBlockchainUrl = (txHash, chainNetwork) => {
    if (chainNetwork === 'solana') {
      const cluster = SOLANA_NETWORK === 'mainnet' ? 'mainnet-beta' : SOLANA_NETWORK;
      return `https://solscan.io/tx/${txHash}?cluster=${cluster}`;
    }
    // Add other networks as needed
    return `https://solscan.io/tx/${txHash}`;
  };

  // Get profile image URL for creator
  const getCreatorProfileImageUrl = (creatorId) => {
    if (!creatorId) return null;
    return `/api/profile-image?userId=${creatorId}`;
  };

  // Extract transaction data
  const transactions = transactionData?.items || [];
  const totalPages = transactionData?.totalPages || 0;
  const totalTransactions = transactionData?.total || 0;
  const startIndex = transactionData ? (currentPage - 1) * itemsPerPage + 1 : 0;
  const endIndex = transactionData ? Math.min(currentPage * itemsPerPage, totalTransactions) : 0;

  // Pagination handlers
  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const goToPrevious = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
  };

  const goToNext = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
  };

  // Handle successful profile update
  const handleProfileUpdateSuccess = () => {
    setIsEditDialogOpen(false);
    
    // Reload the profile image to get the new one
    reloadImage();
    
    if (onRefresh) {
      onRefresh();
    }
  };

  return (
    <div className="mt-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
      >
        <div className="flex justify-center">
          <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-linear-to-br from-white/15 via-white/5 to-transparent p-10 text-center shadow-[0_30px_80px_rgba(15,10,40,0.45)] backdrop-blur-2xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="flex flex-col items-center gap-6"
            >
              {/* 🔒 SECURE Avatar with Status Indicator */}
              <StatusAvatar
                src={imageUrl}
                alt={fan.name}
                initials={fan.name.charAt(0)}
                status={status}
                size="lg"
                isLoading={imageLoading}
                onError={(e) => {
                  console.error('[ProfileTab] Image load error:', imageError);
                  // StatusAvatar will show initials on error
                }}
                // 🔒 Security attributes to prevent copying
                onContextMenu={(e) => e.preventDefault()} // Block right-click
                draggable={false} // Block drag
                style={{ userSelect: 'none' }} // Block selection
              />

              {/* Show error message if image failed to load */}
              {imageError && (
                <div className="text-xs text-red-400 flex items-center gap-2">
                  <span>⚠️ {imageError}</span>
                  <button 
                    onClick={reloadImage}
                    className="underline hover:text-red-300 transition-colors"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div>
                <h2 className="text-3xl font-semibold text-white">{fan.name}</h2>
              </div>

              {/* Status Toggle Control */}
              <div className="flex items-center gap-3 rounded-full bg-white/10 border border-white/20 p-1 shadow-lg backdrop-blur-xl">
                <button
                  onClick={() => setStatus("active")}
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                    status === "active"
                      ? "bg-linear-to-r from-green-500 to-emerald-500 text-white shadow-[0_0_15px_rgba(34,197,94,0.5)]"
                      : "text-white/70 hover:text-white hover:bg-white/5"
                  }`}
                >
                  Active
                </button>
                <button
                  onClick={() => setStatus("inactive")}
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                    status === "inactive"
                      ? "bg-linear-to-r from-gray-600 to-gray-700 text-white shadow-[0_0_10px_rgba(107,114,128,0.4)]"
                      : "text-white/70 hover:text-white hover:bg-white/5"
                  }`}
                >
                  Inactive
                </button>
              </div>

              <div className="grid w-full gap-4 md:grid-cols-3">
                {[
                  { 
                    label: "Total Spent", 
                    value: stats?.totalSpentUsd 
                      ? `$${parseFloat(stats.totalSpentUsd).toFixed(2)}`
                      : stats?.totalSpentCrypto
                      ? `${parseFloat(stats.totalSpentCrypto).toFixed(4)}`
                      : "$0.00",
                    loading: statsLoading
                  },
                  { 
                    label: "Subscriptions", 
                    value: stats?.subscriptionsCount?.toString() || "0",
                    loading: statsLoading
                  },
                  { 
                    label: "Transactions", 
                    value: stats?.totalTransactions?.toString() || "0",
                    loading: statsLoading
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-white/10 py-5 shadow-inner shadow-white/10"
                  >
                    {stat.loading ? (
                      <Loader2 className="h-6 w-6 animate-spin text-white mx-auto" />
                    ) : (
                      <p className="text-2xl font-semibold text-white">{stat.value}</p>
                    )}
                    <p className="text-sm text-white/70 mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>

              <Button
                onClick={() => setIsEditDialogOpen(true)}
                className="mt-2 w-full rounded-lg bg-linear-to-r from-[#a855f7] to-[#ec4899] py-3 px-85 text-lg font-semibold text-white shadow-[0_20px_40px_rgba(236,72,153,0.45)] flex items-center justify-center gap-2"
              >
                <Settings className="w-5 h-5" />
                Edit Profile
              </Button>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* Transaction History - Collapsible */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2, ease: "easeInOut" }}
        className="mt-8"
      >
        <div className="flex justify-center">
          <div className="w-full max-w-7xl rounded-2xl border border-white/15 bg-linear-to-br from-white/15 via-white/5 to-transparent shadow-[0_30px_80px_rgba(15,10,40,0.45)] backdrop-blur-2xl overflow-hidden">
            {/* Clickable Header */}
            <button
              onClick={() => {
                if (isTransactionHistoryOpen) {
                  // When closing: hide title immediately, then close table
                  setShowHeaderTitle(false);
                  setTimeout(() => {
                    setIsTransactionHistoryOpen(false);
                    // Show title after animation completes (300ms)
                    setTimeout(() => setShowHeaderTitle(true), 300);
                  }, 50);
                } else {
                  // When opening: hide title immediately, then open table
                  setShowHeaderTitle(false);
                  setIsTransactionHistoryOpen(true);
                }
              }}
              className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                {showHeaderTitle && !isTransactionHistoryOpen && (
                  <>
                    <h3 className="text-lg font-semibold text-white">Transaction History</h3>
                    {totalTransactions > 0 && (
                      <span className="text-xs text-white/60">({totalTransactions})</span>
                    )}
                  </>
                )}
              </div>
              <motion.div
                animate={{ rotate: isTransactionHistoryOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="h-5 w-5 text-white/70" />
              </motion.div>
            </button>

            {/* Collapsible Content */}
            <AnimatePresence>
              {isTransactionHistoryOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="p-4 pt-0">
                    <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
                      {/* Transaction History Title */}
                      <div className="flex items-center gap-2">
                        <Receipt className="h-4 w-4 text-purple-400" />
                        <h3 className="text-lg font-semibold text-white">Transaction History</h3>
                        {totalTransactions > 0 && (
                          <span className="text-xs text-white/60">({totalTransactions})</span>
                        )}
                      </div>
                      
                      {/* Filter and Pagination Info */}
                      <div className="flex items-center gap-3">
                        {/* Transaction Type Filter */}
                        <Select value={transactionTypeFilter || "all"} onValueChange={(value) => {
                          const newType = value === "all" ? null : value;
                          setTransactionTypeFilter(newType);
                          setCurrentPage(1); // Reset to page 1 when filter changes
                          updateQueryParams(1, itemsPerPage, newType);
                        }}>
                          <SelectTrigger className="w-[140px] bg-white/5 border-white/10 text-white text-xs h-8">
                            <Filter className="h-3 w-3 mr-2" />
                            <SelectValue placeholder="All Types" />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-900 border-white/10 text-white">
                            <SelectItem value="all">All Types</SelectItem>
                            <SelectItem value="subscription">Subscriptions</SelectItem>
                            <SelectItem value="ppv">PPV</SelectItem>
                          </SelectContent>
                        </Select>
                        {totalTransactions > 0 && (
                          <p className="text-xs text-white/60 whitespace-nowrap">
                            Showing {startIndex}-{endIndex} of {totalTransactions}
                          </p>
                        )}
                      </div>
                    </div>

            {/* Loading State */}
            {transactionsLoading && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
              </div>
            )}

            {/* Error State */}
            {transactionsError && !transactionsLoading && (
              <div className="text-center py-8 text-red-400">
                <p className="text-sm">{transactionsError}</p>
                <Button
                  onClick={() => refetchTransactions()}
                  className="mt-2 bg-white/5 hover:bg-white/10 text-white"
                  size="sm"
                >
                  Retry
                </Button>
              </div>
            )}

            {/* Empty State */}
            {!transactionsLoading && !transactionsError && transactions.length === 0 && (
              <div className="text-center py-12 text-white/60">
                <Receipt className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No transactions found</p>
              </div>
            )}

            {/* Transaction List - Table Format */}
            {!transactionsLoading && !transactionsError && transactions.length > 0 && (
              <>
                <div className="overflow-x-auto min-h-[180px]">
                  <table className="w-full border-collapse min-w-[800px]">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th className="text-left py-2 px-3 text-xs font-semibold text-white/70 uppercase tracking-wider">Creator</th>
                        <th className="text-left py-2 px-3 text-xs font-semibold text-white/70 uppercase tracking-wider">Type</th>
                        <th className="text-left py-2 px-3 text-xs font-semibold text-white/70 uppercase tracking-wider">Status</th>
                        <th className="text-right py-2 px-3 text-xs font-semibold text-white/70 uppercase tracking-wider">Amount</th>
                        <th className="text-left py-2 px-3 text-xs font-semibold text-white/70 uppercase tracking-wider whitespace-nowrap">Date</th>
                        <th className="text-left py-2 px-3 text-xs font-semibold text-white/70 uppercase tracking-wider min-w-[200px]">Hash</th>
                        <th className="text-center py-2 px-3 text-xs font-semibold text-white/70 uppercase tracking-wider w-10"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tx, index) => (
                        <motion.tr
                          key={tx.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="border-b border-white/5 hover:bg-white/5 transition-colors"
                        >
                          {/* Creator */}
                          <td className="py-2.5 px-3">
                            {tx.creator && (
                              <div className="flex items-center gap-2">
                                {tx.creator.profileImage ? (
                                  <img
                                    src={getCreatorProfileImageUrl(tx.creator.id)}
                                    alt={tx.creator.username || 'Creator'}
                                    className="h-6 w-6 rounded-full object-cover"
                                    onError={(e) => {
                                      e.target.style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <div className="h-6 w-6 rounded-full bg-purple-500/20 flex items-center justify-center text-xs text-purple-300 shrink-0">
                                    {(tx.creator.username || tx.creator.email || 'C').charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <span className="text-sm font-medium text-white truncate max-w-[120px]">
                                  {tx.creator.username || tx.creator.email || 'Creator'}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Type */}
                          <td className="py-2.5 px-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${getTypeBadgeColor(tx.transactionType)}`}>
                              {getTypeLabel(tx.transactionType)}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-2.5 px-3">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusBadgeColor(tx.status)}`}>
                              {tx.status}
                            </span>
                          </td>

                          {/* Amount */}
                          <td className="py-2.5 px-3 text-right">
                            <div className="flex flex-col items-end">
                              <span className="text-sm font-semibold text-white">
                                {parseFloat(tx.amountCrypto).toFixed(2)} {tx.cryptoSymbol}
                              </span>
                              {tx.amountUsd && (
                                <span className="text-xs text-white/60">
                                  ${parseFloat(tx.amountUsd).toFixed(2)}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Date */}
                          <td className="py-2.5 px-3">
                            <span className="text-xs text-white/70">
                              {formatDate(tx.createdAt)}
                            </span>
                          </td>

                          {/* Hash */}
                          <td className="py-2.5 px-3">
                            <span className="text-xs font-mono text-white/60 whitespace-nowrap overflow-hidden text-ellipsis block max-w-[200px]">
                              {tx.txHash}
                            </span>
                          </td>

                          {/* External Link */}
                          <td className="py-2.5 px-3 text-center">
                            {tx.txHash && (
                              <a
                                href={getBlockchainUrl(tx.txHash, tx.chainNetwork)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-purple-400 hover:text-purple-300 transition-colors inline-block"
                                title="View on Blockchain"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            )}
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="mt-4 pt-4 border-t border-white/10 space-y-4">
                  {/* Page Size Selector and Go to Page - Responsive */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-white/70 whitespace-nowrap">Items per page:</span>
                      <Select value={itemsPerPage.toString()} onValueChange={(value) => handlePageSizeChange(parseInt(value, 10))}>
                        <SelectTrigger className="w-[80px] bg-white/5 border-white/10 text-white text-xs h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-white/10 text-white">
                          <SelectItem value="10">10</SelectItem>
                          <SelectItem value="20">20</SelectItem>
                          <SelectItem value="50">50</SelectItem>
                          <SelectItem value="100">100</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Go to Page - Hidden on mobile */}
                    {totalPages > 1 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-white/70 whitespace-nowrap hidden sm:inline">Go to page:</span>
                        <input
                          type="number"
                          min="1"
                          max={totalPages}
                          value={goToPageInput}
                          onChange={(e) => setGoToPageInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleGoToPage();
                            }
                          }}
                          placeholder={currentPage.toString()}
                          className="w-16 px-2 py-1 text-xs bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                        />
                        <Button
                          onClick={handleGoToPage}
                          disabled={transactionsLoading || !goToPageInput}
                          className="px-3 py-1 h-8 text-xs bg-white/5 hover:bg-white/10 border border-white/10 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap"
                        >
                          Go
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Pagination Buttons - Responsive */}
                  {totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      {/* All pagination controls in one line */}
                      <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
                        {/* First/Previous Buttons */}
                        <div className="flex items-center gap-1">
                          <Button
                            onClick={() => {
                              setCurrentPage(1);
                              updateQueryParams(1, itemsPerPage, transactionTypeFilter);
                            }}
                            disabled={currentPage === 1 || transactionsLoading}
                            className="flex items-center justify-center px-2 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all text-xs min-w-[32px]"
                            title="First page"
                          >
                            <ChevronsLeft className="h-3 w-3 sm:h-4 sm:w-4" />
                          </Button>
                          <Button
                            onClick={() => {
                              const newPage = Math.max(1, currentPage - 1);
                              setCurrentPage(newPage);
                              updateQueryParams(newPage, itemsPerPage, transactionTypeFilter);
                            }}
                            disabled={currentPage === 1 || transactionsLoading}
                            className="flex items-center justify-center px-2 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all text-xs min-w-[32px]"
                            title="Previous page"
                          >
                            <ChevronLeft className="h-3 w-3 sm:h-4 sm:w-4" />
                          </Button>
                        </div>

                        {/* Page Info */}
                        <span className="text-xs text-white/60 whitespace-nowrap px-2">
                          Page {currentPage} of {totalPages}
                        </span>

                        {/* Page Numbers */}
                        <div className="flex items-center gap-1">
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                            if (
                              page === 1 ||
                              page === totalPages ||
                              (page >= currentPage - 1 && page <= currentPage + 1)
                            ) {
                              return (
                                <button
                                  key={page}
                                  onClick={() => {
                                    setCurrentPage(page);
                                    updateQueryParams(page, itemsPerPage, transactionTypeFilter);
                                  }}
                                  disabled={transactionsLoading}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed min-w-[32px] ${
                                    currentPage === page
                                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30'
                                      : 'bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10'
                                  }`}
                                >
                                  {page}
                                </button>
                              );
                            } else if (
                              page === currentPage - 2 ||
                              page === currentPage + 2
                            ) {
                              return (
                                <span key={page} className="text-white/40 px-1 text-xs">
                                  ...
                                </span>
                              );
                            }
                            return null;
                          })}
                        </div>

                        {/* Next/Last Buttons */}
                        <div className="flex items-center gap-1">
                          <Button
                            onClick={() => {
                              const newPage = Math.min(totalPages, currentPage + 1);
                              setCurrentPage(newPage);
                              updateQueryParams(newPage, itemsPerPage, transactionTypeFilter);
                            }}
                            disabled={currentPage === totalPages || transactionsLoading}
                            className="flex items-center justify-center px-2 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all text-xs min-w-[32px]"
                            title="Next page"
                          >
                            <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4" />
                          </Button>
                          <Button
                            onClick={() => {
                              setCurrentPage(totalPages);
                              updateQueryParams(totalPages, itemsPerPage, transactionTypeFilter);
                            }}
                            disabled={currentPage === totalPages || transactionsLoading}
                            className="flex items-center justify-center px-2 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all text-xs min-w-[32px]"
                            title="Last page"
                          >
                            <ChevronsRight className="h-3 w-3 sm:h-4 sm:w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Edit Profile Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-black/95 text-white border border-white/10 backdrop-blur-2xl rounded-2xl shadow-xl p-6 sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-white">
              Edit Profile
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-400">
              Update your profile information
            </DialogDescription>
          </DialogHeader>
          <FanProfileEditForm
            initialUser={userData}
            onSuccess={handleProfileUpdateSuccess}
            onCancel={() => setIsEditDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}