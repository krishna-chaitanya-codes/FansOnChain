"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Heart, User, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * MobileBottomNav Component
 * 
 * Modern bottom navigation bar for mobile devices only.
 * Provides quick access to Discover, Subscriptions, Profile, and Search Creators.
 * Hidden on desktop/tablet screens.
 */
export function MobileBottomNav({ onSearchToggle }) {
  const pathname = usePathname();
  const [isSearchActive, setIsSearchActive] = useState(false);

  const navItems = [
    {
      href: "/fan/dashboard/discover",
      label: "Discover",
      icon: Compass,
      activePaths: ["/fan/dashboard/discover"],
    },
    {
      href: "/fan/dashboard/subscriptions",
      label: "Subscriptions",
      icon: Heart,
      activePaths: ["/fan/dashboard/subscriptions"],
    },
    {
      href: "#",
      label: "Search",
      icon: Search,
      isAction: true, // Opens search view instead of navigating
      activePaths: [],
    },
    {
      href: "/fan/dashboard/profile",
      label: "Profile",
      icon: User,
      activePaths: ["/fan/dashboard/profile"],
    },
  ];

  // Listen for search events
  useEffect(() => {
    const handleOpenSearch = () => setIsSearchActive(true);
    const handleCloseSearch = () => setIsSearchActive(false);
    
    window.addEventListener("fan-dashboard:open-search", handleOpenSearch);
    window.addEventListener("fan-dashboard:close-search", handleCloseSearch);
    
    return () => {
      window.removeEventListener("fan-dashboard:open-search", handleOpenSearch);
      window.removeEventListener("fan-dashboard:close-search", handleCloseSearch);
    };
  }, []);

  const isActive = (item) => {
    if (item.isAction) return isSearchActive;
    return item.activePaths.some((path) => pathname?.startsWith(path));
  };

  const handleSearchClick = (e) => {
    e.preventDefault();
    const newState = !isSearchActive;
    setIsSearchActive(newState);
    if (onSearchToggle) {
      onSearchToggle(newState);
    }
    if (typeof window !== "undefined") {
      if (newState) {
        window.dispatchEvent(new CustomEvent("fan-dashboard:open-search"));
      } else {
        window.dispatchEvent(new CustomEvent("fan-dashboard:close-search"));
      }
    }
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
                {item.isAction ? (
                  <button
                    onClick={handleSearchClick}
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
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    onClick={() => {
                      // Close search when navigating to other tabs
                      if (isSearchActive) {
                        setIsSearchActive(false);
                        if (onSearchToggle) onSearchToggle(false);
                        window.dispatchEvent(new CustomEvent("fan-dashboard:close-search"));
                      }
                    }}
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
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

