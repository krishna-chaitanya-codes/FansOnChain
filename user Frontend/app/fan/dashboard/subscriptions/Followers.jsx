"use client";

import React, { useEffect } from "react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { getImageUrl } from "@/lib/utils/imageUrl";
import { Heart } from "lucide-react";

/**
 * Followers Component
 * 
 * Displays list of creators the user is following
 * Matches Subscriptions and Upcoming Renewals card styling
 */

// Theme variables for easy customization - matching Subscriptions card colors
const theme = {
  // Container styles - matching Subscriptions card
  containerBorderRadius: '12px', // rounded-xl equivalent
  containerBackground: 'rgba(255, 255, 255, 0.05)', // bg-white/5
  containerBorder: '1px solid rgba(255, 255, 255, 0.1)', // border-white/10
  containerPadding: '24px', // p-6 equivalent
  containerShadow: 'none', // No shadow
  
  // Heading styles - matching Subscriptions heading
  headingColor: '#E0D4FF', // Same as Subscriptions heading
  headingSize: '18px', // text-lg equivalent
  headingWeight: 600, // font-semibold
  
  // Name styles - matching Subscriptions inactive name color
  nameColor: '#F0E6FF', // Same as inactive creator name in Subscriptions
  nameSize: '16px',
  nameWeight: 400, // Normal
  
  // Username styles - matching Subscriptions username/handle color
  usernameColor: '#D8B4FE', // Same as username/handle in Subscriptions
  usernameSize: '14px',
  usernameWeight: 400, // Normal
  
  // Icon styles
  iconSize: '32px', // Reduced size for smaller icons
  iconBackground: 'rgba(255, 255, 255, 0.08)', // Neutral background for initials
  iconTextColor: '#F0E6FF', // Match name color
  
  // Spacing
  rowSpacing: '18px', // 16-20px vertical space between rows
  itemGap: '12px', // Horizontal gap between icon and name
};

