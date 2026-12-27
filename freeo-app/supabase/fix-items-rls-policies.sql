-- Fix items table RLS policies to work without Supabase Auth
-- Run this in Supabase SQL Editor

-- Drop old INSERT policy that requires auth.uid()
DROP POLICY IF EXISTS "Users can insert own items" ON items;

-- Create new policy that allows anyone to insert items
-- (We're using localStorage for auth, not Supabase Auth sessions)
CREATE POLICY "Anyone can insert items"
  ON items FOR INSERT
  WITH CHECK (true);

-- Drop old UPDATE policy
DROP POLICY IF EXISTS "Users can update own items" ON items;

-- Allow anyone to update items (you can tighten this later with app-level checks)
CREATE POLICY "Anyone can update items"
  ON items FOR UPDATE
  USING (true);

-- Drop old DELETE policy
DROP POLICY IF EXISTS "Users can delete own items" ON items;

-- Allow anyone to delete items
CREATE POLICY "Anyone can delete items"
  ON items FOR DELETE
  USING (true);

-- Done! Now items can be created/updated/deleted without Supabase Auth
