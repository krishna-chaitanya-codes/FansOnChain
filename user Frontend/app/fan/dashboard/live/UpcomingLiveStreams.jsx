"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CalendarDays, Calendar, Clock8 } from "lucide-react";
import { FloatingBubbles } from "@/components/effects/FloatingBubbles";

export function UpcomingLiveStreams({ streams }) {
  if (!streams || streams.length === 0) return null;

  return (
    <section className="relative px-0 sm:px-0">
      <FloatingBubbles
        variant="live-upcoming"
        className="absolute inset-y-0 -right-6 hidden h-full w-32 -z-10 lg:block"
      />
      <div className="relative z-10 flex flex-col gap-3 sm:gap-4 md:flex-row md:items-center md:justify-between px-0">
        <div className="flex items-start sm:items-center gap-2 sm:gap-3">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl sm:rounded-2xl border border-white/30 bg-white/10 text-white shadow-inner flex-shrink-0">
            <CalendarDays className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl sm:text-2xl font-semibold text-white leading-tight">
              Upcoming <span className="text-purple-200">Live Streams</span>
            </h2>
            <p className="text-xs sm:text-sm text-white/70 mt-0.5 sm:mt-0">
              Set reminders for events you don't want to miss.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-purple-400/70 bg-purple-500/10 px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-xs sm:text-sm font-semibold text-purple-100 shadow-[0_10px_25px_rgba(168,85,247,0.25)] w-fit mt-2 sm:mt-0">
          <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5 flex-shrink-0" />
          <span>{streams.length} scheduled</span>
        </div>
      </div>

      <div className="relative z-10 mt-4 sm:mt-6 grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {streams.map((stream, index) => (
          <motion.div
            key={stream.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            whileHover={{ y: -3 }}
            className="overflow-hidden rounded-2xl sm:rounded-[30px] border border-white/10 bg-white/10 shadow-[0_20px_45px_rgba(12,8,24,0.45)] backdrop-blur-xl"
          >
            <div className="relative h-52 sm:h-60 md:h-64 overflow-hidden">
              <Image
                src={stream.image}
                alt={stream.title}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="object-cover"
                unoptimized
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute top-3 left-3 sm:top-4 sm:left-4">
                <span className={`rounded-full px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-semibold text-white/90 ${stream.pillColor}`}>
                  {stream.category}
                </span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 flex items-center gap-2 sm:gap-3">
                <Avatar className="h-8 w-8 sm:h-10 sm:w-10 border border-white/40 flex-shrink-0">
                  {stream.hostAvatar && stream.hostAvatar.trim() !== '' ? (
                    <AvatarImage src={stream.hostAvatar} alt={stream.host} />
                  ) : null}
                  <AvatarFallback className="text-xs sm:text-sm">{stream.host.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold text-white truncate">{stream.host}</p>
                  <p className="text-[10px] sm:text-xs text-white/80 truncate">{stream.subtitle}</p>
                </div>
              </div>
            </div>
            <div className="space-y-2 sm:space-y-3 p-4 sm:p-5">
              <h3 className="text-base sm:text-lg font-semibold text-white leading-tight line-clamp-2">{stream.title}</h3>
              <p className="flex items-center gap-1 text-[10px] sm:text-xs text-white/70">
                <Clock8 className="h-3 w-3 sm:h-3.5 sm:w-3.5 flex-shrink-0" />
                <span>{stream.duration}</span>
              </p>
              <div className="flex justify-center pt-1 sm:pt-2">
                <button
                  className={`w-full rounded-full px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
                    stream.status === "Reminder Set"
                      ? "bg-linear-to-r from-[#ec4899] to-[#f97316] text-white shadow-[0_15px_35px_rgba(236,72,153,0.45)]"
                      : "border border-white/40 bg-transparent text-white hover:bg-white/10"
                  }`}
                >
                  {stream.status}
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

