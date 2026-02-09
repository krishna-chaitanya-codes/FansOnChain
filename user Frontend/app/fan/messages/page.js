"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { SiteFooter } from "@/components/SiteFooter";

export default function FanMessagesPage() {
  const router = useRouter();
  const [selectedThread, setSelectedThread] = useState("Sarah Chen");

  const threads = [
    {
      creator: "Sarah Chen",
      badge: "👑",
      tier: "Diamond",
      msg: "Thanks for joining the masterclass replay! Got feedback?",
      time: "1 hour ago",
      unread: 2,
      avatar:
        "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100",
    },
    {
      creator: "Leo Martinez",
      badge: "🔥",
      tier: "Gold",
      msg: "Live studio tour starts in 30 mins!",
      time: "2 hours ago",
      unread: 0,
      avatar:
        "https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=101",
    },
    {
      creator: "Amelia Fox",
      badge: "🎵",
      tier: "Platinum",
      msg: "Dropping a new track preview tomorrow 🎧",
      time: "Yesterday",
      unread: 0,
      avatar:
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100",
    },
    {
      creator: "Noah Patel",
      badge: "💪",
      tier: "Gold",
      msg: "How was today’s strength session? Any wins?",
      time: "2 days ago",
      unread: 1,
      avatar:
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=102",
    },
  ];

  const chat = [
    { sender: "Sarah Chen", msg: "Hey Jordan! Appreciate you dropping a comment during the live session.", time: "9:05 AM" },
    { sender: "You", msg: "Loved it! The color blending breakdown was 🔥", time: "9:07 AM" },
    { sender: "Sarah Chen", msg: "I’m planning a limited drop next week. Want early access?", time: "9:09 AM" },
    { sender: "You", msg: "Yes, please! Count me in 🙌", time: "9:10 AM" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/30 to-slate-900 flex flex-col">
      <header className="flex items-center justify-between px-4 sm:px-6 lg:px-12 py-6 border-b border-white/10 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Button
            onClick={() => router.push("/fan/dashboard")}
            variant="ghost"
            className="text-white hover:bg-white/10 p-2 rounded-full"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-3 rounded-2xl shadow-lg">
              <MessageCircle className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-white">Fan Messages</h1>
              <p className="text-sm text-gray-300">Stay connected with your favorite creators</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-pink-600 to-fuchsia-600 border border-white/10 rounded-full px-5 py-2 shadow-[0_0_15px_rgba(236,72,153,0.6)] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-white/90" />
          <span className="text-sm text-white font-medium tracking-wide">
            Fan Circle: 3 active
          </span>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row p-4 sm:p-8 gap-6 min-h-0">
        <div className="w-full lg:w-1/3 bg-white/10 rounded-2xl backdrop-blur-xl border border-white/10 shadow-lg flex flex-col min-h-0">
          <div className="p-4 border-b border-white/10">
            <Input
              placeholder="🔍 Search creators..."
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
            />
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
            {threads.map((thread) => (
              <motion.div
                key={thread.creator}
                whileHover={{ scale: 1.02 }}
                className={`p-4 rounded-xl border border-white/10 cursor-pointer transition-all
                ${
                  selectedThread === thread.creator
                    ? "bg-gradient-to-r from-purple-600/80 to-pink-500/70"
                    : "bg-white/5 hover:bg-white/10"
                }`}
                onClick={() => setSelectedThread(thread.creator)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={thread.avatar}
                      alt={thread.creator}
                      className="w-10 h-10 rounded-full border border-white/20 object-cover"
                    />
                    <div>
                      <p className="font-semibold text-white flex items-center gap-1">
                        {thread.creator}{" "}
                        <span className="text-xs bg-white/80 text-black px-1.5 py-0.5 rounded-full font-bold">
                          {thread.badge}
                        </span>
                      </p>
                      <p className="text-xs text-gray-300">{thread.msg}</p>
                    </div>
                  </div>
                  {thread.unread > 0 && (
                    <span className="bg-pink-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                      {thread.unread}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-2 flex justify-between">
                  <span>{thread.time}</span>
                  <span className="text-pink-400 font-medium">{thread.tier}</span>
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="w-full lg:flex-1 bg-white/10 rounded-2xl backdrop-blur-xl border border-white/10 shadow-lg flex flex-col min-h-0">
          <div className="flex items-center justify-between border-b border-white/10 p-4">
            <div className="flex items-center gap-3">
              <img
                src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100"
                alt="creator avatar"
                className="w-10 h-10 rounded-full border border-white/20"
              />
              <div>
                <h2 className="font-semibold text-white flex items-center gap-1">
                  Sarah Chen
                  <Heart className="w-4 h-4 text-pink-400" />
                  <span className="text-xs bg-yellow-400 text-black px-2 py-0.5 rounded-full font-bold">
                    Diamond Tier
                  </span>
                </h2>
                <p className="text-xs text-gray-400">
                  Exclusive art drops • Early access unlocked
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0">
            {chat.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.sender === "You" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[60%] p-3 rounded-2xl text-sm
                  ${
                    message.sender === "You"
                      ? "bg-gradient-to-r from-pink-600 to-fuchsia-600 text-white"
                      : "bg-white/10 text-gray-200"
                  }`}
                >
                  {message.msg}
                  <div className="text-xs text-right text-gray-300 mt-1 flex items-center justify-end gap-1">
                    {message.time}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 p-4 flex items-center gap-3">
            <Input
              placeholder="Send encouragement, questions, or feedback..."
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 flex-1"
            />
            <Button className="bg-gradient-to-r from-pink-600 to-fuchsia-600 text-white p-2 rounded-full">
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      <SiteFooter isLoggedIn={true} />
    </div>
  );
}


