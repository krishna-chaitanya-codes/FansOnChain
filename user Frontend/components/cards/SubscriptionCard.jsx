"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Heart, Loader2, UserPlus, Check } from "lucide-react";
import { api } from "@/lib/api/services";
import { toast } from "react-hot-toast";
import { refreshAfterSubscription } from "@/lib/utils/subscriptionRefresh";

// Helper function to convert hex to rgba with opacity
const hexToRgba = (hex, opacity = 0.9) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

// Index-based button gradients for Trending Creators
// Each position gets a unique gradient (5 gradients as specified)
const BUTTON_GRADIENTS = [
  {
    from: "#C84BFF", // Purple
    to: "#F97316", // Orange
    pill: "border-purple-300/50 bg-purple-500/20 text-purple-100",
  },
  {
    from: "#3B82F6", // Blue
    to: "#06B6D4", // Cyan
    pill: "border-sky-300/50 bg-sky-500/20 text-sky-100",
  },
  {
    from: "#10B981", // Green
    to: "#34D399", // Emerald
    pill: "border-emerald-300/50 bg-emerald-500/20 text-emerald-100",
  },
  {
    from: "#F59E0B", // Yellow
    to: "#EF4444", // Red
    pill: "border-amber-300/50 bg-amber-500/20 text-amber-100",
  },
  {
    from: "#EC4899", // Pink
    to: "#D946EF", // Purple
    pill: "border-pink-300/50 bg-pink-500/20 text-pink-100",
  },
];

// Get button gradient based on index (cycles through 4 gradients)
const getButtonGradient = (index = 0) => {
  return BUTTON_GRADIENTS[index % BUTTON_GRADIENTS.length];
};

const THEME_MAP = {
  art: {
    gradient: "from-[#7c3aed99] via-[#a855f766] to-[#ec48994d]",
    buttonFrom: "#d946ef", // Vibrant magenta
    buttonTo: "#ec4899", // Pink
    pill: "border-purple-300/50 bg-purple-500/20 text-purple-100",
  },
  music: {
    gradient: "from-[#2563eb99] via-[#38bdf866] to-[#0ea5e94d]",
    buttonFrom: "#7c3aed", // Deep purple
    buttonTo: "#3b82f6", // Blue
    pill: "border-sky-300/50 bg-sky-500/20 text-sky-100",
  },
  fitness: {
    gradient: "from-[#05966999] via-[#10b98166] to-[#22c55e4d]",
    buttonFrom: "#10b981", // Vivid green
    buttonTo: "#34d399", // Smooth two-tone green
    pill: "border-emerald-300/50 bg-emerald-500/20 text-emerald-100",
  },
  tech: {
    gradient: "from-[#f9731699] via-[#fb923c66] to-[#f43f5e4d]",
    buttonFrom: "#f97316", // Orange
    buttonTo: "#ef4444", // Red
    pill: "border-amber-300/50 bg-amber-500/20 text-amber-100",
  },
  default: {
    gradient: "from-slate-50099 via-slate-70066 to-slate-9004d",
    buttonFrom: "#d946ef", // Vibrant magenta (matches first button)
    buttonTo: "#ec4899", // Pink
    pill: "border-white/25 bg-white/15 text-white",
  },
};

