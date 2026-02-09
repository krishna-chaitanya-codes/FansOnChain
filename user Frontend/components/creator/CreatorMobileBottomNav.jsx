"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Video, CreditCard, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

/**
 * CreatorMobileBottomNav Component
 * 
 * Modern bottom navigation bar for mobile devices only.
 * Provides quick access to Overview, Content, Analytics, and Subscriptions.
 * Hidden on desktop/tablet screens.
 */
export function CreatorMobileBottomNav() {
  const pathname = usePathname();

  const navItems = [
    {
      href: "/creator/overview",
      label: "Overview",
      icon: BarChart3,
      activePaths: ["/creator/overview"],
    },
    {
      href: "/creator/content",
      label: "Content",
      icon: Video,
      activePaths: ["/creator/content"],
    },
    {
      href: "/creator/analytics",
      label: "Analytics",
      icon: TrendingUp,
      activePaths: ["/creator/analytics"],
    },
    {
      href: "/creator/subscriptions",
      label: "Subscriptions",
      icon: CreditCard,
      activePaths: ["/creator/subscriptions"],
    },
  ];

  const isActive = (item) => {
    return item.activePaths.some((path) => pathname?.startsWith(path));
  };

  return (
    <nav 
      className="md:hidden fixed bottom-0 left-0 right-0 z-50"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {/* Full-width Navigation Bar Container */}
      <div
        className="relative w-full bg-gradient-to-t from-[#1a0b2e] via-[#271545] to-[#1a0b2e] border-t border-white/10 backdrop-blur-xl"
        style={{
          boxShadow: "0 -4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.1)",
          minHeight: '56px',
        }}
      >
        {/* Top border glow effect */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent" />
        
        <div className="flex items-center justify-around px-2 py-1.5">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const active = isActive(item);
            
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                className="flex-1 flex flex-col items-center justify-center min-w-0"
              >
                <Link
                  href={item.href}
                  className="flex flex-col items-center justify-center gap-0.5 w-full py-0.5 rounded-lg transition-all duration-200 active:scale-95"
                  aria-label={item.label}
                >
                  <div
                    className={`relative p-1 rounded-lg transition-all duration-200 ${
                      active
                        ? "bg-gradient-to-br from-purple-500/25 to-pink-500/25"
                        : "hover:bg-white/5"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 transition-all duration-200 ${
                        active
                          ? "text-purple-300 scale-105"
                          : "text-white/70"
                      }`}
                      strokeWidth={active ? 2.5 : 2}
                    />
                    {active && (
                      <motion.div
                        layoutId="activeIndicator"
                        initial={false}
                        className="absolute inset-0 rounded-lg bg-gradient-to-br from-purple-500/30 to-pink-500/30 blur-sm -z-10"
                        transition={{ type: "spring", stiffness: 400, damping: 25, duration: 0.2 }}
                      />
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-medium transition-all duration-200 whitespace-nowrap ${
                      active ? "text-purple-300" : "text-white/65"
                    }`}
                    style={{ lineHeight: '1.1', letterSpacing: '0.01em' }}
                  >
                    {item.label}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

