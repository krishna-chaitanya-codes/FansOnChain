"use client";

import React, { useEffect } from "react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { api } from "@/lib/api";

/**
 * Upcoming Renewals Component
 * 
 * Design Theme Variables (for easy customization):
 * - Container: Soft lavender/mauve gradient, rounded corners (18-24px), faint border
 * - Heading: White or pale lavender, 18-20px, weight 600
 * - Names: Light gray (#eaeaea), 16px, weight 400
 * - Dates: Soft purple-pink (#b67ed7), 16px, weight 400, reduced opacity
 * - Icons: 40-48px circles, neutral background
 * - Spacing: 16-20px vertical, 24px horizontal padding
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
  
  // Date styles - matching Subscriptions username/handle color
  dateColor: '#D8B4FE', // Same as username/handle in Subscriptions
  dateSize: '16px',
  dateWeight: 400, // Normal
  dateOpacity: 1, // Full opacity to match Subscriptions
  
  // Icon styles
  iconSize: '32px', // Reduced size for smaller icons
  iconBackground: 'rgba(255, 255, 255, 0.08)', // Neutral background for initials
  iconTextColor: '#F0E6FF', // Match name color
  
  // Spacing
  rowSpacing: '18px', // 16-20px vertical space between rows
  itemGap: '12px', // Horizontal gap between icon and name
};

export function UpcomingRenewals({ renewals, isLoading }) {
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
        className="backdrop-blur-xl"
        style={{
          borderRadius: theme.containerBorderRadius,
          background: theme.containerBackground,
          border: theme.containerBorder,
          padding: theme.containerPadding,
          boxShadow: theme.containerShadow,
        }}
      >
        <div style={{ marginBottom: '20px' }}>
          <h3
            style={{
              color: theme.headingColor,
              fontSize: theme.headingSize,
              fontWeight: theme.headingWeight,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              margin: 0,
            }}
          >
            Upcoming Renewals
          </h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.rowSpacing }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: theme.itemGap }}>
                <div
                  style={{
                    width: theme.iconSize,
                    height: theme.iconSize,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                  }}
                />
                <div
                  style={{
                    height: '16px',
                    width: '120px',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '4px',
                    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                  }}
                />
              </div>
              <div
                style={{
                  height: '16px',
                  width: '100px',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '4px',
                  animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!renewals || renewals.length === 0) {
    return (
      <div
        className="backdrop-blur-xl"
        style={{
          borderRadius: theme.containerBorderRadius,
          background: theme.containerBackground,
          border: theme.containerBorder,
          padding: theme.containerPadding,
          boxShadow: theme.containerShadow,
        }}
      >
        <div style={{ marginBottom: '20px' }}>
          <h3
            style={{
              color: theme.headingColor,
              fontSize: theme.headingSize,
              fontWeight: theme.headingWeight,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              margin: 0,
            }}
          >
            Upcoming Renewals
          </h3>
        </div>
        <p
          style={{
            color: theme.dateColor,
            fontSize: theme.dateSize,
            fontWeight: theme.dateWeight,
            fontFamily: 'system-ui, -apple-system, sans-serif',
            margin: 0,
          }}
        >
          No upcoming renewals
        </p>
      </div>
    );
  }

  return (
    <div
      className="backdrop-blur-xl"
      style={{
        borderRadius: theme.containerBorderRadius,
        background: theme.containerBackground,
        border: theme.containerBorder,
        padding: theme.containerPadding,
        boxShadow: theme.containerShadow,
      }}
    >
      {/* Heading */}
      <div style={{ marginBottom: '20px' }}>
        <h3
          style={{
            color: theme.headingColor,
            fontSize: theme.headingSize,
            fontWeight: theme.headingWeight,
            fontFamily: 'system-ui, -apple-system, sans-serif',
            margin: 0,
          }}
        >
          Upcoming Renewals
        </h3>
      </div>

      {/* Renewal Rows */}
      <div 
        className="upcoming-renewals-scroll"
        style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          gap: theme.rowSpacing,
          maxHeight: renewals.length > 3 ? '250px' : 'none',
          overflowY: renewals.length > 3 ? 'auto' : 'visible',
          overflowX: 'hidden',
        }}
      >
        {renewals.map((renewal, index) => (
          <div
            key={renewal.creatorId || renewal.name + index}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              transition: 'background-color 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            {/* Left: Icon + Name */}
            <div style={{ display: 'flex', alignItems: 'center', gap: theme.itemGap }}>
              {renewal.avatar ? (
                <Avatar
                  style={{
                    width: theme.iconSize,
                    height: theme.iconSize,
                    borderRadius: '50%',
                    border: 'none',
                  }}
                >
                  <AvatarImage
                    src={renewal.creatorId ? `/api/profile-image?userId=${renewal.creatorId}` : renewal.avatar}
                    alt={renewal.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: '50%',
                      objectFit: 'cover',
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
                    {renewal.name.charAt(0).toUpperCase()}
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
                  {renewal.name.charAt(0).toUpperCase()}
                </div>
              )}
              <p
                style={{
                  color: theme.nameColor,
                  fontSize: theme.nameSize,
                  fontWeight: theme.nameWeight,
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  margin: 0,
                }}
              >
                {renewal.name}
              </p>
            </div>

            {/* Right: Date */}
            <span
              style={{
                color: theme.dateColor,
                fontSize: theme.dateSize,
                fontWeight: theme.dateWeight,
                textAlign: 'right',
                fontFamily: 'system-ui, -apple-system, sans-serif',
              }}
            >
              {renewal.date}
            </span>
          </div>
        ))}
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
