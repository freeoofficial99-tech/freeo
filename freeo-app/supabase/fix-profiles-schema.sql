-- Fix profiles table to allow registration without phone/locality
-- and remove auth.users foreign key dependency
-- Run this in Supabase SQL Editor

-- Drop the old foreign key constraint
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- Make phone and locality optional (nullable)
ALTER TABLE profiles ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE profiles ALTER COLUMN locality DROP NOT NULL;

-- Update the INSERT policy to allow anyone to create profiles
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (true);  -- Allow anyone to insert (we're not using auth.users)

-- Allow users to update profiles
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (true);  -- Temporarily allow all updates (you can tighten this later)

-- Success! Now profiles can be created without auth.users and without phone/locality
