"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Flame, ChevronRight, ChevronLeft, Heart } from "lucide-react";
import { TrendingCreatorCard } from "./TrendingCreatorCard";

/**
 * TrendingCreatorsPreview Component
 * 
 * Displays the first 4 trending creators in a grid layout with a "View All" button
 * that navigates to the full trending creators page.
 * 
 * Reference design: adult-content-homepage trending-creators.tsx
 * 
 * Features:
 * - Shows top 4 trending creators
 * - Responsive grid layout with glass morphism
 * - "View All" button to navigate to full view
 * - Loading and error states with skeleton cards
 * - Empty state handling
 * - Animated icon header with gradient
 * 
 * @param {Array} creators - Array of creator objects
 * @param {boolean} isLoading - Loading state
 * @param {Error} error - Error state
 */
export function TrendingCreatorsPreview({
  creators = [],
  isLoading = false,
  error = null,
  onSubscriptionSuccess,
  onFollowSuccess,
}) {
  const router = useRouter();
  
  // Set auth token in cookie for secure content media access
  useEffect(() => {
    const authToken = typeof window !== 'undefined' 
      ? sessionStorage.getItem('token') 
      : null;
    
    if (authToken && typeof document !== 'undefined') {
      const isSecure = window.location.protocol === 'https:';
      document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
    }
  }, []);
  
  // Show only first 4 creators for preview (or 5 on larger screens)
  const previewCreators = creators.slice(0, 4);
  const hasMoreCreators = creators.length > 4;

  // Skeleton loading component - Reference design style with glass morphism
  const SkeletonCard = () => (
    <div className="rounded-3xl overflow-hidden glass-strong hover-lift transition-all duration-500">
      {/* Image skeleton with aspect ratio matching reference */}
      <div className="relative aspect-[5/6] bg-white/10 animate-pulse">
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute bottom-4 left-4 flex items-center gap-3">
          {/* Avatar skeleton with glow effect */}
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-pink-500/30 via-purple-500/30 to-blue-500/30 blur-md animate-pulse" />
            <div className="relative w-14 h-14 rounded-full bg-white/20 animate-pulse border-2 border-white/30" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-28 bg-white/25 rounded-full animate-pulse" />
            <div className="h-3 w-20 bg-white/15 rounded-full animate-pulse" />
          </div>
        </div>
      </div>
      
      {/* Content skeleton - matches padding and styling */}
      <div className="p-5 space-y-4">
        {/* Stats skeleton */}
        <div className="flex justify-between items-baseline">
          <div className="space-y-2">
            <div className="h-3 w-20 bg-white/15 rounded-full animate-pulse" />
            <div className="h-5 w-16 bg-white/25 rounded-full animate-pulse" />
          </div>
          <div className="space-y-2 text-right">
            <div className="h-3 w-16 bg-white/15 rounded-full animate-pulse" />
            <div className="h-8 w-20 bg-gradient-to-r from-pink-500/30 to-purple-500/30 rounded-full animate-pulse" />
          </div>
        </div>
        {/* Button skeleton - matches reference style */}
        <div className="flex gap-2">
          <div className="flex-1 h-10 bg-gradient-to-r from-purple-500/30 to-pink-500/30 rounded-full animate-pulse" />
          <div className="w-10 h-10 bg-white/15 rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  );

  // Loading state - Reference design with glass morphism skeleton cards
  if (isLoading) {
    return (
      <section className="relative mb-8 md:mb-12 lg:mb-16 pb-0 pt-1 md:pt-0">
        <div className="relative z-10 max-w-[1800px] mx-auto">
          {/* Title section - Reference style with animated icon container */}
          <div className="mb-6 md:mb-8 flex items-center justify-between px-4 md:px-6">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="relative w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl overflow-hidden flex-shrink-0">
                <div className="absolute inset-0 bg-gradient-to-br from-red-500 via-orange-500 to-yellow-500 animate-gradient blur-sm" />
                <div className="relative w-full h-full glass-strong flex items-center justify-center backdrop-blur-xl border border-white/20 shadow-2xl shadow-orange-500/30">
                  <Flame className="w-5 h-5 md:w-7 md:h-7 text-white animate-pulse" />
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl md:text-3xl font-black text-white text-balance leading-tight md:leading-normal">All Creators</h2>
                <p className="text-xs md:text-sm text-white/60 mt-0.5 md:mt-0">Loading creators...</p>
              </div>
            </div>
          </div>
          
          {/* Loading skeleton grid */}
          <div className="grid gap-4 md:gap-6 lg:grid-cols-4 md:grid-cols-2 sm:grid-cols-1 px-4 md:px-6">
            {[...Array(4)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Error state - Reference design with glass morphism
  if (error) {
    return (
      <section className="relative mb-8 md:mb-12 lg:mb-16 pb-0 pt-1 md:pt-0">
        <div className="relative z-10 max-w-[1800px] mx-auto">
          <div className="mb-6 md:mb-8 flex items-center justify-between px-4 md:px-6">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="relative w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl overflow-hidden flex-shrink-0">
                <div className="absolute inset-0 bg-gradient-to-br from-red-500 via-orange-500 to-yellow-500 animate-gradient blur-sm" />
                <div className="relative w-full h-full glass-strong flex items-center justify-center backdrop-blur-xl border border-white/20 shadow-2xl shadow-orange-500/30">
                  <Flame className="w-5 h-5 md:w-7 md:h-7 text-white" />
                </div>
              </div>
              <h2 className="text-xl md:text-3xl font-black text-white text-balance leading-tight md:leading-normal">Trending Creators</h2>
            </div>
          </div>
          <div className="flex items-center justify-center py-12">
            <div className="glass-strong rounded-2xl px-8 py-6 text-center">
              <p className="text-red-400 font-medium">Failed to load trending creators.</p>
              <p className="text-white/60 text-sm mt-2">Please try again later.</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Empty state - Reference design with glass morphism
  if (creators.length === 0) {
    return (
      <section className="relative mb-8 md:mb-12 lg:mb-16 pb-0 pt-1 md:pt-0">
        <div className="relative z-10 max-w-[1800px] mx-auto">
          <div className="mb-6 md:mb-8 flex items-center justify-between px-4 md:px-6">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="relative w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl overflow-hidden flex-shrink-0">
                <div className="absolute inset-0 bg-gradient-to-br from-red-500 via-orange-500 to-yellow-500 animate-gradient blur-sm" />
                <div className="relative w-full h-full glass-strong flex items-center justify-center backdrop-blur-xl border border-white/20 shadow-2xl shadow-orange-500/30">
                  <Flame className="w-5 h-5 md:w-7 md:h-7 text-white" />
                </div>
              </div>
              <h2 className="text-xl md:text-3xl font-black text-white text-balance leading-tight md:leading-normal">Trending Creators</h2>
            </div>
          </div>
          <div className="flex items-center justify-center py-12">
            <div className="glass-strong rounded-2xl px-8 py-6 text-center">
              <p className="text-white/80 font-medium">No trending creators found</p>
              <p className="text-white/60 text-sm mt-2">Check back later for new creators.</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Main render - Reference design with glass morphism and premium styling
  return (
    <section className="relative mb-8 md:mb-12 lg:mb-16 pb-0 pt-2 md:pt-0">
      <div className="relative z-10 max-w-[1800px] mx-auto">
        {/* Title section with View All button - Reference style with animated icon */}
        <div className="mb-6 md:mb-8 flex items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3 md:gap-4">
            {/* Animated Icon Container - Reference design */}
            <div className="relative w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl overflow-hidden flex-shrink-0">
              <div className="absolute inset-0 bg-gradient-to-br from-red-500 via-orange-500 to-yellow-600 animate-gradient blur-sm" />
              <div className="relative w-full h-full glass-strong flex items-center justify-center backdrop-blur-xl border border-white/20 shadow-2xl shadow-red-500/30">
                <Flame className="w-5 h-5 md:w-7 md:h-7 text-white animate-pulse" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl md:text-3xl font-black text-white text-balance leading-tight md:leading-normal">All Creators</h2>
              <p className="text-xs md:text-sm text-white/60 mt-0.5 md:mt-0">{creators.length} creators streaming</p>
            </div>
          </div>
          
          {/* Clean View All Button with Hover Drop Shadow - Hidden on mobile */}
          <button 
            onClick={() => router.push('/fan/dashboard/discover/view-all')}
            className="hidden md:flex group relative items-center gap-2.5 text-sm font-semibold rounded-full px-6 py-2.5 cursor-pointer transition-all duration-300 hover:scale-105 bg-white/5 border border-white/10 hover:border-white/20 hover:shadow-lg hover:shadow-white/10"
          >
            {/* Button Content */}
            <span className="relative flex items-center gap-2.5">
              {/* Animated Heart Icon with Glow */}
              <span className="relative flex items-center justify-center">
                <span className="absolute inset-0 rounded-full bg-pink-500/40 blur-md animate-pulse" />
                <Heart 
                  className="relative w-4 h-4 text-pink-500 fill-pink-500 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)] animate-heartbeat" 
                />
              </span>
              
              <span className="text-white/80 group-hover:text-white font-medium transition-colors">
                View All
              </span>
              
              <ChevronRight className="w-4 h-4 text-white/60 group-hover:translate-x-0.5 group-hover:text-white/90 transition-all duration-300" />
            </span>
          </button>
        </div>
        
        {/* Preview Grid - 4 cards with proper gap and responsive layout */}
        <div className="grid gap-4 md:gap-6 lg:grid-cols-4 md:grid-cols-2 sm:grid-cols-1 px-4 md:px-6">
          {previewCreators.map((creator, index) => (
            <TrendingCreatorCard
              key={`${creator.handle}-${index}`} 
                creator={creator}
                index={index}
                onSubscriptionSuccess={onSubscriptionSuccess}
                onFollowSuccess={onFollowSuccess}
              />
          ))}
        </div>
      </div>
    </section>
  );
}
