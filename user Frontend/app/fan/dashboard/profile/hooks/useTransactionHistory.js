"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api/services";

/**
 * Hook to fetch transaction history from backend API
 * @param {number} page - Page number (default: 1)
 * @param {number} pageSize - Items per page (default: 20)
 * @param {string|null} transactionType - Filter by type: 'subscription', 'ppv', 'tip' (optional)
 * @returns {Object} { data, loading, error, refetch }
 */
export function useTransactionHistory(page = 1, pageSize = 20, transactionType = null) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getTransactionHistory(page, pageSize, transactionType);
      setData(response);
    } catch (err) {
      console.error('Failed to fetch transaction history:', err);
      setError(err.message || 'Failed to fetch transaction history');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [page, pageSize, transactionType]);

  return {
    data,
    loading,
    error,
    refetch: fetchHistory,
  };
}

