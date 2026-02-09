"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Heart, Calendar } from "lucide-react";

/**
 * FloatingActions Component - Mobile Only
 * 
 * Provides quick access to Subscriptions, Following, and Upcoming Renewals
 * via floating action buttons at the bottom of the screen.
 * Only visible on mobile devices (max-width: 640px).
 */
export function FloatingActions({
  activeSection,
  onSectionChange,
  subscriptionsCount = 0,
  followingCount = 0,
  renewalsCount = 0,
}) {
  const actions = [
    {
      id: 'subscriptions',
      icon: Crown,
      label: 'Subscriptions',
      count: subscriptionsCount,
      color: 'from-purple-500 to-pink-500',
      glowColor: 'rgba(168, 85, 247, 0.4)',
    },
    {
      id: 'following',
      icon: Heart,
      label: 'Following',
      count: followingCount,
      color: 'from-pink-500 to-rose-500',
      glowColor: 'rgba(236, 72, 153, 0.4)',
    },
    {
      id: 'renewals',
      icon: Calendar,
      label: 'Renewals',
      count: renewalsCount,
      color: 'from-blue-500 to-purple-500',
      glowColor: 'rgba(59, 130, 246, 0.4)',
    },
  ];

  const handleActionClick = (actionId) => {
    if (activeSection === actionId) {
      // Close if already active
      onSectionChange(null);
    } else {
      // Open new section
      onSectionChange(actionId);
    }
  };

  return (
    <>
      {/* Mobile Only - Floating Action Buttons */}
      {/* Positioned above the floating footer (footer is ~56px tall + 12px margin = 68px, so we use 88px from bottom) */}
      <div className="lg:hidden fixed right-4 z-[60] flex flex-col items-end gap-3" style={{ bottom: '88px', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {/* Action Buttons */}
        <AnimatePresence>
          {actions.map((action, index) => {
            const Icon = action.icon;
            const isActive = activeSection === action.id;
            
            return (
              <motion.button
                key={action.id}
                initial={{ opacity: 0, scale: 0, y: 20 }}
                animate={{ 
                  opacity: 1, 
                  scale: 1, 
                  y: 0,
                  x: isActive ? -8 : 0,
                }}
                exit={{ opacity: 0, scale: 0, y: 20 }}
                transition={{ 
                  delay: index * 0.1,
                  type: "spring",
                  stiffness: 300,
                  damping: 25,
                }}
                onClick={() => handleActionClick(action.id)}
                className={`
                  relative w-11 h-11 sm:w-12 sm:h-12 rounded-full
                  flex items-center justify-center
                  shadow-lg transition-all duration-300
                  ${isActive 
                    ? `bg-gradient-to-br ${action.color} scale-110` 
                    : 'bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/15'
                  }
                `}
                style={{
                  boxShadow: isActive 
                    ? `0 8px 24px ${action.glowColor}, 0 0 0 2px rgba(255, 255, 255, 0.1)`
                    : '0 4px 12px rgba(0, 0, 0, 0.3)',
                }}
                aria-label={action.label}
              >
                <Icon 
                  className={`w-4.5 h-4.5 sm:w-5 sm:h-5 transition-colors ${
                    isActive ? 'text-white' : 'text-white/80'
                  }`}
                  strokeWidth={isActive ? 2.5 : 2}
                />
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Active Indicator Line */}
      {activeSection && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="lg:hidden fixed right-4 w-1 h-12 bg-gradient-to-t from-purple-500 via-pink-500 to-transparent rounded-full z-[55]"
          style={{
            bottom: '100px',
            boxShadow: '0 0 12px rgba(168, 85, 247, 0.6)',
          }}
        />
      )}
    </>
  );
}

