-- Fix requests table RLS policies to work without Supabase Auth
-- Run this in Supabase SQL Editor

-- Drop old policies that use auth.uid()
DROP POLICY IF EXISTS "Givers can view requests on their items" ON requests;
DROP POLICY IF EXISTS "Users can view own requests" ON requests;
DROP POLICY IF EXISTS "Users can insert requests" ON requests;
DROP POLICY IF EXISTS "Givers can update request status" ON requests;

-- Create new policies that allow access without Supabase Auth
CREATE POLICY "Anyone can view requests"
  ON requests FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert requests"
  ON requests FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update requests"
  ON requests FOR UPDATE
  USING (true);

-- Done! Requests now work without Supabase Auth
