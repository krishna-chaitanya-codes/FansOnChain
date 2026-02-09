"use client";

import React from "react";
import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useMessagesData } from "./hooks/useMessagesData";
import { ComingSoonCard } from "@/components/ui/ComingSoonCard";

export function MessagesTab() {
  const { conversations } = useMessagesData();
  const hasConversations = conversations.data.length > 0;

  return (
    <div className="mt-4 sm:mt-6 md:mt-8 space-y-6 sm:space-y-8 px-4 sm:px-6 pb-20 sm:pb-8 md:pb-8">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <ComingSoonCard
            icon={MessageCircle}
            title="COMING SOON"
            subtitle="Fan Messages"
            description={
              hasConversations
                ? "We're upgrading messaging to deliver richer conversations. Existing chats will reappear once the new experience launches."
                : "Direct messages and creator replies are almost ready. Soon you'll be able to chat without leaving the dashboard."
            }
            tag="Messages"
          />
        </motion.div>
      </div>
  );
}

