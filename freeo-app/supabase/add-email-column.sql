-- Add email column to profiles table
-- Run this in Supabase SQL Editor

-- Add email column (nullable for existing users, but we'll require it for new registrations)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email TEXT UNIQUE;

-- Create index for faster email lookups during sign-in
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- Done! Now profiles can store email addresses
