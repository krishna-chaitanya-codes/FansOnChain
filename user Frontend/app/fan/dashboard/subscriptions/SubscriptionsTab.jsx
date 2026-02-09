"use client";

import React, { useState, useEffect, useRef, startTransition, Suspense, lazy, useCallback, useMemo } from "react";
import { AnimatePresence } from "framer-motion";
import { Heart } from "lucide-react";
import { SubscriptionList } from "./SubscriptionList";
import { UpcomingRenewals } from "./UpcomingRenewals";
import { Followers } from "./Followers";
import { FloatingBubbles } from "@/components/effects/FloatingBubbles";
import { FloatingActions } from "./FloatingActions";
import { MobileBottomSheet } from "./MobileBottomSheet";
import { api } from "@/lib/api/services";
import { useFanFeedQuery, useCreatorFeedQuery } from "@/lib/hooks/useFeedQuery";

// Lazy load the feed component for performance
const SubscriptionFeed = lazy(() => import("./SubscriptionFeed"));

// Skeleton Loader Component
function FeedSkeletonLoader() {
  return (
    <div className="space-y-4 sm:space-y-5 lg:space-y-6">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="relative overflow-hidden rounded-xl border border-white/10 bg-white/6 backdrop-blur-xl p-4 sm:p-5 lg:p-6"
        >
          <div className="space-y-3 sm:space-y-4 lg:space-y-5">
            {/* Header Skeleton */}
            <div className="flex items-start justify-between gap-2 sm:gap-3 lg:gap-4">
              <div className="flex items-start gap-2 sm:gap-3 flex-1">
                <div className="w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 rounded-full bg-white/10 animate-pulse" />
                <div className="flex-1 space-y-1.5 sm:space-y-2">
                  <div className="h-4 sm:h-5 w-24 sm:w-32 bg-white/10 rounded animate-pulse" />
                  <div className="h-3 sm:h-4 w-20 sm:w-24 bg-white/10 rounded animate-pulse" />
                  <div className="h-3 sm:h-4 w-full bg-white/10 rounded animate-pulse" />
                </div>
              </div>
              <div className="w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-full bg-white/10 animate-pulse" />
            </div>
            {/* Media Skeleton */}
            <div className="h-[300px] sm:h-[400px] lg:h-[550px] w-full bg-white/10 rounded-xl animate-pulse" />
            {/* Actions Skeleton */}
            <div className="flex items-center justify-between pt-1 gap-2">
              {[1, 2, 3, 4, 5].map((j) => (
                <div key={j} className="h-4 sm:h-5 w-10 sm:w-12 bg-white/10 rounded animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SubscriptionsTab({ subscriptionFeed, feedData, feedLoading, feedError, upcomingRenewals, upcomingRenewalsLoading, following, followingLoading, isLoading, setFeedData, selectedCreatorId, onCreatorSelected, onShowAllFeed, targetContentId }) {

  // Update selection in parent when user picks a creator (or clears)
  const handleCreatorSelection = useCallback((creatorId) => {
    if (onCreatorSelected) {
      onCreatorSelected(creatorId || null); // null => global feed
    }
  }, [onCreatorSelected]);

  // Handle "Show All" click - reset selection and optionally refetch general feed
  const handleShowAll = useCallback(async () => {
    handleCreatorSelection(null);
    if (onShowAllFeed) {
      try {
        await onShowAllFeed();
      } catch (error) {
        console.error("Failed to refresh general feed on Show All:", error);
      }
    }
  }, [handleCreatorSelection, onShowAllFeed]);
  
  const [visibleItemsCount, setVisibleItemsCount] = useState(100); // Start with 100 items to show all content
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [creatorFeedLoading, setCreatorFeedLoading] = useState(false);
  const [tempCreators, setTempCreators] = useState([]); // Store creators selected from search modal
  const feedContainerRef = useRef(null);
  const previousFeedLengthRef = useRef(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(true);
  const ITEMS_PER_PAGE = 100; // Load 100 items at a time to show all subscribed creators content
  
  // Combine subscriptionFeed with tempCreators (from search modal)
  const allCreators = useMemo(() => {
    const combined = [...subscriptionFeed];
    tempCreators.forEach((tempCreator) => {
      // Only add if not already in subscriptionFeed
      if (!combined.find((c) => c.creatorId === tempCreator.creatorId)) {
        combined.push(tempCreator);
      }
    });
    return combined;
  }, [subscriptionFeed, tempCreators]);
  
  const selectedCreator = selectedCreatorId 
    ? allCreators.find((creator) => {
        const creatorId = creator.creatorId || creator.id;
        return creatorId === selectedCreatorId || creator.id === selectedCreatorId;
      }) 
    : null;
  
  // Handler for creator selection from search modal
  const handleCreatorSelectFromModal = useCallback((creator) => {
    // Ensure creator has both id and creatorId set
    const creatorId = creator.creatorId || creator.id;
    const creatorWithIds = {
      ...creator,
      id: creatorId,
      creatorId: creatorId,
    };
    
    // Check if creator is already in subscriptionFeed
    const existingCreator = subscriptionFeed.find(
      (c) => (c.creatorId === creatorId) || (c.id === creatorId)
    );
    
    if (!existingCreator) {
      // Add to tempCreators if not in subscriptionFeed
      setTempCreators((prev) => {
        const exists = prev.find((c) => (c.creatorId === creatorId) || (c.id === creatorId));
        if (!exists) {
          return [...prev, creatorWithIds];
        }
        return prev;
      });
    }
    
    // Set the creator as selected (use creatorId)
    handleCreatorSelection(creatorId);
  }, [subscriptionFeed, handleCreatorSelection]);

  // Debug log to verify creator selection
  useEffect(() => {
    if (selectedCreatorId && selectedCreator) {
      console.log('Selected creator:', selectedCreator);
      console.log('Creator ID for feed:', selectedCreator.creatorId);
    }
  }, [selectedCreatorId, selectedCreator]);
  
  // Get feed items - general feed by default, or selected creator's feed
  const selectedCreatorFeedItems = useMemo(() => {
    // Global Your Feed (FEED: /fan/feed)
    if (!selectedCreatorId) {
      // Ensure feedData exists and has general property
      const generalFeed = (feedData && feedData.general) ? feedData.general : [];
  
      return Array.isArray(generalFeed) ? generalFeed : [];
    }
    // Get creatorId from selectedCreator or use selectedCreatorId directly
    const creatorId = selectedCreator?.creatorId || selectedCreatorId;
    // Show selected creator's feed
    const creatorFeed = creatorId ? (feedData && feedData[creatorId] ? feedData[creatorId] : []) : [];
    return Array.isArray(creatorFeed) ? creatorFeed : [];
  }, [selectedCreatorId, selectedCreator, feedData]);

  // Update visibleItemsCount when feed items change to show all loaded items
  useEffect(() => {
    if (selectedCreatorFeedItems && selectedCreatorFeedItems.length > 0) {
      // Set visibleItemsCount to show all loaded items (up to ITEMS_PER_PAGE)
      const itemsToShow = Math.min(selectedCreatorFeedItems.length, ITEMS_PER_PAGE);
      if (visibleItemsCount < itemsToShow) {
        setVisibleItemsCount(itemsToShow);
      }
    }
  }, [selectedCreatorFeedItems, ITEMS_PER_PAGE]);

  // Use React Query hook for creator feed (prevents duplicate API calls)
  const creatorId = selectedCreator?.creatorId || selectedCreatorId;
  const creatorFeedQuery = useCreatorFeedQuery(creatorId, 1, ITEMS_PER_PAGE);

  // Update feedData when creator feed is loaded
  useEffect(() => {
    if (creatorId && creatorFeedQuery.data && creatorFeedQuery.data.items) {
      const items = creatorFeedQuery.data.items || [];
      setFeedData((prev) => {
        // Only update if we don't already have this creator's feed
        if (prev[creatorId]) {
          return prev;
        }
        return {
          ...prev,
          [creatorId]: items,
        };
      });
      
      // Set pagination state
      setCurrentPage(1);
      setVisibleItemsCount(items.length);
      setHasMorePages(items.length === ITEMS_PER_PAGE && (creatorFeedQuery.data.totalPages || 0) > 1);
    }
  }, [creatorId, creatorFeedQuery.data]);

  // Update loading state
  useEffect(() => {
    if (creatorId) {
      setCreatorFeedLoading(creatorFeedQuery.isLoading);
    }
  }, [creatorId, creatorFeedQuery.isLoading]);

  // Reset visible items when selected creator changes (switching between general/creator feed)
  useEffect(() => {
    // Reset to ITEMS_PER_PAGE items whenever selectedCreatorId changes
    startTransition(() => {
      setVisibleItemsCount(ITEMS_PER_PAGE);
      setCurrentPage(1);
      setHasMorePages(true);
    });
    // Update previous length reference
    const currentLength = selectedCreatorFeedItems?.length || 0;
    previousFeedLengthRef.current = currentLength;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCreatorId]); // Reset when switching between general and creator feeds

  // Get visible feed items (first N items) for selected creator
  const visibleFeedItems = useMemo(() => {
    if (!selectedCreatorFeedItems || !Array.isArray(selectedCreatorFeedItems)) {
      return [];
    }
    const visible = selectedCreatorFeedItems.slice(0, visibleItemsCount);
    return visible;
  }, [selectedCreatorFeedItems, visibleItemsCount]);

  // Load more items function - fetches next batch from API
  const loadMoreItems = useCallback(async () => {
    if (isLoadingMore || !hasMorePages) return;
    
    setIsLoadingMore(true);
    try {
      const nextPage = currentPage + 1;
      
      if (!selectedCreatorId) {
        // Load more general feed
        const response = await api.getFanFeed(nextPage, ITEMS_PER_PAGE);
        const newItems = response.items || [];
        
        if (newItems.length > 0) {
          setFeedData((prev) => ({
            ...prev,
            general: [...(prev.general || []), ...newItems],
          }));
          setVisibleItemsCount((prev) => prev + newItems.length);
          setCurrentPage(nextPage);
          setHasMorePages(newItems.length === ITEMS_PER_PAGE && (response.totalPages || 0) > nextPage);
        } else {
          setHasMorePages(false);
        }
      } else {
        // Load more creator feed
        const creatorId = selectedCreator?.creatorId || selectedCreatorId;
        if (creatorId) {
          const response = await api.getCreatorFeed(creatorId, nextPage, ITEMS_PER_PAGE);
          const newItems = response.items || [];
          
          if (newItems.length > 0) {
            setFeedData((prev) => ({
              ...prev,
              [creatorId]: [...(prev[creatorId] || []), ...newItems],
            }));
            setVisibleItemsCount((prev) => prev + newItems.length);
            setCurrentPage(nextPage);
            setHasMorePages(newItems.length === ITEMS_PER_PAGE && (response.totalPages || 0) > nextPage);
          } else {
            setHasMorePages(false);
          }
        }
      }
    } catch (error) {
      console.error('Failed to load more items:', error);
      setHasMorePages(false);
    } finally {
      setIsLoadingMore(false);
    }
  }, [selectedCreatorId, selectedCreator, currentPage, hasMorePages, isLoadingMore, setFeedData]);

  // Handle window scroll to detect when user reaches bottom
  useEffect(() => {
    if (!hasMorePages) return;

    const handleScroll = () => {
      const feedContainer = feedContainerRef.current;
      if (!feedContainer) return;

      // Get container position relative to viewport
      const containerRect = feedContainer.getBoundingClientRect();
      const containerBottom = containerRect.bottom;
      const windowHeight = window.innerHeight;
      
      // Load more when container bottom is near viewport bottom (within 200px)
      if (containerBottom <= windowHeight + 200 && hasMorePages && !isLoadingMore) {
        loadMoreItems();
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [hasMorePages, isLoadingMore, loadMoreItems]);

  // Scroll to target content when contentId is provided (from notification click)
  useEffect(() => {
    if (!targetContentId || feedLoading || creatorFeedLoading) return;

    const scrollToContent = () => {
      // Find the content element by data-content-id attribute
      const contentElement = document.querySelector(`[data-content-id="${targetContentId}"]`);
      
      if (contentElement) {
        // Scroll to the content with smooth behavior
        contentElement.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center',
          inline: 'nearest'
        });
        
        // Add a highlight effect
        contentElement.classList.add('highlight-content');
        setTimeout(() => {
          contentElement.classList.remove('highlight-content');
        }, 2000);
        
        return true;
      }
      return false;
    };

    // Try to scroll immediately if content is already loaded
    if (scrollToContent()) {
      return;
    }

    // If content not found, try loading more items and then scroll
    const checkAndScroll = () => {
      if (scrollToContent()) {
        return;
      }
      
      // If still not found and there are more pages, load more
      if (hasMorePages && !isLoadingMore) {
        loadMoreItems().then(() => {
          // Wait a bit for DOM to update, then try again
          setTimeout(() => {
            scrollToContent();
          }, 500);
        });
      }
    };

    // Wait for feed to load, then try scrolling
    const timeoutId = setTimeout(checkAndScroll, 500);
    
    return () => clearTimeout(timeoutId);
  }, [targetContentId, visibleFeedItems, feedLoading, creatorFeedLoading, hasMorePages, isLoadingMore, loadMoreItems]);

  // Mobile floating actions state
  const [activeMobileSection, setActiveMobileSection] = useState(null);

  return (
    <div className="mt-0 sm:mt-6 lg:mt-8">
      {/* Mobile Floating Actions */}
      <FloatingActions
        activeSection={activeMobileSection}
        onSectionChange={setActiveMobileSection}
        subscriptionsCount={allCreators.length}
        followingCount={following.length}
        renewalsCount={upcomingRenewals.length}
      />

      {/* Mobile Bottom Sheet */}
      <MobileBottomSheet
        isOpen={activeMobileSection !== null}
        section={activeMobileSection}
        onClose={() => setActiveMobileSection(null)}
        subscriptions={allCreators}
        selectedCreatorId={selectedCreatorId}
        onSelectCreator={(creatorOrId) => {
          if (typeof creatorOrId === 'object' && creatorOrId.creatorId) {
            handleCreatorSelectFromModal(creatorOrId);
          } else {
            handleCreatorSelection(creatorOrId);
          }
        }}
        following={following}
        followingLoading={followingLoading}
        onSelectFollowingCreator={(creator) => {
          if (typeof creator === 'object' && creator.creatorId) {
            const creatorId = creator.creatorId || creator.id;
            handleCreatorSelection(creatorId);
          } else {
            handleCreatorSelection(creator);
          }
        }}
        renewals={upcomingRenewals}
        renewalsLoading={upcomingRenewalsLoading}
      />

      <div className="subscriptions-grid-container grid gap-4 sm:gap-6 lg:gap-6 xl:gap-6 2xl:gap-8 px-0 sm:px-0 md:px-0 lg:px-8 pb-8 sm:pb-10 lg:pb-12 grid-cols-1 lg:grid-cols-[7fr_3fr] xl:grid-cols-[6.5fr_3.5fr] 2xl:grid-cols-[7fr_3fr] lg:items-start">
        {/* Main Feed Section - Scrollable */}
        <div className="subscriptions-feed space-y-4 sm:space-y-5 lg:space-y-6 px-0 sm:px-0 lg:px-0 lg:pr-4 xl:pr-4 2xl:pr-8">
          {/* Mobile: Subscriptions and Following at top - Hidden when using FABs */}
          {/* Cards are now accessible via floating action buttons on mobile */}
          <div className="lg:hidden hidden">
            {/* Hidden on mobile - use FloatingActions instead */}
          </div>

          <div className="flex items-center justify-between relative mt-2 sm:mt-4 lg:mt-0">
            <div className="flex items-center gap-2 sm:gap-3 lg:gap-5">
              <FloatingBubbles
                variant="subscription-hero"
                className="absolute left-0 top-1/2 z-0 h-10 w-10 sm:h-12 sm:w-12 lg:h-16 lg:w-16 -translate-y-1/2"
              />
              <div className="relative w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 flex items-center justify-center z-10 group">
                {/* Animated Bubbles around hearts */}
                <div className="absolute inset-0 pointer-events-none">
                  <span className="heart-bubble absolute top-0 left-0 w-2 h-2 rounded-full bg-pink-400/60" style={{ animationDelay: '0s', animationDuration: '3s' }} />
                  <span className="heart-bubble absolute top-2 right-1 w-1.5 h-1.5 rounded-full bg-purple-400/60" style={{ animationDelay: '0.5s', animationDuration: '3.5s' }} />
                  <span className="heart-bubble absolute bottom-1 left-2 w-2 h-2 rounded-full bg-cyan-400/60" style={{ animationDelay: '1s', animationDuration: '4s' }} />
                  <span className="heart-bubble absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full bg-pink-300/60" style={{ animationDelay: '1.5s', animationDuration: '3.2s' }} />
                  <span className="heart-bubble absolute top-1/2 left-0 w-1 h-1 rounded-full bg-purple-300/50" style={{ animationDelay: '2s', animationDuration: '3.8s' }} />
                  <span className="heart-bubble absolute top-1/2 right-0 w-1 h-1 rounded-full bg-cyan-300/50" style={{ animationDelay: '2.5s', animationDuration: '4.2s' }} />
                </div>
                {/* Shimmer overlay for hover effect */}
                <div className="heart-shimmer-overlay absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20" />
                <Heart className="h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7 absolute left-0 bottom-0 z-10 heart-icon" fill="url(#heart-gradient)" stroke="url(#heart-gradient)" />
                <Heart className="h-4 w-4 sm:h-4 sm:w-4 lg:h-5 lg:w-5 absolute right-0 top-0 z-10 heart-icon" fill="url(#heart-gradient)" stroke="url(#heart-gradient)" />
                {/* SVG Gradient Definition */}
                <svg className="absolute w-0 h-0">
                  <defs>
                    <linearGradient id="heart-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#EC4899" />
                      <stop offset="50%" stopColor="#D946EF" />
                      <stop offset="100%" stopColor="#A855F7" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold relative z-10">
                <span className="text-pink-300">Your</span>{" "}
                <span className="text-purple-200">Feed</span>
              </h2>
            </div>
            {selectedCreatorId && (
              <button
                onClick={handleShowAll}
                className="relative z-10 text-xs sm:text-sm font-medium transition-colors hover:opacity-80 whitespace-nowrap"
                style={{
                  color: '#D8B4FE', // Light purple color matching the image
                }}
              >
                Show All
              </button>
            )}
          </div>

          {/* Feed Container - Plain scroll view, scrollbar hidden */}
          <div
            ref={feedContainerRef}
            className="relative overflow-x-hidden feed-scroll-container"
            style={{
              scrollbarWidth: 'none', // Firefox
              msOverflowStyle: 'none', // IE/Edge
            }}
          >
            <style jsx>{`
              .feed-scroll-container::-webkit-scrollbar {
                display: none; /* Chrome, Safari, Opera */
              }
              .sidebar-independent-scroll::-webkit-scrollbar {
                width: 6px;
              }
              .sidebar-independent-scroll::-webkit-scrollbar-track {
                background: transparent;
              }
              .sidebar-independent-scroll::-webkit-scrollbar-thumb {
                background: rgba(255, 255, 255, 0.2);
                border-radius: 3px;
              }
              .sidebar-independent-scroll::-webkit-scrollbar-thumb:hover {
                background: rgba(255, 255, 255, 0.3);
              }
              
              /* Responsive fix for medium screens (Nest Hub Max / small laptops) */
              /* Prevents sidebar overlap on screens between 1024px and 1535px */
              @media (min-width: 1024px) and (max-width: 1535px) {
                /* Ensure grid maintains 2-column layout */
                .subscriptions-grid-container {
                  display: grid !important;
                  grid-template-columns: 6.5fr 3.5fr !important;
                  gap: 1.5rem !important;
                }
                
                /* Ensure sidebar stays within grid bounds */
                .subscriptions-sidebar {
                  position: relative !important;
                  width: 100% !important;
                  max-width: 100% !important;
                  transform: none !important;
                  margin-top: 0 !important;
                  right: auto !important;
                }
                
                /* Ensure feed section doesn't overflow */
                .subscriptions-feed {
                  max-width: 100% !important;
                  overflow-x: hidden !important;
                  padding-right: 0 !important;
                }
              }
              
              /* Additional fix for xl breakpoint (1280px - 1535px) */
              @media (min-width: 1280px) and (max-width: 1535px) {
                .subscriptions-grid-container {
                  grid-template-columns: 6.5fr 3.5fr !important;
                  gap: 1.5rem !important;
                }
              }
              
              /* Highlight effect for target content */
              .content-item-wrapper.highlight-content {
                animation: highlight-pulse 2s ease-in-out;
                outline: 2px solid rgba(168, 85, 247, 0.6);
                outline-offset: 4px;
                border-radius: 1rem;
              }
              
              @keyframes highlight-pulse {
                0%, 100% {
                  outline-color: rgba(168, 85, 247, 0.6);
                  outline-width: 2px;
                }
                50% {
                  outline-color: rgba(168, 85, 247, 1);
                  outline-width: 3px;
                }
              }
            `}</style>

            {/* Lazy loaded feed content */}
            <Suspense fallback={
              <FeedSkeletonLoader />
            }>
              {feedLoading || creatorFeedLoading ? (
                <FeedSkeletonLoader />
              ) : feedError ? (
                <div className="flex items-center justify-center h-64 sm:h-80 lg:h-96 rounded-2xl sm:rounded-3xl lg:rounded-[32px] border border-white/10 bg-white/5 backdrop-blur-xl p-4 sm:p-6">
                  <div className="text-red-400 text-sm sm:text-base">Failed to load feed. Please try again.</div>
                </div>
              ) : (visibleFeedItems && Array.isArray(visibleFeedItems) && visibleFeedItems.length > 0) ? (
                <div className="relative space-y-4 sm:space-y-5 lg:space-y-6 pb-4">
                  <FloatingBubbles
                    variant="subscription-feed"
                    className="absolute inset-0 z-0 -m-2 sm:-m-3 lg:-m-4 -ml-4 sm:-ml-6 lg:-ml-8 overflow-hidden"
                  />
                  <div className="relative z-10 space-y-4 sm:space-y-5 lg:space-y-6">
                    {visibleFeedItems.map((item) => {
                      const itemContentId = item.id || item.contentId || item.postId;
                      return (
                      <div 
                        key={item.id}
                        data-content-id={itemContentId}
                        className="content-item-wrapper"
                      >
                      <SubscriptionFeed 
                        feedItem={item}
                        onContentUpdate={(contentId) => {
                          // Refresh the feed after PPV purchase - reload first page only
                          const refreshFeed = async () => {
                            try {
                              if (!selectedCreatorId) {
                                // Refresh general feed
                                const response = await api.getFanFeed(1, ITEMS_PER_PAGE);
                                setFeedData({ general: response.items || [] });
                                setVisibleItemsCount(response.items?.length || ITEMS_PER_PAGE);
                                setCurrentPage(1);
                                setHasMorePages((response.items?.length || 0) === ITEMS_PER_PAGE && (response.totalPages || 0) > 1);
                              } else {
                                // Refresh creator feed
                                const creatorId = selectedCreator?.creatorId || selectedCreatorId;
                                if (creatorId) {
                                  const response = await api.getCreatorFeed(creatorId, 1, ITEMS_PER_PAGE);
                                  const items = response.items || [];
                                  setFeedData((prev) => ({
                                    ...prev,
                                    [creatorId]: items,
                                  }));
                                  setVisibleItemsCount(items.length);
                                  setCurrentPage(1);
                                  setHasMorePages(items.length === ITEMS_PER_PAGE && (response.totalPages || 0) > 1);
                                }
                              }
                            } catch (error) {
                              console.error('Failed to refresh feed after purchase:', error);
                            }
                          };
                          refreshFeed();
                        }}
                      />
                      </div>
                    );
                    })}
                  </div>
                  
                  {/* Loading more indicator */}
                  {isLoadingMore && ( 
                    <div className="flex items-center justify-center py-4 sm:py-5 lg:py-6">
                      <div className="text-white/60 text-xs sm:text-sm">Loading more...</div>
                    </div>
                  )}
                  
                  {/* End of feed indicator */}
                  {!hasMorePages && !isLoadingMore && selectedCreatorFeedItems && selectedCreatorFeedItems.length > 0 && (
                    <div className="flex items-center justify-center py-4 sm:py-5 lg:py-6">
                      <div className="text-white/40 text-xs sm:text-sm">You&apos;ve reached the end of your feed</div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 sm:h-80 lg:h-96 rounded-2xl sm:rounded-3xl lg:rounded-[32px] border border-white/10 bg-white/5 backdrop-blur-xl p-4 sm:p-6">
                  <div className="text-white/60 text-sm sm:text-base">No feed items found</div>
                </div>
              )}
            </Suspense>
          </div>
        </div>

        {/* Sidebar - Fixed position while scrolling feed on extra large screens only - Hidden on mobile */}
        <div 
          className="subscriptions-sidebar hidden lg:block w-full md:mt-6 lg:mt-0 lg:relative lg:w-auto lg:max-w-none xl:relative 2xl:fixed 2xl:top-[145px] 2xl:right-50 2xl:z-30 2xl:w-[25%] 2xl:-translate-x-[5%]"
          style={{
            maxHeight: 'calc(100vh - 145px)',
          }}
        >
          <div 
            className="w-full space-y-3 sm:space-y-4 sidebar-independent-scroll"
            style={{
              maxHeight: 'calc(100vh - 145px)',
              overflowY: 'auto',
              overflowX: 'hidden',
              paddingBottom: '1rem',
              scrollbarWidth: 'thin',
              scrollbarColor: 'rgba(255, 255, 255, 0.2) transparent',
            }}
          >
            {/* Subscriptions Card - Desktop */}
            <SubscriptionList
              subscriptions={allCreators}
              selectedCreatorId={selectedCreatorId}
              onSelectCreator={(creatorOrId) => {
                // Handle both direct ID selection (from clicking existing subscription) and creator object from modal
                if (typeof creatorOrId === 'object' && creatorOrId.creatorId) {
                  // Creator object from search modal
                  handleCreatorSelectFromModal(creatorOrId);
                } else {
                  // Direct ID selection (from clicking existing subscription)
                  handleCreatorSelection(creatorOrId);
                }
              }}
            />
            
            {/* Following Card - Desktop */}
            <Followers 
              following={following} 
              isLoading={followingLoading}
              selectedCreatorId={selectedCreatorId}
              onSelectCreator={(creator) => {
                // Handle creator selection from following section
                // For followers, just pass the creatorId directly - don't add to subscriptions
                if (typeof creator === 'object' && creator.creatorId) {
                  // Extract creatorId and select directly without adding to tempCreators
                  const creatorId = creator.creatorId || creator.id;
                  handleCreatorSelection(creatorId);
                } else {
                  handleCreatorSelection(creator);
                }
              }}
            />
            
            {/* Upcoming Renewals Card */}
            <UpcomingRenewals renewals={upcomingRenewals} isLoading={upcomingRenewalsLoading} />
          </div>
        </div>
      </div>
    </div>
  );
}

