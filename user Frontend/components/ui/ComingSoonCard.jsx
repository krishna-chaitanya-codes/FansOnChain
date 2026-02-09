"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * ComingSoonCard
 * 
 * A reusable gradient card for unfinished sections.
 */
export function ComingSoonCard({
  icon: Icon = Sparkles,
  title = "Coming Soon",
  subtitle = "In Progress",
  description = "We are putting the finishing touches on this experience.",
  tag,
  className = "",
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-white/5 px-4 py-6 sm:px-6 sm:py-8 text-white shadow-[0_30px_80px_rgba(6,5,17,0.65)]",
        "backdrop-blur-xl before:absolute before:inset-y-0 before:left-0 before:w-px before:bg-white/30 before:opacity-20",
        className
      )}
    >
      <div className="absolute inset-0 opacity-60">
        <div className="absolute -top-10 -right-10 h-36 w-36 rounded-full bg-pink-500/40 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-purple-500/40 blur-3xl" />
      </div>

      {tag && (
        <span className="absolute right-3 top-3 sm:right-6 sm:top-6 rounded-full border border-white/20 bg-white/10 px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-white/80">
          {tag}
        </span>
      )}

      <div className="relative flex items-start gap-3 sm:gap-4">
        <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl sm:rounded-2xl bg-white/10 text-white shadow-inner shadow-white/20 flex-shrink-0">
          <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] sm:tracking-[0.3em] text-white/60 leading-tight">
            {subtitle}
          </p>
          <h3 className="mt-1 text-lg sm:text-xl md:text-2xl font-semibold leading-tight text-white">{title}</h3>
          <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-white/70 leading-relaxed">{description}</p>
        </div>
      </div>
    </div>
  );
}


