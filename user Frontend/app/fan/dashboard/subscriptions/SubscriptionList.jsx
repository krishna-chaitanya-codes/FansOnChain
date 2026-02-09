"use client";

import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BadgeCheck, ArrowRight, Crown } from "lucide-react";
export function SubscriptionList({ subscriptions, selectedCreatorId, onSelectCreator }) {
  const router = useRouter();
  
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
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-xl p-4 sm:p-5 lg:p-6 w-full">
      <div className="mb-4 sm:mb-5 lg:mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-base sm:text-lg font-semibold" style={{ color: '#E0D4FF' }}>Subscriptions</h3>
        </div>
        <Badge className="rounded-full px-3 sm:px-3.5 py-1 sm:py-1.5 text-xs sm:text-sm font-bold text-white flex items-center justify-center flex-shrink-0" style={{ 
          background: 'linear-gradient(to right, #A78BFA, #C084FC)' 
        }}>
          <Crown className="h-5 w-5 sm:h-6 sm:w-6" style={{ color: '#FFFFFF', fill: '#FFFFFF' }} />
        </Badge>
      </div>

      <div 
        className="space-y-2.5 sm:space-y-3 subscription-list-scroll"
        style={{
          maxHeight: subscriptions.length > 3 ? '280px' : 'none',
          overflowY: subscriptions.length > 3 ? 'auto' : 'visible',
          overflowX: 'hidden',
        }}
      >
        {subscriptions.map((creator, index) => {
          const creatorIdentifier = creator.id || creator.creatorId;
          const isActive = selectedCreatorId === creator.id || selectedCreatorId === creator.creatorId;
          return (
            <motion.button
              key={creatorIdentifier || index}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                // Trigger the selection for subscriptions tab feed (no redirect to profile)
                onSelectCreator(creatorIdentifier);
              }}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className={`w-full flex items-center justify-between rounded-xl border px-3 sm:px-4 lg:px-5 py-2.5 sm:py-3.5 lg:py-4 text-left transition-all duration-300 ${
                isActive
                  ? "shadow-sm"
                  : "hover:opacity-90"
              }`}
              style={{
                background: isActive 
                  ? 'linear-gradient(to right, #C084FC, #E879F9)' 
                  : 'linear-gradient(to right, rgba(168, 139, 250, 0.2), rgba(232, 121, 249, 0.13))',
                border: isActive ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              <div className="flex items-center gap-2 sm:gap-3 lg:gap-4">
                <Avatar className={`h-10 w-10 sm:h-11 sm:w-11 lg:h-12 lg:w-12 border-2 rounded-full ${
                  isActive ? "border-white/40" : "border-white/20"
                }`}>
                  <AvatarImage 
                    src={creator.creatorId ? `/api/profile-image?userId=${creator.creatorId}` : creator.creator.avatar} 
                    alt={creator.creator.name}
                    onError={(e) => {
                      // Hide image on error, fallback will show
                      e.target.style.display = 'none';
                    }}
                  />
                  <AvatarFallback className="bg-white text-gray-800 font-bold">
                    {creator.creator.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                    <p className="text-sm sm:text-base font-semibold" style={{ 
                      color: isActive ? '#FFFFFF' : '#F0E6FF',
                    }}>
                      {creator.creator.name}
                    </p>
                    <div className="relative">
                      <div 
                        className="rounded-full border flex items-center justify-center"
                        style={{
                          width: '16px',
                          height: '16px',
                          borderColor: 'rgba(96, 165, 250, 0.6)',
                          borderWidth: '1.5px',
                          backgroundColor: 'transparent',
                        }}
                      >
                        <BadgeCheck 
                          className="h-2.5 w-2.5 sm:h-3 sm:w-3 lg:h-3.5 lg:w-3.5" 
                          style={{ 
                            color: '#60A5FA',
                            filter: 'blur(0.3px) drop-shadow(0 0 2px rgba(96, 165, 250, 0.5))',
                          }} 
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm font-normal" style={{ 
                    color: '#D8B4FE',
                  }}>
                    {creator.creator.handle}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 sm:h-4 sm:w-4 lg:h-5 lg:w-5 transition-colors flex-shrink-0" style={{ 
                color: '#E0C3FF'
              }} />
            </motion.button>
          );
        })}
      </div>

      <Button 
        onClick={() => {
          router.push('/fan/dashboard/subscriptions');
        }}
        className="mt-4 sm:mt-5 lg:mt-6 w-full rounded-xl text-white font-semibold py-2.5 sm:py-3 shadow-[0_8px_24px_rgba(168,85,247,0.4)] hover:shadow-[0_12px_32px_rgba(168,85,247,0.5)] transition-all duration-300 border-none text-sm sm:text-base"
        style={{
          background: 'linear-gradient(to right, #EC4899, #D946EF, #A855F7)',
        }}
      >
        <span className="flex items-center justify-center gap-2">
          <span>+</span>
          <span>Find Creators</span>
        </span>
      </Button>

    </div>
  );
}

