"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BadgeCheck } from "lucide-react";
import { api } from "@/lib/api/services";
import { BASE_API_URL } from "@/lib/api/routes";
import Image from "next/image";

/**
 * SearchCreatorsModal Component
 * 
 * Modal for searching and selecting creators to view their feed
 */
export function SearchCreatorsModal({ isOpen, onClose, onSelectCreator }) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [creators, setCreators] = useState([]);
  const [filteredCreators, setFilteredCreators] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch all creators (using public search API)
  useEffect(() => {
    if (isOpen) {
      const fetchCreators = async () => {
        try {
          setIsLoading(true);
          setError(null);
          const creatorsData = await api.searchPublicCreators();
          // Map backend data to creator format
          const mappedCreators = await Promise.all((creatorsData || []).map(async (item) => {
            // Use new profile image endpoint with creator's userId
            const avatarSrc = item.id ? await api.getProfileImageUrl(item.id) : null;
            
            // Combine firstName and lastName for full name
            const fullName = [item.firstName, item.lastName].filter(Boolean).join(' ') || 'Unknown Creator';
            
            return {
              id: item.id || null,
              creatorId: item.id || null,
              name: fullName,
              handle: item.username ? `@${item.username}` : '@unknown',
              username: item.username || 'unknown',
              avatar: avatarSrc,
              banner: null,
              subscribers: '0',
              price: item.subscriptionPrice ? `$${parseFloat(item.subscriptionPrice).toFixed(2)}` : '$0.00',
              isSubscribed: false,
              isFollowed: false,
            };
          }));
          
          setCreators(mappedCreators);
          setFilteredCreators(mappedCreators);
        } catch (err) {
          console.error('Failed to fetch creators:', err);
          setError('Failed to load creators. Please try again.');
          setCreators([]);
          setFilteredCreators([]);
        } finally {
          setIsLoading(false);
        }
      };

      fetchCreators();
    }
  }, [isOpen]);

  // Filter creators based on search query
  useEffect(() => {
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
  }, [searchQuery, creators]);

  const handleCreatorClick = (creator) => {
    const creatorId = creator.creatorId || creator.id;
    
    if (!creatorId) {
      console.error('Creator ID is missing');
      return;
    }

    // Navigate to profile page
    router.push(`/profile/${creatorId}`);
    
    // Still call onSelectCreator if provided (for backward compatibility)
    if (onSelectCreator) {
      const mappedCreator = {
        id: creatorId,
        creatorId: creatorId,
        creator: {
          name: creator.name,
          handle: creator.handle,
          avatar: creator.avatar,
          verified: false,
        },
      };
      onSelectCreator(mappedCreator);
    }
    
    onClose();
    setSearchQuery("");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-linear-to-br from-slate-900 via-purple-900/30 to-slate-900 border-white/20 shadow-[0_35px_90px_rgba(10,8,25,0.55)] rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden p-0 text-white">
        <DialogHeader className="p-6 border-b border-white/10">
          <DialogTitle className="text-2xl font-bold text-white">
            Search Creators
          </DialogTitle>
        </DialogHeader>

        {/* Search Input */}
        <div className="px-6 pt-4 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-white/60" />
            <input
              type="text"
              placeholder="Search by name or username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all"
            />
          </div>
        </div>

        {/* Results */}
        <div className="px-6 pb-6 pt-2 overflow-y-auto" style={{ maxHeight: 'calc(80vh - 200px)' }}>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 text-purple-400 animate-spin" />
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-red-400">{error}</p>
            </div>
          ) : filteredCreators.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-white/60">
                {searchQuery ? "No creators found matching your search." : "No creators available."}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {filteredCreators.map((creator, index) => (
                  <motion.button
                    key={creator.id || index}
                    onClick={() => handleCreatorClick(creator)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2, delay: index * 0.05 }}
                    className="w-full flex items-center gap-4 p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-purple-500/50 transition-all text-left group"
                  >
                    <Avatar className="h-12 w-12 border-2 border-white/20 group-hover:border-purple-500/50 transition-colors">
                      {creator.avatar && creator.avatar.trim() !== '' ? (
                        <AvatarImage src={creator.avatar} alt={creator.name} />
                      ) : null}
                      <AvatarFallback className="bg-white/10 text-white font-bold">
                        {creator.name?.charAt(0) || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-base font-semibold text-white truncate">
                          {creator.name}
                        </p>
                        <div className="relative">
                          <div 
                            className="rounded-full border flex items-center justify-center flex-shrink-0"
                            style={{
                              width: '20px',
                              height: '20px',
                              borderColor: 'rgba(96, 165, 250, 0.6)',
                              borderWidth: '1.5px',
                              backgroundColor: 'transparent',
                            }}
                          >
                            <BadgeCheck 
                              className="h-3.5 w-3.5" 
                              style={{ 
                                color: '#60A5FA',
                                filter: 'blur(0.3px) drop-shadow(0 0 2px rgba(96, 165, 250, 0.5))',
                              }} 
                            />
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-white/70 truncate">{creator.handle}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-xs text-white/60">{creator.subscribers} subscribers</span>
                        {creator.isSubscribed && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300">
                            Subscribed
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

