"use client"

import { useState, useEffect, useRef, useCallback, Suspense } from "react"
import Image from "next/image"
import { motion, AnimatePresence } from "framer-motion"
import { Heart, MessageCircle, Share2, Bookmark, ArrowLeft, ArrowRight, Crown, Flame, Search, Wallet, Bell, LogOut, ChevronLeft } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { HeartAvatar } from "@/components/ui/HeartAvatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FloatingBubbles } from "@/components/effects/FloatingBubbles"
import { TrendingCreatorCard } from "@/features/trending-creators/components/TrendingCreatorCard"
import { api } from "@/lib/api/services"
import { BASE_API_URL, API_ROUTES } from "@/lib/api/routes"
import { getToken } from "@/lib/utils/auth"
import { getImageUrl } from "@/lib/utils/imageUrl"
import { ProgressiveImage } from "@/components/media/ProgressiveImage"
import { StreamingVideo } from "@/components/media/StreamingVideo"
import { ImageSkeleton, FeedSkeleton } from "@/components/ui/skeletons"
import { CommentSection } from "@/components/comments/CommentSection.lazy"
import { io } from "socket.io-client"
import { startTransition } from "react"
import { toast } from "sonner"
import { SiteFooter } from "@/components/SiteFooter"

export default function FeedPage() {
  const router = useRouter()
  const [allPosts, setAllPosts] = useState([])
  const [displayedPosts, setDisplayedPosts] = useState([])
  const [featuredCreators, setFeaturedCreators] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingPosts, setLoadingPosts] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [activeCategory, setActiveCategory] = useState("all")
  const [hasMore, setHasMore] = useState(true)
  const [isAutoScrolling, setIsAutoScrolling] = useState(true)
  const [mediaViewerOpen, setMediaViewerOpen] = useState(false)
  const [viewingPost, setViewingPost] = useState(null)
  const [postLikes, setPostLikes] = useState({}) // { postId: { count, isLiked, isLiking } }
  const [postComments, setPostComments] = useState({}) // { postId: { count, showDialog } }
  const [commentDialogs, setCommentDialogs] = useState({}) // { postId: boolean }
  const carouselRef = useRef(null)
  const loadMoreRef = useRef(null)
  const autoScrollIntervalRef = useRef(null)
  const socketRefs = useRef({}) // Store socket connections per post
  const POSTS_PER_PAGE = 20

  // Dashboard-style state
  const [fan, setFan] = useState({
    name: "User",
    avatar: "",
  })
  const [loggingOut, setLoggingOut] = useState(false)
  const [showWalletPanel, setShowWalletPanel] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifications, setNotifications] = useState(0)
  
  const wallet = {
    address: "8x7Kj2...G7dF",
    balance: 1781.78,
  }

  // Fetch fan user data
  useEffect(() => {
    const fetchFanData = async () => {
      try {
        const data = await api.getUserMe()
        const fullName = [data.firstName, data.lastName].filter(Boolean).join(" ") || data.username || "User"
        setFan({
          name: fullName,
          avatar: data.profileImage || "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=200",
        })
      } catch (error) {
        console.error("Failed to fetch fan data:", error)
      }
    }
    
    fetchFanData()
  }, [])

  // Logout handler
  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await api.logout()
    } catch (error) {
      // Continue with client-side cleanup
    } finally {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("userRole")
      }
      router.replace("/")
      setLoggingOut(false)
    }
  }

  // Fetch trending creators from API
  const fetchTrendingCreators = useCallback(async () => {
    try {
      setLoading(true)
      const content = await api.getTrendingContent()
      
      
      // Map backend data to TrendingCreatorCard format
      // Backend returns: { creatorName, creatorUsername, creatorProfileImage, subscribers, monthlyPrice, contentPreviewImage, contentId, creatorId, isSubscribed, isFollowed }
      const mappedCreators = await Promise.all((content || []).map(async (item) => {
        // Debug: Log contentId to verify it's being returned
         
        
        // Use secure proxy route for content preview image if contentId is available
        // Otherwise fallback to direct URL (for backward compatibility)
        let bannerSrc = null;
        if (item.contentId) {
          // If contentPreviewType is "thumbnail", it means it's a video
          // For videos: use type=media (not type=thumbnail) and extract thumbnail from response
          // For images: use type=media (same as before)
          // Always use type=media - for videos, thumbnail will be extracted from media API response
          bannerSrc = `/api/content-media?contentId=${item.contentId}&type=media`;
        } else if (item.contentPreviewImage) {
          // Fallback: prepend BASE_URL if it's a relative path
          bannerSrc = item.contentPreviewImage.startsWith('/') 
            ? `${BASE_API_URL}${item.contentPreviewImage}`
            : item.contentPreviewImage;
        }
        
        // Use new profile image endpoint with creator's userId
        const creatorId = item.creatorId || item.id || null;
        const avatarSrc = creatorId ? await api.getProfileImageUrl(creatorId) : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200';
        
        return {
          creatorId: creatorId,
          name: item.creatorName || 'Unknown Creator',
          handle: item.creatorUsername ? `@${item.creatorUsername}` : '@unknown',
          avatarSrc: avatarSrc,
          bannerSrc: bannerSrc || 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800',
          contentId: item.contentId || null,
          contentPreviewType: item.contentPreviewType || 'media',
          subscribers: item.subscribers ? item.subscribers.toLocaleString() : '0',
          price: item.monthlyPrice ? `$${item.monthlyPrice.toFixed(2)}` : '$0.00',
          isSubscribed: item.isSubscribed || false,
          isFollowed: item.isFollowed || false,
          isLive: false, // API doesn't provide this yet
        }
      }));
      
      setFeaturedCreators(mappedCreators)
      setLoading(false)
    } catch (error) {
      console.error("Error fetching trending creators:", error)
      setFeaturedCreators([])
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTrendingCreators()
  }, [fetchTrendingCreators])

  // Fetch feed posts based on active category
  useEffect(() => {
    const fetchFeedPosts = async () => {
      try {
        setLoadingPosts(true)
        setLoadingMore(true)
        
        // Fetch feed data based on category
        let feedResponse
        if (activeCategory === "trending") {
          // For trending, use trending content API
          const trendingContent = await api.getTrendingContent()
          // Extract content from trending creators (if available)
          // For now, use general feed for trending tab
          feedResponse = await api.getFanFeed(1, 50)
        } else if (activeCategory === "following") {
          // For following, fetch feed (which includes followed creators' content)
          feedResponse = await api.getFanFeed(1, 50)
        } else {
          // For "all" and "new", use general feed
          feedResponse = await api.getFanFeed(1, 50)
        }
        
        
        // Map feed items to posts format
        const mappedPosts = await Promise.all((feedResponse.items || []).map(async (item) => {
          // Handle thumbnail/media URL - use getImageUrl for proper conversion
          let thumbnailUrl = item.thumbnailUrl ? getImageUrl(item.thumbnailUrl) : null
          if (!thumbnailUrl && item.mediaUrl) {
            thumbnailUrl = getImageUrl(item.mediaUrl)
          }
          
          // Handle mediaUrl
          let mediaUrl = item.mediaUrl ? getImageUrl(item.mediaUrl) : null
          
          // Determine content type
          const fileType = item.fileType?.toLowerCase() || ''
          const isVideo = fileType === 'video' || fileType.includes('video')
          const isImage = fileType === 'image' || fileType.includes('image')
          
          // Get creator info
          const creator = item.creator || {}
          const creatorName = creator.firstName && creator.lastName 
            ? `${creator.firstName} ${creator.lastName}` 
            : creator.username || 'Unknown Creator'
          const creatorHandle = creator.username ? `@${creator.username}` : '@unknown'
          // Use new profile image endpoint with creator's userId
          const creatorId = creator.id || item.creatorId || null;
          const creatorAvatar = creatorId ? await api.getProfileImageUrl(creatorId) : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200'
          
          // Check if content should be blurred
          const isBlurred = item.isBlurred || false
          const isPPV = item.visibilityFor === "ppv" && !item.canAccess
          
          return {
            id: item.id || item.contentId,
            creatorId: creator.id || item.creatorId || null,
            creatorName: creatorName,
            creatorAvatar: creatorAvatar,
            creatorUsername: creatorHandle,
            type: isVideo ? 'video' : 'image',
            mediaUrl: mediaUrl || thumbnailUrl,
            thumbnailUrl: thumbnailUrl,
            caption: item.description || item.title || '',
            likes: item.likesCount || item.likes || 0,
            comments: item.commentCount || item.comments || 0,
            timestamp: item.createdAt || item.createdAtAgo || new Date().toISOString(),
            category: activeCategory, // Use current active category
            canAccess: item.canAccess !== undefined ? item.canAccess : true,
            isBlurred: isBlurred,
            isPPV: isPPV,
            blurReason: item.blurReason || null,
            visibilityFor: item.visibilityFor || null,
          }
        }))
        
        setAllPosts(mappedPosts)
        setDisplayedPosts(mappedPosts.slice(0, POSTS_PER_PAGE))
        setCurrentPage(1)
        setHasMore(mappedPosts.length > POSTS_PER_PAGE)
        
        // Initialize likes and comments state
        const initialLikes = {}
        const initialComments = {}
        mappedPosts.forEach((post) => {
          initialLikes[post.id] = {
            count: post.likes || 0,
            isLiked: false,
            isLiking: false,
          }
          initialComments[post.id] = {
            count: post.comments || 0,
          }
        })
        setPostLikes(initialLikes)
        setPostComments(initialComments)
      } catch (error) {
        console.error('Error fetching feed posts:', error)
        setAllPosts([])
        setDisplayedPosts([])
      } finally {
        setLoadingPosts(false)
        setLoadingMore(false)
      }
    }

    fetchFeedPosts()
  }, [activeCategory])

  const loadMorePosts = useCallback(() => {
    if (loadingMore || !hasMore) return

    setLoadingMore(true)
    setTimeout(() => {
      const filteredPosts =
        activeCategory === "all" ? allPosts : allPosts.filter((post) => post.category === activeCategory)

      const nextPage = currentPage + 1
      const startIndex = currentPage * POSTS_PER_PAGE
      const endIndex = nextPage * POSTS_PER_PAGE
      const newPosts = filteredPosts.slice(startIndex, endIndex)

      if (newPosts.length > 0) {
        setDisplayedPosts((prev) => [...prev, ...newPosts])
        setCurrentPage(nextPage)
        setHasMore(endIndex < filteredPosts.length)
      } else {
        setHasMore(false)
      }

      setLoadingMore(false)
    }, 500)
  }, [currentPage, allPosts, loadingMore, hasMore, activeCategory])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMorePosts()
        }
      },
      { threshold: 0.1 },
    )

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current)
    }

    return () => {
      observer.disconnect()
    }
  }, [hasMore, loadingMore, loadMorePosts])

  // Auto-scroll for carousel with seamless loop
  useEffect(() => {
    if (!isAutoScrolling || !carouselRef.current || featuredCreators.length === 0) return

    const carousel = carouselRef.current
    const cardWidth = 340 // Max card width (updated to match md:w-[340px])
    const gap = 16 // gap-4 = 16px
    const scrollAmount = cardWidth + gap
    
    // Calculate the width of one complete set
    const singleSetWidth = featuredCreators.length * (cardWidth + gap)

    // Set initial scroll position to show overflow on left side
    carousel.scrollLeft = scrollAmount * 0.5

    // Start auto-scroll after a small delay
    const startDelay = setTimeout(() => {
      autoScrollIntervalRef.current = setInterval(() => {
        if (!carousel) return

        const { scrollLeft } = carousel

        // Check if we've scrolled past the first set of creators
        if (scrollLeft >= singleSetWidth - scrollAmount) {
          // Jump back to start instantly for seamless loop
          carousel.scrollTo({ left: 0, behavior: 'instant' })
          // Then scroll smoothly to the first card
          setTimeout(() => {
            carousel.scrollBy({ left: scrollAmount, behavior: 'smooth' })
          }, 50)
        } else {
          // Normal smooth scroll to next card
          carousel.scrollBy({ left: scrollAmount, behavior: 'smooth' })
        }
      }, 3000) // Auto-scroll every 3 seconds
    }, 1000) // Initial delay to ensure DOM is ready

    return () => {
      clearTimeout(startDelay)
      if (autoScrollIntervalRef.current) {
        clearInterval(autoScrollIntervalRef.current)
      }
    }
  }, [isAutoScrolling, featuredCreators.length])

  // Manual arrow scroll for carousel
  const handleCarouselPrevClick = () => {
    if (!carouselRef.current || featuredCreators.length === 0) return
    const cardWidth = 340 // match md:w-[340px]
    const gap = 16 // gap-4 = 16px
    const scrollAmount = cardWidth + gap
    carouselRef.current.scrollBy({ left: -scrollAmount, behavior: "smooth" })
  }

  const handleCarouselNextClick = () => {
    if (!carouselRef.current || featuredCreators.length === 0) return
    const cardWidth = 340 // match md:w-[340px]
    const gap = 16 // gap-4 = 16px
    const scrollAmount = cardWidth + gap
    carouselRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" })
  }

  // Pause auto-scroll on hover
  const handleCarouselMouseEnter = () => {
    setIsAutoScrolling(false)
  }

  // Resume auto-scroll when mouse leaves
  const handleCarouselMouseLeave = () => {
    setIsAutoScrolling(true)
  }

  const formatTimeAgo = (timestamp) => {
    const seconds = Math.floor((new Date().getTime() - new Date(timestamp).getTime()) / 1000)
    if (seconds < 60) return `${seconds}s ago`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
    return `${Math.floor(seconds / 86400)}d ago`
  }

  const handleCategoryChange = (category) => {
    setActiveCategory(category)
    // The useEffect will handle fetching new data for the category
  }

  // Fetch initial like status for all posts
  useEffect(() => {
    const fetchLikedContentIds = async () => {
      const token = getToken()
      if (!token || displayedPosts.length === 0) return

      try {
        const response = await fetch(API_ROUTES.USER_LIKES.LIKED_CONTENT_IDS, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        })
        
        if (response.ok) {
          const likedIds = await response.json()
          setPostLikes((prev) => {
            const updated = { ...prev }
            displayedPosts.forEach((post) => {
              if (updated[post.id]) {
                updated[post.id] = {
                  ...updated[post.id],
                  isLiked: likedIds.includes(Number(post.id)) || likedIds.includes(String(post.id)),
                }
              }
            })
            return updated
          })
        }
      } catch (error) {
        console.error('Failed to fetch liked content IDs:', error)
      }
    }

    fetchLikedContentIds()
  }, [displayedPosts])

  // Handle like button click
  const handleLikeClick = useCallback(async (postId) => {
    const postLike = postLikes[postId]
    if (!postLike || postLike.isLiking || !postId) return

    const token = getToken()
    if (!token) {
      toast.error('Please sign in to like content')
      return
    }

    // Optimistic update
    setPostLikes((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        isLiking: true,
        isLiked: !prev[postId].isLiked,
        count: prev[postId].isLiked ? prev[postId].count - 1 : prev[postId].count + 1,
      },
    }))

    try {
      const response = await fetch(API_ROUTES.USER_LIKES.LIKE, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contentId: Number(postId),
          targetType: 'content',
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to like content')
      }

      const data = await response.json()
      
      startTransition(() => {
        setPostLikes((prev) => ({
          ...prev,
          [postId]: {
            ...prev[postId],
            isLiked: data.likeStatus !== undefined ? data.likeStatus : data.liked !== undefined ? data.liked : !prev[postId].isLiked,
            count: data.likesCount !== undefined ? data.likesCount : prev[postId].count,
            isLiking: false,
          },
        }))
      })
    } catch (error) {
      console.error('Failed to like content:', error)
      // Revert optimistic update
      setPostLikes((prev) => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          isLiked: !prev[postId].isLiked,
          count: prev[postId].isLiked ? prev[postId].count + 1 : prev[postId].count - 1,
          isLiking: false,
        },
      }))
      toast.error('Failed to like content. Please try again.')
    }
  }, [postLikes])

  // Handle comment button click
  const handleCommentClick = useCallback((postId) => {
    if (!postId) {
      toast.error('Unable to open comments')
      return
    }
    setCommentDialogs((prev) => ({
      ...prev,
      [postId]: true,
    }))
  }, [])

  // Setup WebSocket for real-time updates
  useEffect(() => {
    const token = getToken()
    if (!token) return

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || BASE_API_URL || 'http://localhost:3002'
    
    displayedPosts.forEach((post) => {
      const postId = post.id
      if (!postId || socketRefs.current[postId]) return

      const socket = io(`${wsUrl}/realtime`, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
      })

      socketRefs.current[postId] = socket

      socket.on('connect', () => {
        socket.emit('join-content', { contentId: Number(postId) })
      })

      socket.on('content-liked', (data) => {
        if (data.contentId === Number(postId) || String(data.contentId) === String(postId)) {
          startTransition(() => {
            setPostLikes((prev) => ({
              ...prev,
              [postId]: {
                ...prev[postId],
                count: data.likesCount || prev[postId]?.count || 0,
              },
            }))
          })
        }
      })

      socket.on('comment-count-updated', (data) => {
        if (data.contentId === String(postId) || Number(data.contentId) === Number(postId)) {
          startTransition(() => {
            setPostComments((prev) => ({
              ...prev,
              [postId]: {
                ...prev[postId],
                count: data.commentCount || prev[postId]?.count || 0,
              },
            }))
          })
        }
      })
    })

    return () => {
      Object.keys(socketRefs.current).forEach((postId) => {
        const socket = socketRefs.current[postId]
        if (socket) {
          socket.emit('leave-content', { contentId: Number(postId) })
          socket.disconnect()
          delete socketRefs.current[postId]
        }
      })
    }
  }, [displayedPosts])

  if (loading) {
    return (
      <div className="page-wrapper">
        <FloatingBubbles variant="background" className="fixed inset-0 z-0 pointer-events-none" />
        <div className="container mx-auto px-6 py-8 relative z-10">
          <FeedSkeleton count={6} />
        </div>
        <SiteFooter />
      </div>
    )
  }

  return (
    <div className="page-wrapper">
      {/* Background floating bubbles */}
      <FloatingBubbles
        variant="background"
        className="fixed inset-0 z-0 pointer-events-none"
      />
      
      {/* Header */}
      <header className="sticky top-0 bg-black/30 backdrop-blur-2xl border-b border-white/10 z-50 shadow-lg shadow-black/10">
        <div className="container mx-auto px-6 py-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg overflow-hidden bg-white/5 backdrop-blur-sm border border-white/10 shrink-0">
              <Image
                src="/foc-logo.jpg"
                alt="Fans On Chain"
                width={48}
                height={48}
                className="object-contain"
                unoptimized
              />
            </div>
            <div className="shrink-0">
              <h1 className="text-[16px] font-semibold text-white leading-tight whitespace-nowrap">Fans On Chain</h1>
              <p className="text-[11px] text-purple-300/80 leading-tight whitespace-nowrap">
                Welcome back, {fan.name.split(" ")[0]}!
              </p>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-end gap-4">
            <div className="flex items-center gap-3 bg-white/10 border border-white/10 rounded-full px-4 py-2 cursor-pointer">
              <Wallet className="h-5 w-5 text-purple-200" />
              <span className="text-xs text-gray-200 font-medium">{wallet.address}</span>
              <span className="text-xs font-semibold bg-green-500/20 text-green-200 px-2 py-1 rounded-full">
                ${wallet.balance.toLocaleString()}
              </span>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="relative text-white hover:bg-white/10"
            >
              <Bell className="h-5 w-5" />
              {notifications > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 bg-linear-to-r from-pink-500 to-red-500 text-xs animate-pulse">
                  {notifications}
                </Badge>
              )}
            </Button>

            <div className="relative">
              <Avatar
                className="w-10 h-10 border-2 border-purple-500/50 cursor-pointer"
              >
                <AvatarImage src={api.getProfileImageUrl()} />
                <AvatarFallback>{fan.name.charAt(0)}</AvatarFallback>
              </Avatar>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/10"
                >
                  <LogOut className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="bg-slate-900 text-white border-white/10"
              >
                <DropdownMenuItem
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="focus:bg-white/10 focus:text-white cursor-pointer"
                >
                  {loggingOut ? "Logging out..." : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="py-8 relative overflow-visible z-10">
        {/* Trending Creators - Carousel with Overflow */}
        <section className="relative mb-0 pb-0">
          <div className="relative z-10 mx-auto">
            {/* Title section with Back button - Enhanced design */}
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-8 px-6 max-w-[1800px] mx-auto"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Back Button - Glass effect */}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  onClick={() => router.push('/fan/dashboard')}
                    className="group flex items-center justify-center w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 text-white hover:bg-white/20 hover:border-white/30 transition-all duration-300 shadow-lg shadow-purple-500/10"
                >
                    <ChevronLeft className="h-6 w-6 group-hover:-translate-x-0.5 transition-transform" />
                  </motion.button>

                  {/* Icon Container - Gradient effect */}
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl blur-lg opacity-60" />
                    <div className="relative rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 p-3.5 shadow-xl shadow-orange-500/30">
                      <Flame className="w-6 h-6 text-white" />
                </div>
                  </div>

                  {/* Title - Enhanced typography */}
                  <div>
                    <h2 className="text-3xl md:text-4xl font-bold">
                  <span className="text-white">Trending </span>
                      <span className="bg-gradient-to-r from-purple-200 to-pink-200 bg-clip-text text-transparent">Creators</span>
                </h2>
                    <p className="text-sm text-white/50 mt-1 hidden sm:block">Discover the most popular creators</p>
              </div>
            </div>
            
                {/* Right side - Stats badge */}
                <div className="hidden md:flex items-center gap-3">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-xl border border-white/10">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-sm text-white/70">{featuredCreators.length} Creators</span>
                  </div>
                </div>
              </div>
            </motion.div>
            
            {/* Carousel with visible overflow and auto-scroll - Enhanced styling */}
            <div className="relative w-full overflow-visible">
              {/* Gradient fade overlays for smooth edge appearance */}
              <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-slate-900 to-transparent z-10 pointer-events-none hidden md:block" />
              <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-slate-900 to-transparent z-10 pointer-events-none hidden md:block" />
              
              <div 
                ref={carouselRef}
                onMouseEnter={handleCarouselMouseEnter}
                onMouseLeave={handleCarouselMouseLeave}
                className="overflow-x-auto overflow-y-visible scrollbar-hide pb-4 featured-creators-scroll"
                style={{ 
                  scrollBehavior: 'smooth',
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                  WebkitOverflowScrolling: 'touch',
                  paddingLeft: '24px',
                  paddingRight: '24px'
                }}
              >
                <div className="flex gap-5" style={{ minWidth: 'max-content' }}>
                  {/* Duplicate creators 2x for seamless infinite scroll */}
                  {[...featuredCreators, ...featuredCreators].map((creator, index) => (
                    <motion.div 
                      key={`${creator.handle}-${index}`} 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: (index % featuredCreators.length) * 0.1, duration: 0.4 }}
                      className="flex-none w-[300px] sm:w-[320px] md:w-[340px]"
                    >
                      <TrendingCreatorCard
                        creator={creator}
                        index={index % featuredCreators.length}
                        onSubscriptionSuccess={() => {
                          // Refetch trending creators to update subscription status
                          fetchTrendingCreators();
                        }}
                        onFollowSuccess={async (creatorId) => {
                          // Redirect to dashboard subscriptions tab after successful follow
                          router.push('/fan/dashboard/subscriptions');
                        }}
                      />
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Left-side arrow control for manual scroll - Enhanced glass effect */}
              {featuredCreators.length > 0 && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  aria-label="Scroll previous creators"
                  onClick={handleCarouselPrevClick}
                  className="hidden md:flex items-center justify-center absolute left-6 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/60 border border-white/30 text-white shadow-xl shadow-black/30 backdrop-blur-xl hover:bg-black/80 hover:border-white/50 transition-all z-20"
                >
                  <ArrowLeft className="h-5 w-5" />
                </motion.button>
              )}

              {/* Right-side arrow control for manual scroll - Enhanced glass effect */}
              {featuredCreators.length > 0 && (
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  aria-label="Scroll next creators"
                  onClick={handleCarouselNextClick}
                  className="hidden md:flex items-center justify-center absolute right-6 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/60 border border-white/30 text-white shadow-xl shadow-black/30 backdrop-blur-xl hover:bg-black/80 hover:border-white/50 transition-all z-20"
                >
                  <ArrowRight className="h-5 w-5" />
                </motion.button>
              )}
            </div>
          </div>
        </section>

        {/* Category Tabs - Enhanced with glass effect */}
        <section className="container mx-auto px-6 mt-8 pt-0">
          <div className="flex gap-2 p-1.5 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 w-fit">
            {["all", "trending", "new", "following"].map((category) => (
              <motion.button
                key={category}
                onClick={() => handleCategoryChange(category)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`px-5 py-2.5 font-medium capitalize transition-all duration-300 rounded-xl relative ${
                  activeCategory === category 
                    ? "text-white bg-gradient-to-r from-purple-500/80 to-pink-500/80 shadow-lg shadow-purple-500/30" 
                    : "text-white/60 hover:text-white hover:bg-white/10"
                }`}
              >
                {category}
              </motion.button>
            ))}
          </div>
        </section>

        {/* Feed Grid - Enhanced spacing and styling */}
        <section className="container mx-auto px-6 mt-8 max-w-[1800px]">
          {/* Section Header */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-center justify-between mb-6"
          >
            <div className="flex items-center gap-3">
              <div className="w-1 h-8 rounded-full bg-gradient-to-b from-purple-500 to-pink-500" />
              <h3 className="text-xl font-semibold text-white">Latest Content</h3>
            </div>
            <p className="text-sm text-white/50">{displayedPosts.length} posts</p>
          </motion.div>

          <Suspense fallback={<FeedSkeleton count={8} />}>
          {loadingPosts ? (
              <FeedSkeleton count={8} />
          ) : displayedPosts.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-16 gap-4"
            >
              <div className="w-20 h-20 rounded-full bg-white/5 backdrop-blur-xl border border-white/10 flex items-center justify-center">
                <Search className="w-10 h-10 text-white/30" />
            </div>
              <p className="text-white/60 text-lg">No posts available</p>
              <p className="text-white/40 text-sm">Check back later for new content</p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 auto-rows-min">
              {displayedPosts.map((post, index) => {
                // Same grid size for photos and videos
                // Videos: same span but reduced height
                // Photos: standard size
                const isVideo = post.type === "video";
                const gridColSpan = "sm:col-span-1 lg:col-span-1 xl:col-span-1";
                const gridRowSpan = "sm:row-span-1 lg:row-span-1";
                
                return (
              <motion.div
                key={post.id} 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.4 }}
              >
              <Card 
                className={`feed-card group flex flex-col overflow-hidden h-full ${gridColSpan} ${gridRowSpan} bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl hover:bg-white/10 hover:border-white/20 hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-500`}
              >
                {/* Creator Info - Same style for both video and photo */}
                <div className="block shrink-0 p-3 h-[72px] bg-white/5">
                  <Suspense fallback={<div className="flex items-center gap-3"><div className="h-10 w-10 rounded-full bg-white/10 animate-pulse" /></div>}>
                    <div className="flex items-center gap-3 h-full">
                      <Avatar className="shrink-0 h-10 w-10 ring-2 ring-pink-500/30">
                        <AvatarImage src={post.creatorAvatar || "/placeholder.svg"} alt={post.creatorName} />
                        <AvatarFallback className="bg-pink-500/20 text-white">{post.creatorName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{post.creatorName}</p>
                        {post.creatorId ? (
                          <Link
                            href={`/profile/${post.creatorId}`}
                            className="text-xs text-white/60 hover:text-pink-300 decoration-pink-300/50 underline-offset-2 transition-colors duration-200 cursor-pointer inline-block truncate"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {post.creatorUsername}
                          </Link>
                        ) : (
                          <p className="text-xs text-white/60 truncate">{post.creatorUsername}</p>
                        )}
                      </div>
                    </div>
                  </Suspense>
                </div>

                {/* Media - Same style for both video and photo */}
                <div 
                  className={`relative group overflow-hidden shrink-0 w-full ${post.canAccess && !post.isBlurred ? 'cursor-pointer' : ''} ${
                    isVideo 
                      ? 'aspect-[16/9] h-[280px] rounded-2xl' 
                      : 'aspect-square rounded-2xl'
                  }`}
                  onClick={() => {
                    if (post.canAccess && !post.isBlurred) {
                      setViewingPost(post)
                      setMediaViewerOpen(true)
                    }
                  }}
                >
                  {isVideo ? (
                    /* Video: Same style as photo */
                    <Suspense fallback={<ImageSkeleton className="w-full h-full" aspectRatio="" />}>
                      <div className={`absolute inset-0 overflow-hidden ${post.isBlurred ? 'bg-black/30' : 'bg-gradient-to-br from-pink-50/10 via-white/5 to-purple-50/10'} rounded-2xl border-2 border-white/10`}>
                        {post.thumbnailUrl ? (
                          <ProgressiveImage
                            src={post.thumbnailUrl}
                            alt={post.caption || "Video"}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 66vw, 50vw"
                            className={`object-cover object-center ${post.isBlurred ? 'blur-xl' : ''}`}
                            blurDataURL={post.thumbnailUrl}
                            unoptimized
                          />
                        ) : (
                          <div className="absolute inset-0 bg-gradient-to-br from-slate-800 via-slate-700 to-slate-800 flex items-center justify-center">
                            <div className="w-24 h-24 rounded-full bg-white/10 backdrop-blur-md border-2 border-pink-400/40 flex items-center justify-center shadow-[0_0_40px_rgba(236,72,153,0.5)]">
                              <div className="w-0 h-0 border-t-[16px] border-t-transparent border-l-[24px] border-l-pink-400 border-b-[16px] border-b-transparent ml-1" />
                            </div>
                          </div>
                        )}
                        {/* Video: Play button overlay */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          <motion.div
                            whileHover={{ scale: 1.15 }}
                            whileTap={{ scale: 0.9 }}
                            className="w-20 h-20 rounded-full bg-pink-500/30 backdrop-blur-xl border-2 border-pink-400/60 flex items-center justify-center shadow-[0_0_50px_rgba(236,72,153,0.8)]"
                          >
                            <div className="w-0 h-0 border-t-[12px] border-t-transparent border-l-[18px] border-l-white border-b-[12px] border-b-transparent ml-1" />
                          </motion.div>
                        </div>
                        {/* Video: Elegant corner decoration - same as photo */}
                        <div className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-pink-400/40 rounded-tl-lg" />
                        <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-purple-400/40 rounded-tr-lg" />
                      </div>
                    </Suspense>
                  ) : (
                    /* Photo: Rounded, elegant, pink theme */
                    <Suspense fallback={<ImageSkeleton className="w-full h-full" aspectRatio="" />}>
                      <div className={`absolute inset-0 overflow-hidden ${post.isBlurred ? 'bg-black/30' : 'bg-gradient-to-br from-pink-50/10 via-white/5 to-purple-50/10'} rounded-2xl border-2 border-white/10`}>
                        <ProgressiveImage
                          src={post.mediaUrl || post.thumbnailUrl || "/placeholder.svg"}
                          alt={post.caption || "Post"}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 16vw"
                          className={`object-cover object-center ${post.isBlurred ? 'blur-xl' : ''}`}
                          blurDataURL={post.thumbnailUrl}
                          unoptimized
                        />
                        {/* Photo: Elegant corner decoration */}
                        <div className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-pink-400/40 rounded-tl-lg" />
                        <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-purple-400/40 rounded-tr-lg" />
                      </div>
                    </Suspense>
                  )}
                </div>

                {/* Actions & Caption - Same style for both video and photo */}
                <div className="shrink-0 p-3 space-y-3 min-h-[100px] bg-white/5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation()
                          handleLikeClick(post.id)
                        }}
                        disabled={postLikes[post.id]?.isLiking}
                        className={`flex items-center gap-1.5 transition-all duration-300 group ${
                          postLikes[post.id]?.isLiking ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                        }`}
                      >
                        <Heart className={`h-5 w-5 transition-all ${
                          postLikes[post.id]?.isLiked 
                            ? 'fill-pink-400 text-pink-400' 
                            : 'text-white/60'
                        }`} />
                        <span className="text-sm font-medium text-white/90">
                          {(postLikes[post.id]?.count ?? post.likes).toLocaleString()}
                        </span>
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation()
                          handleCommentClick(post.id)
                        }}
                        className="flex items-center gap-1.5 transition-all duration-300 group cursor-pointer"
                      >
                        <MessageCircle className="h-5 w-5 text-white/60 transition-all" />
                        <span className="text-sm font-medium text-white/90">
                          {(postComments[post.id]?.count ?? post.comments).toLocaleString()}
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="transition-colors text-white/60 hover:text-pink-400">
                        <Share2 className="h-5 w-5" />
                      </button>
                      <button className="transition-colors text-white/60 hover:text-pink-400">
                        <Bookmark className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-white/80 leading-relaxed line-clamp-2 min-h-10">
                    {post.caption || '\u00A0'}
                  </p>
                </div>
              </Card>
              </motion.div>
              );
              })}
            </div>
          )}
          </Suspense>

          <div ref={loadMoreRef} className="flex flex-col items-center justify-center py-12 gap-4">
            {loadingMore && (
              <Suspense fallback={
                <div className="flex items-center gap-3">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-purple-500 border-t-transparent" />
                  <span className="text-white/60 text-sm">Loading more...</span>
                </div>
              }>
                <FeedSkeleton count={4} />
              </Suspense>
            )}
            {!hasMore && displayedPosts.length > 0 && (
              <div className="flex flex-col items-center gap-2 py-4">
                <div className="w-16 h-1 rounded-full bg-gradient-to-r from-purple-500/50 to-pink-500/50" />
                <p className="text-white/50 text-sm">You've reached the end</p>
              </div>
            )}
          </div>
        </section>

        {/* Footer spacer for better visual balance */}
        <div className="h-8" />
      </main>

      {/* Media Viewer Modal - Different styles for photos vs videos */}
      <Dialog open={mediaViewerOpen} onOpenChange={setMediaViewerOpen}>
        <DialogContent className={`p-0 sm:max-w-7xl max-w-[95vw] max-h-[95vh] overflow-hidden border-0 ${
          viewingPost?.type === "video" 
            ? "bg-gradient-to-br from-slate-950 via-purple-950/50 to-slate-950 backdrop-blur-2xl rounded-none" 
            : "bg-gradient-to-br from-white via-pink-50/5 to-purple-50/5 backdrop-blur-2xl rounded-3xl border border-white/20"
        }`}>
          {viewingPost && (
            <Suspense fallback={<ImageSkeleton className="w-full h-[400px]" aspectRatio="" />}>
              {viewingPost.type === "image" ? (
                /* Photo Viewer - Gallery Style */
                <div className="relative w-full min-h-[500px] max-h-[95vh] flex items-center justify-center p-8">
                  {/* Decorative corner accents */}
                  <div className="absolute top-4 left-4 w-16 h-16 border-t-2 border-l-2 border-pink-400/30 rounded-tl-2xl" />
                  <div className="absolute top-4 right-4 w-16 h-16 border-t-2 border-r-2 border-purple-400/30 rounded-tr-2xl" />
                  <div className="absolute bottom-4 left-4 w-16 h-16 border-b-2 border-l-2 border-pink-400/30 rounded-bl-2xl" />
                  <div className="absolute bottom-4 right-4 w-16 h-16 border-b-2 border-r-2 border-purple-400/30 rounded-br-2xl" />
                  
                  {/* Photo container with shadow and border */}
                  <div className="relative w-full h-full max-w-5xl max-h-[85vh] rounded-2xl overflow-hidden shadow-2xl shadow-black/50 border-4 border-white/20 bg-white/5">
                    <ProgressiveImage
                      src={viewingPost.mediaUrl || viewingPost.thumbnailUrl}
                      alt={viewingPost.caption || "Post"}
                      fill
                      sizes="(max-width: 768px) 100vw, 90vw"
                      className="w-full h-full object-contain p-2"
                      blurDataURL={viewingPost.thumbnailUrl}
                      unoptimized
                    />
                    
                    {/* Photo Info Card - Bottom overlay with modern design */}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/95 via-black/80 to-transparent p-6">
                      <div className="max-w-3xl mx-auto">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-1 h-8 bg-gradient-to-b from-pink-400 to-purple-400 rounded-full" />
                          <div>
                            <h3 className="text-white font-bold text-2xl mb-1 drop-shadow-lg">{viewingPost.caption || "Untitled"}</h3>
                            <div className="flex items-center gap-3 text-white/70 text-sm">
                              <span className="flex items-center gap-1.5">
                                <Heart className="h-4 w-4" />
                                {(postLikes[viewingPost.id]?.count ?? viewingPost.likes).toLocaleString()}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <MessageCircle className="h-4 w-4" />
                                {(postComments[viewingPost.id]?.count ?? viewingPost.comments).toLocaleString()}
                              </span>
                              <span>•</span>
                              <span>
                                {new Date(viewingPost.timestamp).toLocaleDateString("en-US", {
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : viewingPost.type === "video" ? (
                /* Video Viewer - Cinematic Style */
                <div className="relative w-full min-h-[600px] max-h-[95vh] flex items-center justify-center bg-black">
                  {/* Cinematic gradient overlays */}
                  <div className="absolute inset-0 bg-gradient-to-b from-purple-900/20 via-transparent to-black/60 z-0" />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-black/40 z-0" />
                  
                  {/* Video container - full width cinematic */}
                  <div className="relative w-full h-full max-h-[95vh] flex items-center justify-center z-10">
                    <StreamingVideo
                      src={viewingPost.mediaUrl || viewingPost.thumbnailUrl}
                      poster={viewingPost.thumbnailUrl}
                      controls
                      controlsList="nodownload"
                      autoPlay
                      className="w-full h-full max-h-[95vh] object-contain"
                      onError={(e) => {
                        console.error('Video failed to load:', viewingPost.mediaUrl);
                      }}
                    />
                    
                    {/* Video Info Overlay - Top bar with modern design */}
                    <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/95 via-black/70 to-transparent p-6 z-20 pointer-events-none">
                      <div className="max-w-5xl mx-auto">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/20 border border-purple-400/30 mb-3 backdrop-blur-md">
                              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                              <span className="text-xs font-semibold text-white">LIVE VIDEO</span>
                            </div>
                            <h3 className="text-white font-bold text-3xl mb-2 drop-shadow-2xl">{viewingPost.caption || "Untitled"}</h3>
                            <div className="flex items-center gap-4 text-white/80 text-sm">
                              <span className="flex items-center gap-2">
                                <Heart className="h-5 w-5 text-pink-400" />
                                <span className="font-semibold">{(postLikes[viewingPost.id]?.count ?? viewingPost.likes).toLocaleString()}</span>
                              </span>
                              <span className="flex items-center gap-2">
                                <MessageCircle className="h-5 w-5 text-cyan-400" />
                                <span className="font-semibold">{(postComments[viewingPost.id]?.count ?? viewingPost.comments).toLocaleString()}</span>
                              </span>
                              <span className="text-white/60">•</span>
                              <span className="text-white/70">
                                {new Date(viewingPost.timestamp).toLocaleDateString("en-US", {
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Bottom gradient fade */}
                    <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/60 to-transparent z-20 pointer-events-none" />
                  </div>
                </div>
              ) : null}
            </Suspense>
          )}
        </DialogContent>
      </Dialog>

      {/* Comment Dialogs for each post */}
      {displayedPosts.map((post) => (
        <Dialog 
          key={`comment-${post.id}`}
          open={commentDialogs[post.id] || false} 
          onOpenChange={(open) => {
            setCommentDialogs((prev) => ({
              ...prev,
              [post.id]: open,
            }))
          }}
        >
          <DialogContent className="bg-gradient-to-br from-slate-900 via-purple-900/30 to-slate-900 border-white/20 shadow-[0_35px_90px_rgba(10,8,25,0.55)] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden p-0 text-white">
            <DialogHeader className="p-6 border-b border-white/10">
              <DialogTitle className="text-2xl font-bold text-white">
                Comments
              </DialogTitle>
              <DialogDescription className="text-white/60 text-sm mt-1">
                View and post comments on this content
              </DialogDescription>
            </DialogHeader>
            
            <div 
              className="overflow-y-auto max-h-[calc(90vh-120px)] dialog-scroll-hide"
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
              }}
            >
              {post.id ? (
                <div className="p-6">
                  <Suspense fallback={
                    <div className="p-6 space-y-4">
                      <div className="h-8 w-32 bg-white/10 rounded animate-pulse" />
                      <div className="space-y-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <div key={i} className="flex gap-3">
                            <div className="h-10 w-10 rounded-full bg-white/10 animate-pulse" />
                            <div className="flex-1 space-y-2">
                              <div className="h-4 w-24 bg-white/10 rounded animate-pulse" />
                              <div className="h-4 w-full bg-white/10 rounded animate-pulse" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  }>
                    <CommentSection 
                      contentId={Number(post.id)} 
                      isActive={commentDialogs[post.id] || false}
                    />
                  </Suspense>
                </div>
              ) : (
                <div className="p-6 text-center text-white/70">
                  <p>Unable to load comments. Content ID not found.</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      ))}

      <SiteFooter />
    </div>
  )
}

