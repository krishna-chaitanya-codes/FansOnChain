"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { SubscriptionList } from "./SubscriptionList";
import { Followers } from "./Followers";
import { UpcomingRenewals } from "./UpcomingRenewals";

/**
 * MobileBottomSheet Component
 * 
 * Displays a bottom sheet overlay on mobile with the selected section content.
 * Slides up from bottom with smooth animation.
 */
export function MobileBottomSheet({
  isOpen,
  section,
  onClose,
  // Subscriptions props
  subscriptions,
  selectedCreatorId,
  onSelectCreator,
  // Following props
  following,
  followingLoading,
  onSelectFollowingCreator,
  // Renewals props
  renewals,
  renewalsLoading,
}) {
  return (
    <AnimatePresence>
      {isOpen && section && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="lg:hidden fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
          />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ 
              type: "spring",
              damping: 30,
              stiffness: 300,
            }}
            className="lg:hidden fixed left-0 right-0 z-[61] bg-gradient-to-b from-[#1a0b2e] via-[#271545] to-[#1a0b2e] rounded-t-3xl shadow-2xl border-t border-white/10"
            style={{
              bottom: '56px', // Position flush with footer (matches footer minHeight exactly)
              maxHeight: 'calc(100vh - 76px)', // Account for footer height (56px) and top spacing (20px)
              boxShadow: '0 -8px 32px rgba(0, 0, 0, 0.5), 0 -4px 16px rgba(168, 85, 247, 0.2)',
              marginBottom: '0', // Ensure no additional margin
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Handle Bar */}
            <div className="flex items-center justify-center pt-3 pb-2">
              <div className="w-12 h-1.5 bg-white/20 rounded-full" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-6 pb-4 border-b border-white/10">
              <h2 className="text-lg font-semibold text-white">
                {section === 'subscriptions' && 'Subscriptions'}
                {section === 'following' && 'Following'}
                {section === 'renewals' && 'Upcoming Renewals'}
              </h2>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4 text-white/80" />
              </button>
            </div>

            {/* Content */}
            <div className="mobile-bottom-sheet-scroll overflow-y-auto px-4 py-4" style={{ maxHeight: 'calc(100vh - 180px)' }}>
              {section === 'subscriptions' && (
                <SubscriptionList
                  subscriptions={subscriptions}
                  selectedCreatorId={selectedCreatorId}
                  onSelectCreator={(creatorOrId) => {
                    onSelectCreator(creatorOrId);
                    // Close sheet after selection
                    setTimeout(() => onClose(), 300);
                  }}
                />
              )}

              {section === 'following' && (
                <Followers
                  following={following}
                  isLoading={followingLoading}
                  selectedCreatorId={selectedCreatorId}
                  onSelectCreator={(creator) => {
                    onSelectFollowingCreator(creator);
                    // Close sheet after selection
                    setTimeout(() => onClose(), 300);
                  }}
                />
              )}

              {section === 'renewals' && (
                <UpcomingRenewals
                  renewals={renewals}
                  isLoading={renewalsLoading}
                />
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

