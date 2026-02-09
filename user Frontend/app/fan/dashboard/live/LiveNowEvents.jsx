"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CircleDot, Radio, UserRound } from "lucide-react";
import { FloatingBubbles } from "@/components/effects/FloatingBubbles";

export function LiveNowEvents({ events }) {
  if (!events || events.length === 0) return null;

  return (
    <section className="relative px-0 sm:px-0">
      <FloatingBubbles
        variant="live-now"
        className="absolute inset-y-0 -left-6 hidden h-full w-32 -z-10 md:block"
      />
      <div className="relative z-10 flex flex-col gap-3 sm:gap-4 md:flex-row md:items-center md:justify-between px-0">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl sm:rounded-2xl bg-red-500/90 text-white shadow-inner shadow-red-500/40 flex-shrink-0">
            <CircleDot className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold text-white flex items-center gap-1.5 sm:gap-2">
            <span className="inline-flex h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-white flex-shrink-0" />
            <span>Live Now</span>
          </h2>
        </div>
        <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-pink-400/70 bg-pink-500/10 px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-xs sm:text-sm font-semibold text-pink-200 shadow-[0_10px_25px_rgba(236,72,153,0.25)] w-fit">
          <Radio className="h-3 w-3 sm:h-3.5 sm:w-3.5 flex-shrink-0" />
          <span>{events.length} streams</span>
        </div>
      </div>

      <div className="relative z-10 mt-4 sm:mt-6 grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2">
        {events.map((event, index) => (
          <motion.div
            key={event.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            whileHover={{ y: -4 }}
            className="relative overflow-hidden rounded-2xl sm:rounded-[30px] border border-white/10 bg-white/5 shadow-[0_25px_55px_rgba(12,8,30,0.45)]"
          >
            <div className="relative h-48 sm:h-56 md:h-60 w-full overflow-hidden">
              <Image
                src={event.image}
                alt={event.title}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover object-center"
                unoptimized
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent" />
              <div className="absolute left-3 top-3 sm:left-6 sm:top-6">
                <span className="rounded-full bg-red-500 px-2.5 py-0.5 sm:px-4 sm:py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-white shadow">
                  LIVE
                </span>
              </div>
              <div className="absolute right-3 top-3 sm:right-6 sm:top-6 inline-flex items-center gap-1 rounded-full border border-white/50 bg-black/40 px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm">
                <UserRound className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-white/80 flex-shrink-0" />
                <span className="whitespace-nowrap">{event.viewers.replace(/\s*viewers/i, "")}</span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 sm:bottom-6 sm:left-6 sm:right-6 space-y-2 sm:space-y-3 text-left">
                <h3 className="text-base sm:text-lg md:text-xl font-semibold text-white drop-shadow leading-tight line-clamp-2">
                  {event.title}
                </h3>
                <div className="flex items-center gap-2 sm:gap-3">
                  <Avatar className="h-8 w-8 sm:h-10 sm:w-10 border border-white/40 flex-shrink-0">
                    {event.hostAvatar && event.hostAvatar.trim() !== '' ? (
                      <AvatarImage src={event.hostAvatar} alt={event.host} />
                    ) : null}
                    <AvatarFallback className="text-xs sm:text-sm">{event.host.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">{event.host}</p>
                    <p className="text-[10px] sm:text-xs text-white/70 truncate">
                      {event.time} • {event.category}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

