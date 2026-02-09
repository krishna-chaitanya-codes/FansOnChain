import React from "react";
import { cn } from "@/lib/utils";

const bubblePresets = {
  "subscription-hero": [
    { style: { top: "20%", left: "10%" }, size: "6px", className: "bg-pink-400/70", duration: "5s" },
    { style: { top: "50%", left: "30%" }, size: "4px", className: "bg-purple-400/70", duration: "6s", delay: "0.4s" },
    { style: { top: "70%", left: "15%" }, size: "6px", className: "bg-cyan-400/70", duration: "7s", delay: "0.8s" },
    { style: { top: "30%", left: "45%" }, size: "4px", className: "bg-pink-300/60", duration: "5.5s", delay: "1.1s" },
  ],
  "subscription-feed": [
    { style: { top: "10%", left: "2%" }, size: "6px", className: "bg-cyan-400/60", duration: "6s" },
    { style: { top: "20%", left: "5%" }, size: "4px", className: "bg-pink-500/60", duration: "7s", delay: "0.5s" },
    { style: { top: "35%", left: "3%" }, size: "6px", className: "bg-purple-500/60", duration: "8s", delay: "1s" },
    { style: { top: "50%", left: "1%" }, size: "4px", className: "bg-cyan-400/60", duration: "5s", delay: "1.2s" },
    { style: { top: "65%", left: "4%" }, size: "6px", className: "bg-pink-500/60", duration: "6.5s", delay: "1.4s" },
    { style: { top: "75%", left: "2%" }, size: "4px", className: "bg-purple-500/60", duration: "7.5s", delay: "1.6s" },
    { style: { top: "25%", left: "6%" }, size: "4px", className: "bg-cyan-400/50", duration: "9s", delay: "1.8s" },
    { style: { top: "55%", left: "0%" }, size: "4px", className: "bg-pink-500/50", duration: "5.5s", delay: "2s" },
    { style: { top: "5%", left: "8%" }, size: "6px", className: "bg-purple-500/60", duration: "8.5s", delay: "2.2s" },
    { style: { top: "60%", left: "3%" }, size: "4px", className: "bg-cyan-400/50", duration: "6.8s", delay: "2.4s" },
    { style: { top: "40%", left: "1%" }, size: "6px", className: "bg-pink-500/60", duration: "7.2s", delay: "2.6s" },
    { style: { top: "85%", left: "5%" }, size: "4px", className: "bg-purple-500/55", duration: "6.3s", delay: "2.8s" },
  ],
  "discover-trending": [
    { style: { top: "5%", left: "10%" }, size: "7px", className: "bg-rose-400/70", duration: "8s" },
    { style: { top: "25%", left: "3%" }, size: "5px", className: "bg-purple-500/60", duration: "9s", delay: "0.5s" },
    { style: { top: "45%", left: "14%" }, size: "6px", className: "bg-fuchsia-400/60", duration: "7s", delay: "1.2s" },
    { style: { top: "70%", left: "8%" }, size: "5px", className: "bg-emerald-400/60", duration: "10s", delay: "1.5s" },
    { style: { top: "85%", left: "16%" }, size: "6px", className: "bg-sky-400/60", duration: "11s", delay: "2s" },
  ],
  "discover-featured": [
    { style: { top: "15%", right: "8%" }, size: "6px", className: "bg-cyan-300/70", duration: "7s" },
    { style: { top: "35%", right: "4%" }, size: "5px", className: "bg-indigo-400/60", duration: "9s", delay: "0.5s" },
    { style: { top: "55%", right: "10%" }, size: "7px", className: "bg-pink-400/60", duration: "8s", delay: "1s" },
    { style: { top: "75%", right: "6%" }, size: "5px", className: "bg-purple-400/60", duration: "10s", delay: "1.5s" },
  ],
  "live-now": [
    { style: { top: "10%", left: "5%" }, size: "6px", className: "bg-red-400/70", duration: "6s" },
    { style: { top: "30%", left: "2%" }, size: "4px", className: "bg-amber-400/60", duration: "7s", delay: "0.6s" },
    { style: { top: "55%", left: "6%" }, size: "5px", className: "bg-rose-500/60", duration: "8s", delay: "1s" },
    { style: { top: "75%", left: "3%" }, size: "4px", className: "bg-red-300/60", duration: "9s", delay: "1.4s" },
  ],
  "live-upcoming": [
    { style: { top: "5%", right: "4%" }, size: "5px", className: "bg-orange-400/70", duration: "6.5s" },
    { style: { top: "20%", right: "8%" }, size: "6px", className: "bg-pink-400/70", duration: "7.5s", delay: "0.5s" },
    { style: { top: "45%", right: "2%" }, size: "5px", className: "bg-purple-400/70", duration: "8.5s", delay: "1s" },
    { style: { top: "65%", right: "6%" }, size: "4px", className: "bg-fuchsia-400/60", duration: "9.5s", delay: "1.4s" },
    { style: { top: "85%", right: "3%" }, size: "6px", className: "bg-rose-400/60", duration: "10.5s", delay: "1.8s" },
  ],
  default: [
    { style: { top: "20%", left: "20%" }, size: "6px", className: "bg-white/50", duration: "7s" },
    { style: { top: "60%", left: "40%" }, size: "4px", className: "bg-white/60", duration: "9s", delay: "0.5s" },
  ],
};

export function FloatingBubbles({ variant = "default", className, bubbles }) {
  const resolvedBubbles = bubbles ?? bubblePresets[variant] ?? bubblePresets.default;

  return (
    <div className={cn("pointer-events-none select-none", className)} aria-hidden="true">
      {resolvedBubbles.map((bubble, index) => (
        <span
          key={`${variant}-${index}`}
          className={cn("floating-dot absolute rounded-full", bubble.className)}
          style={{
            width: bubble.size ?? "6px",
            height: bubble.size ?? "6px",
            animationDuration: bubble.duration ?? "7s",
            animationDelay: bubble.delay ?? "0s",
            ...bubble.style,
          }}
        />
      ))}
    </div>
  );
}