export function Followers({ following, isLoading, onSelectCreator, selectedCreatorId }) {
  // Set auth token in cookie for secure profile image access
  useEffect(() => {
    const authToken = typeof window !== 'undefined' 
      ? sessionStorage.getItem('token') 
      : null;
    
    if (authToken && typeof document !== 'undefined') {
      const isSecure = window.location.protocol === 'https:';
      document.cookie = `token=${authToken}; path=/; SameSite=Strict${isSecure ? '; Secure' : ''}`;
    }
  }, []);
  
  if (isLoading) {
    return (
      <div
        className="backdrop-blur-xl w-full"
        style={{
          borderRadius: theme.containerBorderRadius,
          background: theme.containerBackground,
          border: theme.containerBorder,
          padding: '16px',
          boxShadow: theme.containerShadow,
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <h3
            className="text-base sm:text-lg font-semibold"
            style={{
              color: theme.headingColor,
              margin: 0,
            }}
          >
            Following
          </h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div
                    style={{
                      height: '14px',
                      width: '80%',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      borderRadius: '4px',
                      animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                    }}
                  />
                  <div
                    style={{
                      height: '12px',
                      width: '60%',
                      backgroundColor: 'rgba(255, 255, 255, 0.08)',
                      borderRadius: '4px',
                      animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!following || following.length === 0) {
    return (
      <div
        className="backdrop-blur-xl w-full"
        style={{
          borderRadius: theme.containerBorderRadius,
          background: theme.containerBackground,
          border: theme.containerBorder,
          padding: '16px',
          boxShadow: theme.containerShadow,
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <h3
            className="text-base sm:text-lg font-semibold"
            style={{
              color: theme.headingColor,
              margin: 0,
            }}
          >
            Following
          </h3>
        </div>
        <p
          className="text-xs sm:text-sm"
          style={{
            color: theme.usernameColor,
            margin: 0,
          }}
        >
          No creators followed yet
        </p>
      </div>
    );
  }

  return (
    <div
      className="backdrop-blur-xl w-full"
      style={{
        borderRadius: theme.containerBorderRadius,
        background: theme.containerBackground,
        border: theme.containerBorder,
        padding: '16px',
        boxShadow: theme.containerShadow,
      }}
    >
      {/* Heading with Badge */}
      <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h3
          className="text-base sm:text-lg font-semibold"
          style={{
            color: theme.headingColor,
            margin: 0,
          }}
        >
          Following
        </h3>
        <Badge 
          className="rounded-full px-3 py-1.5 text-xs sm:text-sm font-bold text-white flex items-center justify-center flex-shrink-0" 
          style={{ 
            background: 'linear-gradient(to right, #A78BFA, #C084FC)' 
          }}
        >
          <Heart className="h-5 w-5 sm:h-6 sm:w-6" style={{ color: '#FFFFFF', fill: '#FFFFFF' }} />
        </Badge>
      </div>

      {/* Following List */}
      <div 
        className="following-list-scroll"
        style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '14px',
          maxHeight: following.length > 3 ? '250px' : 'none',
          overflowY: following.length > 3 ? 'auto' : 'visible',
          overflowX: 'hidden',
        }}
      >
        {following.map((creator, index) => {
          const isActive = selectedCreatorId === creator.id;
          return (
          <div
            key={creator.id || index}
            onClick={() => {
              if (onSelectCreator && creator.id) {
                // Map following creator to format expected by feed system
                const mappedCreator = {
                  id: creator.id,
                  creatorId: creator.id,
                  creator: {
                    name: creator.fullName || creator.username || 'Unknown',
                    handle: creator.username ? `@${creator.username}` : '@unknown',
                    avatar: creator.profileImage || null,
                    verified: false,
                  },
                };
                onSelectCreator(mappedCreator);
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              transition: 'transform 0.2s ease',
              cursor: onSelectCreator ? 'pointer' : 'default',
              background: 'transparent',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(0.97)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            {/* Left: Icon + Name + Username */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
              {creator.profileImage ? (
                <Avatar
                  style={{
                    width: theme.iconSize,
                    height: theme.iconSize,
                    borderRadius: '50%',
                    border: 'none',
                  }}
                >
                  <AvatarImage
                    src={creator.id ? `/api/profile-image?userId=${creator.id}` : ''}
                    alt={creator.fullName || creator.username}
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: '50%',
                      objectFit: 'cover',
                    }}
                    onError={(e) => {
                      // Hide image on error, fallback will show
                      e.target.style.display = 'none';
                    }}
                  />
                  <AvatarFallback
                    style={{
                      width: theme.iconSize,
                      height: theme.iconSize,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: theme.iconBackground,
                      color: theme.iconTextColor,
                      fontSize: '14px',
                      fontWeight: 500,
                      fontFamily: 'system-ui, -apple-system, sans-serif',
                    }}
                  >
                    {(creator.fullName || creator.username || 'U').charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <div
                  style={{
                    width: theme.iconSize,
                    height: theme.iconSize,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.iconBackground,
                    color: theme.iconTextColor,
                    fontSize: '14px',
                    fontWeight: 500,
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                  }}
                >
                  {(creator.fullName || creator.username || 'U').charAt(0).toUpperCase()}
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', flex: 1, minWidth: 0 }}>
                <p
                  className="text-sm sm:text-base font-normal sm:font-medium truncate"
                  style={{
                    color: isActive ? '#A855F7' : theme.nameColor,
                    fontWeight: isActive ? 600 : theme.nameWeight,
                    margin: 0,
                    transition: 'color 0.2s ease, font-weight 0.2s ease',
                  }}
                >
                  {creator.fullName || creator.username || 'Unknown'}
                </p>
                <p
                  className="text-xs sm:text-sm truncate"
                  style={{
                    color: theme.usernameColor,
                    margin: 0,
                  }}
                >
                  @{creator.username || 'unknown'}
                </p>
              </div>
            </div>
          </div>
        );})}
      </div>

      {/* CSS Animation for Loading Skeleton */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  );
}

