"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import Image from "next/image"
import { Heart, MessageCircle, Share2, Bookmark, ArrowLeft, ArrowRight, Crown, Flame, Search, Wallet, Bell, LogOut } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { FloatingBubbles } from "@/components/effects/FloatingBubbles"
import { TrendingCreatorCard } from "@/features/trending-creators/components/TrendingCreatorCard"
import { api } from "@/lib/api/services"
import { BASE_API_URL } from "@/lib/api/routes"
import { getToken } from "@/lib/utils/auth"

export default function FeedPage() {
  const router = useRouter()
  const [allPosts, setAllPosts] = useState([])
  const [displayedPosts, setDisplayedPosts] = useState([])
  const [featuredCreators, setFeaturedCreators] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [activeCategory, setActiveCategory] = useState("all")
  const [hasMore, setHasMore] = useState(true)
  const [isAutoScrolling, setIsAutoScrolling] = useState(true)
  const carouselRef = useRef(null)
  const loadMoreRef = useRef(null)
  const autoScrollIntervalRef = useRef(null)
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
  useEffect(() => {
    const fetchTrendingCreators = async () => {
      try {
        setLoading(true)
        const content = await api.getTrendingContent()
        
        
        // Map backend data to TrendingCreatorCard format
        // Backend returns: { creatorName, creatorUsername, creatorProfileImage, subscribers, monthlyPrice, contentPreviewImage, creatorId, isSubscribed, isFollowed }
        const mappedCreators = (content || []).map((item) => {
          // Handle contentPreviewImage URL - prepend BASE_URL if it's a relative path
          let bannerSrc = item.contentPreviewImage || null
          if (bannerSrc && bannerSrc.startsWith('/')) {
            bannerSrc = `${BASE_API_URL}${bannerSrc}`
          }
          
          // Handle creatorProfileImage - use base64 data URL or relative path with BASE_URL
          let avatarSrc = item.creatorProfileImage || null
          if (avatarSrc && avatarSrc.startsWith('/') && !avatarSrc.startsWith('data:')) {
            avatarSrc = `${BASE_API_URL}${avatarSrc}`
          }
          
          return {
            creatorId: item.creatorId || item.id || null,
            name: item.creatorName || 'Unknown Creator',
            handle: item.creatorUsername ? `@${item.creatorUsername}` : '@unknown',
            avatarSrc: avatarSrc || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
            bannerSrc: bannerSrc || 'https://images.unsplash.com/photo-1557683316-973673baf926?w=800',
            subscribers: item.subscribers ? item.subscribers.toLocaleString() : '0',
            price: item.monthlyPrice ? `$${item.monthlyPrice.toFixed(2)}` : '$0.00',
            isSubscribed: item.isSubscribed || false,
            isFollowed: item.isFollowed || false,
            isLive: false, // API doesn't provide this yet
          }
        })
        
        setFeaturedCreators(mappedCreators)
        
        // Mock posts data for now (replace with actual API call when available)
        const mockPosts = Array.from({ length: 200 }, (_, i) => ({
          id: `post-${i}`,
          creatorId: `creator-${i % 20}`,
          creatorName: `Creator ${i % 20}`,
          creatorAvatar: `/placeholder.svg?height=40&width=40&query=avatar-${i % 20}`,
          creatorUsername: `@creator${i % 20}`,
          type: i % 3 === 0 ? "video" : "image",
          mediaUrl: `/placeholder.svg?height=${400 + (i % 300)}&width=${300 + (i % 200)}&query=content-${i}`,
          caption: `Amazing content from creator ${i % 20}! Check out this exclusive post. #content #creator`,
          likes: Math.floor(Math.random() * 10000),
          comments: Math.floor(Math.random() * 500),
          timestamp: new Date(Date.now() - Math.random() * 10000000000).toISOString(),
          category: ["trending", "new", "following", "all"][Math.floor(Math.random() * 4)],
        }))
        
        setAllPosts(mockPosts)
        setDisplayedPosts(mockPosts.slice(0, POSTS_PER_PAGE))
        setLoading(false)
      } catch (error) {
        console.error("Error fetching trending creators:", error)
        setFeaturedCreators([])
        setLoading(false)
      }
    }

    fetchTrendingCreators()
  }, [])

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
    setCurrentPage(1)
    setHasMore(true)
    const filteredPosts = category === "all" ? allPosts : allPosts.filter((post) => post.category === category)
    setDisplayedPosts(filteredPosts.slice(0, POSTS_PER_PAGE))
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-slate-900 via-purple-900/30 to-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-purple-900/30 to-slate-900 text-white relative overflow-x-hidden">
      {/* Background floating bubbles */}
      <FloatingBubbles
        variant="background"
        className="fixed inset-0 z-0"
      />
      
      {/* Header */}
      <header className="sticky top-0 bg-black/20 backdrop-blur-xl border-b border-white/10 z-50">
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
                <AvatarImage src={fan.avatar} />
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

      <main className="py-8 relative overflow-visible">
        {/* Trending Creators - Carousel with Overflow */}
        <section className="relative mb-0 pb-0">
          <div className="relative z-10 mx-auto">
            {/* Title section with Back button */}
            <div className="mb-8 flex items-center justify-between px-6 max-w-[1800px] mx-auto">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => router.push('/fan/dashboard')}
                  className="text-white hover:bg-white/10 rounded-full"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <div className="rounded-2xl bg-white/15 p-3 text-white">
                  <Flame className="w-5 h-5" />
                </div>
                <h2 className="text-3xl font-semibold flex items-center gap-2">
                  <span className="text-white">Trending </span>
                  <span className="text-purple-200">Creators</span>
                </h2>
              </div>
            </div>
            
            {/* Carousel with visible overflow and auto-scroll */}
            <div className="relative w-full overflow-visible">
              {/* Left fade gradient - indicates more content */}
              <div className="absolute left-0 top-0 bottom-0 w-24 bg-linear-to-r from-slate-900 via-slate-900/60 to-transparent z-10 pointer-events-none" />
              {/* Right fade gradient - indicates more content */}
              <div className="absolute right-0 top-0 bottom-0 w-24 bg-linear-to-l from-slate-900 via-slate-900/60 to-transparent z-10 pointer-events-none" />
              
              <div 
                ref={carouselRef}
                onMouseEnter={handleCarouselMouseEnter}
                onMouseLeave={handleCarouselMouseLeave}
                className="overflow-x-auto overflow-y-visible scrollbar-hide pb-0 featured-creators-scroll"
                style={{ 
                  scrollBehavior: 'smooth',
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                  WebkitOverflowScrolling: 'touch',
                  paddingLeft: '24px',
                  paddingRight: '24px'
                }}
              >
                <div className="flex gap-4" style={{ minWidth: 'max-content' }}>
                  {/* Duplicate creators 2x for seamless infinite scroll */}
                  {[...featuredCreators, ...featuredCreators].map((creator, index) => (
                    <div 
                      key={`${creator.handle}-${index}`} 
                      className="flex-none w-[300px] sm:w-[320px] md:w-[340px] transition-all duration-300 hover:scale-105 hover:-translate-y-1 cursor-pointer"
                      onClick={(e) => {
                        // Only navigate if not clicking on a button or interactive element
                        const target = e.target;
                        const isButtonClick = target.closest('button') || target.closest('[role="button"]');
                        if (!isButtonClick && creator.creatorId) {
                          router.push(`/profile/${creator.creatorId}`);
                        }
                      }}
                    >
                      <TrendingCreatorCard
                        creator={creator}
                        index={index % featuredCreators.length}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Category Tabs */}
        <section className="container mx-auto px-6 mt-4 pt-0">
          <div className="flex gap-2 border-b border-white/10">
            {["all", "trending", "new", "following"].map((category) => (
              <button
                key={category}
                onClick={() => handleCategoryChange(category)}
                className={`px-4 py-2 font-medium capitalize transition-colors relative ${
                  activeCategory === category ? "text-white" : "text-white/60 hover:text-white"
                }`}
              >
                {category}
                {activeCategory === category && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-linear-to-r from-purple-500 to-pink-500" />}
              </button>
            ))}
          </div>
        </section>

        {/* Feed Grid */}
        <section className="container mx-auto px-6 mt-8">
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
            {displayedPosts.map((post) => (
              <Card key={post.id} className="break-inside-avoid overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10 hover:bg-white/10 hover:shadow-[0_20px_40px_rgba(168,85,247,0.3)] transition-shadow">
                {/* Creator Info */}
                <Link href={`/profile/${post.creatorId}`} className="block p-3 hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 ring-2 ring-purple-500/30">
                      <AvatarImage src={post.creatorAvatar || "/placeholder.svg"} alt={post.creatorName} />
                      <AvatarFallback className="bg-purple-500/20 text-white">{post.creatorName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-white truncate">{post.creatorName}</p>
                      <p className="text-xs text-white/60 truncate">{post.creatorUsername}</p>
                    </div>
                    <span className="text-xs text-white/50">{formatTimeAgo(post.timestamp)}</span>
                  </div>
                </Link>

                {/* Media */}
                <div className="relative group">
                  {post.type === "video" ? (
                    <div className="relative aspect-video w-full bg-white/5">
                      <img
                        src={post.mediaUrl || "/placeholder.svg"}
                        alt={post.caption}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center">
                          <div className="w-0 h-0 border-t-8 border-t-transparent border-l-12 border-l-slate-900 border-b-8 border-b-transparent ml-1" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <img src={post.mediaUrl || "/placeholder.svg"} alt={post.caption} className="w-full object-cover" />
                  )}
                </div>

                {/* Actions & Caption */}
                <div className="p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button className="flex items-center gap-1.5 text-white/60 hover:text-pink-400 transition-colors group">
                        <Heart className="h-5 w-5 group-hover:fill-pink-400" />
                        <span className="text-sm font-medium">{post.likes.toLocaleString()}</span>
                      </button>
                      <button className="flex items-center gap-1.5 text-white/60 hover:text-white transition-colors">
                        <MessageCircle className="h-5 w-5" />
                        <span className="text-sm font-medium">{post.comments}</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="text-white/60 hover:text-white transition-colors">
                        <Share2 className="h-5 w-5" />
                      </button>
                      <button className="text-white/60 hover:text-white transition-colors">
                        <Bookmark className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-white/80 leading-relaxed line-clamp-2">{post.caption}</p>
                </div>
              </Card>
            ))}
          </div>

          <div ref={loadMoreRef} className="flex justify-center py-8">
            {loadingMore && (
              <div className="animate-spin rounded-full h-8 w-8 border-4 border-purple-500 border-t-transparent" />
            )}
            {!hasMore && displayedPosts.length > 0 && (
              <p className="text-white/60 text-sm">No more posts to load</p>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

