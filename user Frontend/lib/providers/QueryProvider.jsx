"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

/**
 * React Query Provider with optimized caching strategies
 * Configured for Suspense integration and efficient data fetching
 * 
 * Note: React Query Devtools are optional. To enable them in development:
 * npm install @tanstack/react-query-devtools
 */
export function QueryProvider({ children }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Stale time: data is considered fresh for 10 minutes (increased for better performance)
            staleTime: 1000 * 60 * 10,
            // Cache time: data stays in cache for 30 minutes after becoming unused
            gcTime: 1000 * 60 * 30,
            // Retry failed requests 1 time (reduced for faster failure handling)
            retry: 1,
            // Don't refetch on window focus (reduces server load and lagging)
            refetchOnWindowFocus: false,
            // Refetch on reconnect (only when network reconnects)
            refetchOnReconnect: true,
            // Don't refetch on mount if data is fresh
            refetchOnMount: false,
            // Use Suspense for loading states
            suspense: true,
          },
          mutations: {
            // Retry failed mutations once
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* Devtools are optional - uncomment if you install @tanstack/react-query-devtools */}
      {/* {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )} */}
    </QueryClientProvider>
  );
}

