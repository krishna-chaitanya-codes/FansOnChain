"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BadgeCheck } from "lucide-react";
import { api } from "@/lib/api/services";
import { BASE_API_URL } from "@/lib/api/routes";

/**
 * InlineCreatorSearch Component
 * 
 * Modern inline search bar with dropdown results
 * Replaces the modal search with a cleaner, faster UX
 */
export function InlineCreatorSearch({ isExpanded, onToggle, onClose }) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [creators, setCreators] = useState([]);
  const [filteredCreators, setFilteredCreators] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [showDropdown, setShowDropdown] = useState(false);
  
  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Fetch creators when expanded
  useEffect(() => {
    if (isExpanded) {
      // Focus input when expanded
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
            // Use new profile image endpoint with creator's userId
            const avatarSrc = item.id ? api.getProfileImageUrl(item.id) : null;
            
            const fullName = [item.firstName, item.lastName].filter(Boolean).join(' ') || 'Unknown Creator';
            
            return {
              id: item.id || null,
              creatorId: item.id || null,
              name: fullName,
              handle: item.username ? `@${item.username}` : '@unknown',
              username: item.username || 'unknown',
              avatar: avatarSrc,
              subscribers: '0',
              price: item.subscriptionPrice ? `$${parseFloat(item.subscriptionPrice).toFixed(2)}` : '$0.00',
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
      // Reset state when collapsed
      setSearchQuery("");
      setFilteredCreators([]);
      setSelectedIndex(-1);
      setShowDropdown(false);
    }
  }, [isExpanded]);

  // Debounced search filter
  useEffect(() => {
    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new timer
    debounceTimerRef.current = setTimeout(() => {
      if (!searchQuery.trim()) {
        setFilteredCreators(creators);
        setShowDropdown(isExpanded && creators.length > 0);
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
      setShowDropdown(isExpanded && (filtered.length > 0 || searchQuery.length > 0));
      setSelectedIndex(-1);
    }, 300); // 300ms debounce

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchQuery, creators, isExpanded]);

  // Handle close function
  const handleClose = useCallback(() => {
    setSearchQuery("");
    setShowDropdown(false);
    setSelectedIndex(-1);
    if (onClose) {
      onClose();
    }
  }, [onClose]);

  // Handle creator click
  const handleCreatorClick = useCallback((creator) => {
    const creatorId = creator.creatorId || creator.id;
    
    if (!creatorId) {
      console.error('Creator ID is missing');
      return;
    }

    // Navigate to profile page
    router.push(`/profile/${creatorId}`);
    
    handleClose();
  }, [router, handleClose]);

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        handleClose();
      }
    };

    if (isExpanded) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isExpanded, handleClose]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e) => {
    if (!showDropdown || filteredCreators.length === 0) {
      if (e.key === 'Escape') {
        handleClose();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => 
          prev < filteredCreators.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < filteredCreators.length) {
          handleCreatorClick(filteredCreators[selectedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        handleClose();
        break;
      default:
        break;
    }
  }, [showDropdown, filteredCreators, selectedIndex, handleClose, handleCreatorClick]);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex >= 0 && dropdownRef.current) {
      const selectedElement = dropdownRef.current.children[selectedIndex];
      if (selectedElement) {
        selectedElement.scrollIntoView({
          block: 'nearest',
          behavior: 'smooth',
        });
      }
    }
  }, [selectedIndex]);

  if (!isExpanded) {
    return null;
  }

  return (
    <div ref={searchRef} className="fixed md:relative inset-x-0 top-0 md:inset-auto md:top-auto w-full md:w-[620px] xl:w-[450px] 2xl:w-[620px] z-60 md:z-auto px-4 md:px-0 pt-4 md:pt-0">
      {/* Mobile backdrop */}
      <div className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm -z-10" onClick={handleClose} />
      
      {/* Search Input Container - Fixed dimensions */}
      <div className="relative w-full h-[42px]">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-white/60 pointer-events-none z-10" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Search creators by name or username..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-full h-full pl-12 pr-10 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 text-sm text-white placeholder-white/50 outline-none focus:outline-none focus:bg-white/15 focus:border-purple-500/50 transition-colors shadow-lg"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 rounded-full hover:bg-white/10 transition-colors z-10"
          >
            <X className="h-4 w-4 text-white/60" />
          </button>
        )}
      </div>

      {/* Dropdown Results */}
      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="absolute top-full mt-2 w-full bg-slate-900/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl overflow-hidden z-50"
            style={{ maxHeight: '60vh' }}
          >
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 text-purple-400 animate-spin" />
              </div>
            ) : error ? (
              <div className="flex items-center justify-center py-12 px-4">
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            ) : filteredCreators.length === 0 ? (
              <div className="flex items-center justify-center py-12 px-4">
                <p className="text-white/60 text-sm">
                  {searchQuery ? "No creators found matching your search." : "No creators available."}
                </p>
              </div>
            ) : (
              <div 
                ref={dropdownRef}
                className="overflow-y-auto py-2 px-2"
                style={{ 
                  maxHeight: '60vh',
                  scrollbarWidth: 'thin',
                  scrollbarColor: 'rgba(255, 255, 255, 0.2) transparent',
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
                    background: rgba(255, 255, 255, 0.2);
                    border-radius: 3px;
                  }
                  div::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.3);
                  }
                `}</style>
                {filteredCreators.map((creator, index) => (
                  <button
                    key={creator.id || index}
                    onClick={() => handleCreatorClick(creator)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left ${
                      selectedIndex === index
                        ? 'bg-purple-500/20 border border-purple-500/50'
                        : 'bg-white/5 hover:bg-white/10 border border-transparent'
                    }`}
                  >
                    <Avatar className="h-10 w-10 border-2 border-white/20 shrink-0">
                      <AvatarImage src={creator.avatar} alt={creator.name} />
                      <AvatarFallback className="bg-white/10 text-white font-bold text-sm">
                        {creator.name?.charAt(0) || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-semibold text-white truncate">
                          {creator.name}
                        </p>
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
                      <p className="text-xs text-white/70 truncate">{creator.handle}</p>
                    </div>
                    <div className="text-xs text-white/60 shrink-0">
                      {creator.subscribers} subs
                    </div>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