export function SubscriptionCard({
  bannerSrc,
  avatarSrc,
  name,
  handle,
  verified = false,
  category,
  subscribers,
  rating,
  price,
  isLive = false,
  theme = "default",
  index = 0, // Index for position-based gradient (0, 1, 2, 3)
  creatorId, // Creator ID for subscription
  buttonColor, // Tailwind gradient classes like "from-pink-500 to-purple-500"
  isSubscribed: initialIsSubscribed = false, // ✅ Initial subscription status from API
  isFollowed: initialIsFollowed = false, // ✅ Initial follow status from API
}) {
  // Use buttonColor if provided, otherwise use index-based gradient, otherwise use theme-based
  let buttonGradientClass = buttonColor;
  let buttonGradientStyle = null;
  if (!buttonGradientClass) {
    const buttonGradient = index !== undefined && index !== null 
      ? getButtonGradient(index) 
      : { from: THEME_MAP[theme]?.buttonFrom || THEME_MAP.default.buttonFrom, to: THEME_MAP[theme]?.buttonTo || THEME_MAP.default.buttonTo };
    // Use inline style for hex colors (fallback)
    buttonGradientStyle = {
      backgroundImage: `linear-gradient(to right, ${buttonGradient.from}, ${buttonGradient.to})`
    };
  }
  
  const palette = THEME_MAP[theme] ?? THEME_MAP.default;
  
  // Get avatar initial
  const avatarInitial = name?.charAt(0)?.toUpperCase() || "C";

  // Skeleton loader state management
  const [isSkeletonActive, setIsSkeletonActive] = useState(false);
  const timeoutRef = useRef(null);
  const cardRef = useRef(null);

  // Subscription state management
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(initialIsSubscribed); // ✅ Initialize from prop
  const [showTierModal, setShowTierModal] = useState(false);
  const [tiers, setTiers] = useState([]);
  const [isLoadingTiers, setIsLoadingTiers] = useState(false);
  const [floatingHearts, setFloatingHearts] = useState([]);
  
  // Follow state management
  const [isFollowing, setIsFollowing] = useState(initialIsFollowed); // ✅ Initialize from prop
  const [isFollowingLoading, setIsFollowingLoading] = useState(false);
  
  // ✅ Update state when props change (e.g., when data is refreshed)
  useEffect(() => {
    setIsSubscribed(initialIsSubscribed);
  }, [initialIsSubscribed]);
  
  useEffect(() => {
    setIsFollowing(initialIsFollowed);
  }, [initialIsFollowed]);

  // Handle mouse enter - start skeleton effect
  const handleMouseEnter = () => {
    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    // Activate skeleton overlay
    setIsSkeletonActive(true);
    
    // Auto-dismiss after exactly 3 seconds
    timeoutRef.current = setTimeout(() => {
      setIsSkeletonActive(false);
    }, 3000);
  };

  // Handle mouse leave - clean up if needed
  const handleMouseLeave = () => {
    // Optional: Dismiss immediately on mouse leave
    // For now, we let it complete its 3-second cycle
    // Uncomment below to dismiss immediately on leave:
    // if (timeoutRef.current) {
    //   clearTimeout(timeoutRef.current);
    //   setIsSkeletonActive(false);
    // }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (showTierModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showTierModal]);

  // Handle subscribe button click
  const handleSubscribeClick = async () => {
    if (!creatorId) {
      toast.error('Creator ID is required for subscription');
      return;
    }

    setIsSubscribing(true);
    setIsLoadingTiers(true);

    try {
      // Fetch available tiers for this creator
      const availableTiers = await api.getCreatorTiers(creatorId);
      if (!availableTiers || availableTiers.length === 0) {
        toast.error('No subscription tiers available for this creator');
        setIsSubscribing(false);
        setIsLoadingTiers(false);
        return;
      }

      if (availableTiers.length === 1) {
        // If only one tier, subscribe directly
        await handleSubscribe(availableTiers[0].id);
      } else {
        // Show tier selection modal
        setTiers(availableTiers);
        setShowTierModal(true);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load subscription options';
      toast.error(errorMessage);
    } finally {
      setIsSubscribing(false);
      setIsLoadingTiers(false);
    }
  };

  // Handle subscription with selected tier
  const handleSubscribe = async (tierId) => {
    if (!creatorId || !tierId) {
      toast.error('Creator ID and Tier ID are required');
      return;
    }

    setIsSubscribing(true);

    try {
      const result = await api.subscribeToCreator({
        creatorId: Number(creatorId),
        tierId: Number(tierId),
        autoRenew: true,
      });

      // Check if result indicates an error (returned instead of thrown)
      if (result?.error) {
        if (result.status === 401) {
          toast.error('Please log in again to subscribe');
        } else {
          toast.error(result.message || 'Failed to subscribe');
        }
        return;
      }

      if (result.message === 'subscribed') {
        setIsSubscribed(true);
        toast.success(`Successfully subscribed to ${name}!`);
        setShowTierModal(false);
        
        // Refresh APIs after successful subscription
        refreshAfterSubscription(Number(creatorId));
        
        // Create single floating heart animation - appear from button center
        setFloatingHearts([{
          id: Date.now(),
          x: 50, // Center of button area
        }]);
        
        // Remove heart after animation completes
        setTimeout(() => {
          setFloatingHearts([]);
        }, 2500);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Subscription failed';
      
      if (errorMessage.toLowerCase().includes('already subscribed')) {
        toast.error('You are already subscribed to this creator');
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setIsSubscribing(false);
    }
  };

  // Format billing cycle for display
  const formatBillingCycle = (cycle) => {
    if (!cycle) return '';
    return cycle.charAt(0).toUpperCase() + cycle.slice(1);
  };

  // Format price for display
  const formatPrice = (tier) => {
    if (tier.priceUsd) {
      return `$${parseFloat(tier.priceUsd).toFixed(2)}`;
    }
    if (tier.priceCrypto) {
      return `${parseFloat(tier.priceCrypto).toFixed(4)} ${tier.currency || 'SOL'}`;
    }
    return 'Free';
  };

  // Handle follow button click
  const handleFollowClick = async () => {
    if (!creatorId) {
      toast.error('Creator ID is required to follow');
      return;
    }

    setIsFollowingLoading(true);

    try {
      if (isFollowing) {
        // ✅ Unfollow: DELETE /follow/:creatorId
        await api.unfollowCreator(Number(creatorId));
        setIsFollowing(false);
        toast.success(`Unfollowed ${name}`);
      } else {
        // ✅ Follow: POST /follow/:creatorId
        await api.followCreator(Number(creatorId));
        setIsFollowing(true);
        toast.success(`Following ${name}`);
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to follow creator';
      
      // Handle specific error cases
      if (error.response?.status === 409) {
        // Already following - update state to reflect reality
        setIsFollowing(true);
        toast.error('You are already following this creator');
      } else if (error.response?.status === 404) {
        // Not following when trying to unfollow - update state
        if (isFollowing) {
          setIsFollowing(false);
        }
        toast.error(errorMessage);
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setIsFollowingLoading(false);
    }
  };

  return (
    <div 
      ref={cardRef}
      className="rounded-2xl overflow-hidden shadow-lg transition-transform hover:scale-105 bg-black/40 backdrop-blur-sm"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Floating Heart Animation */}
      {floatingHearts.map((heart) => (
        <div
          key={heart.id}
          className="absolute pointer-events-none z-50"
          style={{
            left: `${heart.x}%`,
            bottom: '15%',
            transform: 'translateX(-50%)',
            animation: `floatHeart 2.5s ease-out forwards`,
          }}
        >
          <Heart className="h-6 w-6 text-pink-500 fill-pink-500 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]" />
        </div>
      ))}
      
      {/* Card Image Section */}
      <div className="relative h-48 w-full overflow-hidden">
        {bannerSrc ? (
          <Image 
            src={bannerSrc || "/placeholder.svg"}
            alt={name}
            fill
            className="object-cover object-center"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            unoptimized={bannerSrc?.includes('localhost') || bannerSrc?.startsWith('http://localhost') || bannerSrc?.startsWith('https://localhost')}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-black/40 text-sm text-white/60">
            Banner coming soon
          </div>
        )}
        
        {isLive && (
          <div className="absolute top-4 left-4 bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            LIVE
          </div>
        )}
        
        <div className="absolute bottom-4 left-4 flex items-center gap-3">
          {/* Avatar with initial */}
          <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-lg">
            <span className="text-black font-semibold text-lg">{avatarInitial}</span>
          </div>
          {/* Name and username */}
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-white font-bold text-base leading-tight drop-shadow-lg">{name}</h3>
              {verified && (
                <div className="w-5 h-5 rounded-full border-2 border-blue-500 flex items-center justify-center">
                  <Check className="w-3 h-3 text-blue-500" strokeWidth={3} />
                </div>
              )}
            </div>
            <p className="text-white/90 text-xs font-normal drop-shadow-lg">{handle}</p>
          </div>
        </div>
      </div>

      {/* Card Content Section */}
      <div className="px-6 py-4">
        <div className="mb-4 h-2"></div>

        {/* Stats */}
        <div className="flex justify-between mb-6">
          <div>
            <p className="text-white/60 text-xs font-medium mb-1">Subscribers</p>
            <p className="text-white text-base font-bold">{subscribers}</p>
          </div>
          <div className="text-right">
            <p className="text-white/60 text-xs font-medium mb-1">Monthly</p>
            <p className="text-white text-base font-bold">{price}</p>
          </div>
        </div>

        {/* Subscribe Button */}
        <div className="flex gap-3">
          <Button 
            onClick={handleSubscribeClick}
            disabled={isSubscribing || !creatorId}
            className={buttonGradientClass ? `flex-1 bg-gradient-to-r ${buttonGradientClass} hover:opacity-90 text-white font-bold text-sm py-1 rounded-lg transition-all shadow-lg hover:shadow-xl` : `flex-1 hover:opacity-90 text-white font-bold text-sm py-1 rounded-lg transition-all shadow-lg hover:shadow-xl`}
            style={buttonGradientStyle || undefined}
          >
            {isSubscribing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Heart className={`w-3.5 h-3.5 mr-2 ${isSubscribed ? "fill-pink-500 text-pink-500" : ""}`} />
                {isSubscribed ? "Subscribed" : "Subscribe"}
              </>
            )}
          </Button>
          <Button 
            onClick={handleFollowClick}
            disabled={isFollowingLoading || !creatorId}
            className="bg-white/10 hover:bg-white/20 text-white py-1 px-4 rounded-lg transition-all shadow-lg hover:shadow-xl border border-white/20"
          >
            {isFollowingLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isFollowing ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <UserPlus className="w-3.5 h-3.5" />
            )}
          </Button>
        </div>
      </div>

      {/* Tier Selection Modal */}
      <Dialog open={showTierModal} onOpenChange={setShowTierModal}>
        <DialogContent 
          className="bg-linear-to-br from-slate-900 via-purple-900/30 to-slate-900 border-white/20 shadow-[0_35px_90px_rgba(10,8,25,0.55)] rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-0 text-white"
        >
          {/* Modal Header */}
          <DialogHeader className="p-6 border-b border-white/10">
            <DialogTitle className="text-2xl font-bold text-white">
              Choose Subscription Tier
            </DialogTitle>
            <DialogDescription className="text-white/70 text-sm mt-2">
              Select a subscription tier to continue
            </DialogDescription>
          </DialogHeader>

          {/* Tiers List */}
          <div className="p-6 space-y-3">
            {isLoadingTiers ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 text-purple-400 animate-spin" />
              </div>
            ) : tiers.length === 0 ? (
              <p className="text-white/70 text-center py-8">No tiers available</p>
            ) : (
              tiers.map((tier) => (
                <button
                  key={tier.id}
                  onClick={() => handleSubscribe(tier.id)}
                  disabled={isSubscribing}
                  className="w-full p-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-purple-500/50 rounded-xl text-left transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                >
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <h4 className="text-white font-semibold text-lg mb-1">{tier.name || 'Unnamed Tier'}</h4>
                      <p className="text-purple-300/80 text-sm mb-2">
                        {formatBillingCycle(tier.billingCycle)}
                      </p>
                      {tier.benefits && (
                        <p className="text-white/60 text-xs mt-2 line-clamp-2">{tier.benefits}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-white font-bold text-xl">{formatPrice(tier)}</p>
                      {tier.currency && tier.priceUsd && (
                        <p className="text-white/50 text-xs mt-1">{tier.currency}</p>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Modal Footer */}
          <DialogFooter className="p-6 border-t border-white/10">
            <Button
              onClick={() => setShowTierModal(false)}
              variant="outline"
              className="w-full bg-white/10 hover:bg-white/20 border-white/20 text-white rounded-lg font-semibold transition-colors"
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}


