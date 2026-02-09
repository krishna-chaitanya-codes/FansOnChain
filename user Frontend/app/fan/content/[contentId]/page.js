"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, Heart, MessageCircle, Share2, Star, Lock } from "lucide-react";
import { CommentSection } from "@/components/comments/CommentSection";
import { SiteFooter } from "@/components/SiteFooter";

const contentDetails = {
  "digital-art-masterclass": {
    title: "Exclusive Digital Art Masterclass",
    description: "Learn advanced techniques",
    price: "$15.99",
    views: "5,234 views",
    timeAgo: "2 hours ago",
    likes: "1,247",
    comments: "89",
    shares: "3",
    creator: {
      name: "Sarah Chen",
      handle: "@sarahchen_art",
      subscribers: "1.2K subscribers",
      avatar: "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=120",
    },
    related: [
      {
        title: "Digital Art Fundamentals",
        duration: "12:34",
        price: "$9.99",
        views: "1,234",
        image: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=600",
      },
      {
        title: "Advanced Brush Techniques",
        duration: "18:45",
        price: "$11.99",
        views: "2,856",
        image: "https://images.unsplash.com/photo-1469478712965-4fa446aa079c?w=600",
      },
      {
        title: "Color Theory Mastery",
        duration: "21:12",
        price: "$12.99",
        views: "3,421",
        image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600",
      },
    ],
    stats: {
      totalContent: "234 items",
      subscribers: "1.2K",
      rating: "4.9",
      responseRate: "95%",
    },
  },
};

export default function FeaturedContentDetail({ params }) {
  const router = useRouter();
  const detail =
    useMemo(() => contentDetails[params.contentId] ?? contentDetails["digital-art-masterclass"], [params.contentId]);
  
  // Extract contentId - try to parse as number, fallback to 1 if invalid
  const contentId = useMemo(() => {
    const id = params.contentId;
    // If it's a number string, parse it
    if (typeof id === 'string' && !isNaN(Number(id))) {
      return Number(id);
    }
    // For demo purposes, use a default ID
    // In production, you'd fetch the actual content ID from the API
    return 1;
  }, [params.contentId]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/40 to-slate-900 text-white flex flex-col">
      <header className="px-8 py-6 flex items-center justify-between text-sm">
        <button
          onClick={() => router.push("/fan/dashboard/discover")}
          className="inline-flex items-center gap-2 text-white/80 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>
        <div className="flex items-center gap-4 text-white/70">
          <button className="hover:text-white">
            <Share2 className="h-4 w-4" />
          </button>
          <span className="text-white/50">• • •</span>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 pb-16 space-y-8 flex-1">
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="rounded-[32px] border border-white/15 bg-gradient-to-br from-[#3f1f68] via-[#6d3aba] to-[#c084fc]/80 p-10 text-center shadow-[0_45px_95px_rgba(28,8,64,0.55)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-white/70">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="mt-6 text-2xl font-semibold text-white">Premium Content</h1>
            <p className="mt-2 text-sm text-white/70">Purchase this content to unlock and enjoy</p>
            <button className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/40 hover:bg-emerald-400">
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-sm font-semibold">$</span>
              Purchase for {detail.price}
            </button>
          </div>

          <div className="space-y-6">
            <div className="rounded-[28px] border border-white/10 bg-white/5 p-6 shadow-[0_25px_45px_rgba(16,8,32,0.45)]">
              <h3 className="text-lg font-semibold text-white mb-4">Related Content</h3>
              <div className="space-y-4">
                {detail.related.map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/5 px-3 py-2"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-20 overflow-hidden rounded-2xl border border-white/10">
                        <img src={item.image} alt={item.title} className="h-full w-full object-cover" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">{item.title}</p>
                        <p className="text-xs text-white/60 flex items-center gap-2">
                          <Eye className="h-3.5 w-3.5" />
                          {item.views}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-100">
                        {item.price}
                      </span>
                      <p className="mt-1 text-xs text-white/60">{item.duration}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-white/10 bg-white/5 p-6 shadow-[0_25px_45px_rgba(16,8,32,0.45)] space-y-4 text-sm text-white/70">
              <h3 className="text-lg font-semibold text-white">Creator Stats</h3>
              <div className="flex items-center justify-between">
                <span>Total Content</span>
                <span className="text-white font-semibold">{detail.stats.totalContent}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Subscribers</span>
                <span className="text-white font-semibold">{detail.stats.subscribers}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Average Rating</span>
                <span className="inline-flex items-center gap-1 text-amber-200 font-semibold">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {detail.stats.rating}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Response Rate</span>
                <span className="text-emerald-200 font-semibold">{detail.stats.responseRate}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-[32px] border border-white/10 bg-white/5 p-6 shadow-[0_35px_70px_rgba(12,8,32,0.45)] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-white">{detail.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-white/70">
                <span className="flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  {detail.views}
                </span>
                <span>{detail.timeAgo}</span>
                <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-100">
                  {detail.price}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-white/70 text-sm">
              <span className="flex items-center gap-1">
                <Heart className="h-4 w-4" />
                {detail.likes}
              </span>
              <span className="flex items-center gap-1">
                <MessageCircle className="h-4 w-4" />
                {detail.comments}
              </span>
              <span className="flex items-center gap-1">
                <Share2 className="h-4 w-4" />
                {detail.shares}
              </span>
              <button className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white/80 hover:bg-white/10">
                Share
              </button>
            </div>
          </div>

          <p className="text-white/80">{detail.description}</p>

          <div className="flex flex-col gap-4 rounded-[24px] border border-white/10 bg-white/5 p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 rounded-full bg-white/10 flex items-center justify-center text-lg font-semibold text-white">
                S
              </div>
              <div>
                <p className="font-semibold text-white">{detail.creator.name}</p>
                <p className="text-sm text-white/70">{detail.creator.handle}</p>
                <p className="text-xs text-white/50">{detail.creator.subscribers}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button className="rounded-full bg-gradient-to-r from-pink-500 to-purple-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-pink-500/30">
                Subscribe
              </button>
              <button className="rounded-full border border-white/20 px-5 py-2 text-sm font-semibold text-white/80 hover:bg-white/10">
                Tip
              </button>
            </div>
          </div>
        </div>

        {/* Comments Section */}
        <CommentSection contentId={contentId} />
      </main>

      <SiteFooter isLoggedIn={true} />
    </div>
  );
}

