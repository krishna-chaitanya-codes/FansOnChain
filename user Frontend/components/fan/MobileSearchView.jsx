"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Loader2, X, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useProfileImage } from "@/hooks/useProfileImage";
import { BadgeCheck } from "lucide-react";
import { api } from "@/lib/api/services";
import { Button } from "@/components/ui/button";

// Creator Item Component - Separate component to use hooks properly
function CreatorSearchItem({ creator, index, onCreatorClick, onCreatorNameClick }) {
  const creatorAvatar = useProfileImage({ 
    userId: creator.id || creator.creatorId, 
    fallback: null 
  });
  
  return (
    <motion.button
      key={creator.id || index}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.02 }}
      onClick={() => onCreatorClick(creator)}
      className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-purple-500/30 transition-all text-left active:scale-[0.98]"
    >
      <Avatar className="h-12 w-12 border-2 border-white/20 shrink-0">
        {creatorAvatar && creatorAvatar.trim() !== '' ? (
          <AvatarImage 
            src={creatorAvatar} 
            alt={creator.name}
            onError={(e) => {
              // Silently handle 401/other errors - fallback will show
              e.target.style.display = 'none';
            }}
          />
        ) : null}
        <AvatarFallback className="bg-gradient-to-br from-purple-500/40 to-pink-500/40 text-white font-bold text-base">
          {creator.name?.charAt(0) || '?'}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <button
            onClick={(e) => onCreatorNameClick(creator, e)}
            className="text-sm font-semibold text-white truncate hover:text-purple-300 transition-colors text-left"
          >
            {creator.name}
          </button>
          <div className="relative shrink-0">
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
                className="h-3 w-3" 
                style={{ 
                  color: '#60A5FA',
                  filter: 'blur(0.3px) drop-shadow(0 0 2px rgba(96, 165, 250, 0.5))',
                }} 
              />
            </div>
          </div>
        </div>
        <p className="text-xs text-white/70 truncate mb-1">{creator.handle}</p>
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/60">
            {creator.subscribers} subs
          </span>
          {creator.price && (
            <>
              <span className="text-white/30">•</span>
              <span className="text-xs font-medium text-yellow-400">
                {creator.price}
              </span>
            </>
          )}
        </div>
      </div>
      <Button
        size="sm"
        className="shrink-0 h-9 px-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white text-xs font-semibold border-0 shadow-lg shadow-purple-500/30"
        onClick={(e) => {
          e.stopPropagation();
          onCreatorClick(creator);
        }}
      >
        <UserPlus className="h-3.5 w-3.5 mr-1.5" />
        Subscribe
      </Button>
    </motion.button>
  );
}

/**
 * MobileSearchView Component
 * 
 * Full-screen mobile search view that displays when search tab is active.
 * Shows a search bar and scrollable list of all creators.
 * Optimized for mobile with proper spacing above footer.
 */
export function MobileSearchView({ isOpen, onClose }) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [creators, setCreators] = useState([]);
  const [filteredCreators, setFilteredCreators] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Fetch creators when opened
  useEffect(() => {
    if (isOpen) {
      // Focus input when opened
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      
      // Fetch all creators
      const fetchCreators = async () => {
        try {
          setIsLoading(true);
          setError(null);
          const creatorsData = await api.searchPublicCreators();
          
          // Map backend data to creator format
          const mappedCreators = (creatorsData || []).map((item) => {
            const fullName = [item.firstName, item.lastName].filter(Boolean).join(' ') || 'Unknown Creator';
            
            return {
              id: item.id || null,
              creatorId: item.id || null,
              name: fullName,
              handle: item.username ? `@${item.username}` : '@unknown',
              username: item.username || 'unknown',
              subscribers: item.subscriberCount || 0,
              price: item.subscriptionPrice ? `$${parseFloat(item.subscriptionPrice).toFixed(2)}` : null,
              isSubscribed: false,
            };
          });
          
          setCreators(mappedCreators);
          setFilteredCreators(mappedCreators);
        } catch (err) {
          console.error('Failed to fetch creators:', err);
          setError('Failed to load creators');
          setCreators([]);
          setFilteredCreators([]);
        } finally {
          setIsLoading(false);
        }
      };

      fetchCreators();
    } else {
      // Reset state when closed
      setSearchQuery("");
      setFilteredCreators([]);
    }
  }, [isOpen]);

  // Debounced search filter
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      if (!searchQuery.trim()) {
        setFilteredCreators(creators);
        return;
      }

      const query = searchQuery.toLowerCase().trim();
      const filtered = creators.filter((creator) => {
        const nameMatch = creator.name?.toLowerCase().includes(query);
        const handleMatch = creator.handle?.toLowerCase().includes(query);
        const usernameMatch = creator.username?.toLowerCase().includes(query);
        return nameMatch || handleMatch || usernameMatch;
      });

      setFilteredCreators(filtered);
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchQuery, creators]);

  // Handle creator click - navigate to creator profile
  const handleCreatorClick = useCallback((creator, e) => {
    e?.stopPropagation();
    const creatorId = creator.creatorId || creator.id;
    
    if (!creatorId) {
      console.error('Creator ID is missing');
      return;
    }

    // Navigate to creator profile page
    router.push(`/profile/${creatorId}`);
    onClose();
  }, [router, onClose]);
  
  // Handle creator name click specifically
  const handleCreatorNameClick = useCallback((creator, e) => {
    e?.stopPropagation();
    e?.preventDefault();
    handleCreatorClick(creator, e);
  }, [handleCreatorClick]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="md:hidden fixed inset-0 bg-[#1a0b2e] z-40 flex flex-col"
          style={{ paddingBottom: '80px' }} // Space for floating footer (56px height + 12px bottom margin + 12px top margin)
        >
      {/* Search Header */}
      <div className="flex-shrink-0 px-4 pt-4 pb-3 border-b border-white/10 bg-gradient-to-b from-[#1a0b2e] to-transparent">
        <div className="relative w-full">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-white/60 pointer-events-none z-10" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search creators by name or username..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-12 pl-12 pr-10 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 text-sm text-white placeholder-white/50 outline-none focus:outline-none focus:bg-white/15 focus:border-purple-500/50 transition-all shadow-lg"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1.5 rounded-full hover:bg-white/10 transition-colors z-10"
            >
              <X className="h-4 w-4 text-white/60" />
            </button>
          )}
        </div>
      </div>

      {/* Creators List - Scrollable */}
      <div 
        ref={listRef}
        className="flex-1 overflow-y-auto px-4 py-3"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(168, 85, 247, 0.3) transparent',
        }}
      >
        <style jsx>{`
          div::-webkit-scrollbar {
            width: 6px;
          }
          div::-webkit-scrollbar-track {
            background: transparent;
          }
          div::-webkit-scrollbar-thumb {
            background: rgba(168, 85, 247, 0.3);
            border-radius: 3px;
          }
          div::-webkit-scrollbar-thumb:hover {
            background: rgba(168, 85, 247, 0.5);
          }
        `}</style>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 text-purple-400 animate-spin" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-20 px-4">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        ) : filteredCreators.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4">
            <Search className="h-12 w-12 text-white/20 mb-4" />
            <p className="text-white/60 text-sm text-center">
              {searchQuery ? "No creators found matching your search." : "No creators available."}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredCreators.map((creator, index) => (
              <CreatorSearchItem
                key={creator.id || index}
                creator={creator}
                index={index}
                onCreatorClick={handleCreatorClick}
                onCreatorNameClick={handleCreatorNameClick}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
      )}
    </AnimatePresence>
  );
}

