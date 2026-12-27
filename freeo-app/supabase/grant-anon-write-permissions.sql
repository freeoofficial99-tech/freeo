-- Grant full permissions to anon role for items (since we're using localStorage auth)
-- Run this in Supabase SQL Editor

-- Grant INSERT, UPDATE, DELETE on items to anon
GRANT INSERT, UPDATE, DELETE ON public.items TO anon;

-- Grant full access on requests to anon
GRANT UPDATE, DELETE ON public.requests TO anon;

-- Grant UPDATE on profiles (for updating profile info)
GRANT UPDATE ON public.profiles TO anon;

-- Done! Now anon users can create/edit/delete items and requests
