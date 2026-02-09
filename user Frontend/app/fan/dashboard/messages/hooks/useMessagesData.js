"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/services";

/**
 * Hook for fetching messages tab data
 * Includes conversations and messages
 */
export function useMessagesData(conversationId = null) {
  const conversationsQuery = useQuery({
    queryKey: ["messages", "conversations"],
    queryFn: async () => {
      // TODO: Replace with actual API call when available
      // return await api.getConversations();
      return [];
    },
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 5,
  });

  const messagesQuery = useQuery({
    queryKey: ["messages", "list", conversationId],
    queryFn: async () => {
      if (!conversationId) return { messages: [] };
      // TODO: Replace with actual API call when available
      // return await api.getMessages(conversationId);
      return { messages: [] };
    },
    enabled: !!conversationId,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 2,
  });

  return {
    conversations: {
      data: conversationsQuery.data || [],
      isLoading: conversationsQuery.isLoading,
      error: conversationsQuery.error,
      refetch: conversationsQuery.refetch,
    },
    messages: {
      data: messagesQuery.data || { messages: [] },
      isLoading: messagesQuery.isLoading,
      error: messagesQuery.error,
      refetch: messagesQuery.refetch,
    },
  };
}

