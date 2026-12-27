-- Fix RLS policy - use 'passed_on' not 'given'
-- Run this in Supabase SQL Editor

-- Drop the old policy
DROP POLICY IF EXISTS "Available items are viewable by everyone" ON items;

-- Create new policy with correct status name
CREATE POLICY "Available items are viewable by everyone"
  ON items FOR SELECT
  USING (
    status = 'available'
    OR status = 'reserved'
    OR status = 'passed_on'  -- Changed from 'given' to 'passed_on'
  );

-- Done! Now passed_on items can be viewed (needed for the .select() after .update())
