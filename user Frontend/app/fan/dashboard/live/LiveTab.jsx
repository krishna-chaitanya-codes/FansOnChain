"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Radio } from "lucide-react";
import { LiveNowEvents } from "./LiveNowEvents";
import { UpcomingLiveStreams } from "./UpcomingLiveStreams";
import { useLiveData } from "./hooks/useLiveData";
import { ComingSoonCard } from "@/components/ui/ComingSoonCard";

export function LiveTab({ liveNowEvents, upcomingLiveStreams }) {
  // Use hook if no props provided (new approach)
  const liveData = useLiveData();
  const events = liveNowEvents || liveData.liveNow.data;
  const streams = upcomingLiveStreams || liveData.upcoming.data;

  return (
    <div className="mt-4 sm:mt-6 md:mt-8 space-y-6 sm:space-y-8 md:space-y-10 px-4 sm:px-6 pb-20 sm:pb-8 md:pb-8">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <ComingSoonCard
            icon={Radio}
            title="COMING SOON"
            subtitle="Live Events"
            description="Interactive streams, backstage passes, and shared watch parties are almost ready. Stay tuned for the debut of live creator experiences."
            tag="Live"
          />
        </motion.div>
        <AnimatePresence mode="wait">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            <LiveNowEvents events={events} isLoading={liveData.liveNow.isLoading} />
          </motion.div>
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: "easeInOut", delay: 0.1 }}
          >
            <UpcomingLiveStreams streams={streams} isLoading={liveData.upcoming.isLoading} />
          </motion.div>
        </AnimatePresence>
      </div>
  );
}

