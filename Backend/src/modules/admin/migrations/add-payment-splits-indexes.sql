-- Migration: Add JSONB indexes for payment_splits queries
-- Purpose: Optimize queries on paymentSplits JSONB field for admin ledger reporting
-- Run this migration to improve performance of agent/creator/platform fee queries

-- Index 1: GIN index on payment_splits for general JSONB queries
-- This enables fast queries like: payment_splits @> '[{"recipientType": "agent"}]'::jsonb
CREATE INDEX IF NOT EXISTS idx_transactions_payment_splits_gin 
ON transactions USING GIN (payment_splits);

-- Index 2: Partial index for successful transactions with payment splits
-- Most queries will filter by status = 'success', so this is highly optimized
CREATE INDEX IF NOT EXISTS idx_transactions_success_payment_splits_gin
ON transactions USING GIN (payment_splits)
WHERE status = 'success' AND payment_splits IS NOT NULL;

-- Index 3: Composite index for creator + status + payment_splits queries
-- Optimizes queries like: WHERE to_id = X AND status = 'success' AND payment_splits @> ...
CREATE INDEX IF NOT EXISTS idx_transactions_creator_status_payment_splits
ON transactions (to_id, status)
WHERE payment_splits IS NOT NULL;

-- Index 4: Composite index for date range + status + payment_splits
-- Optimizes time-based queries with payment splits
CREATE INDEX IF NOT EXISTS idx_transactions_created_status_payment_splits
ON transactions (created_at DESC, status)
WHERE payment_splits IS NOT NULL;

-- Note: PostgreSQL GIN indexes on JSONB are very efficient for:
-- - @> (contains) queries
-- - ? (key exists) queries
-- - jsonb_path_query operations
--
-- These indexes will significantly improve performance for:
-- - getAgentEarnings() - queries with agent recipientType
-- - getCreatorEarnings() - queries with creator recipientType
-- - getPlatformFees() - queries with platform recipientType
-- - getLedger() - filtered queries on payment_splits

