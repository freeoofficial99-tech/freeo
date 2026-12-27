-- Fix RLS to allow anonymous users to view available items
-- Run this in Supabase SQL Editor

-- Drop the old policy
DROP POLICY IF EXISTS "Available items are viewable by everyone" ON items;

-- Create new policy that allows anonymous access
CREATE POLICY "Available items are viewable by everyone"
  ON items FOR SELECT
  USING (
    status = 'available'
    OR status = 'reserved'
    OR status = 'passed_on'
    OR giver_id = auth.uid()
  );

-- This policy now works for:
-- 1. Anonymous users (not logged in) - can see all items with any status
-- 2. Logged-in users - can see all items plus their own regardless of status
