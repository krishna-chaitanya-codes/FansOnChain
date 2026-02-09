"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api/services";

/**
 * Hook to fetch transaction statistics from backend API
 * @returns {Object} { stats, loading, error, refetch }
 */
export function useTransactionStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getTransactionStats();
      setStats(response);
    } catch (err) {
      console.error('Failed to fetch transaction stats:', err);
      setError(err.message || 'Failed to fetch transaction statistics');
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats,
  };
}

