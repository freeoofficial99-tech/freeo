-- Grant permissions to anon role (anonymous/not logged in users)
-- Run this in Supabase SQL Editor

-- Grant SELECT on items table (so home page can list items)
GRANT SELECT ON public.items TO anon;
GRANT SELECT ON public.profiles TO anon;

-- Grant INSERT on profiles (for registration)
GRANT INSERT ON public.profiles TO anon;

-- Grant SELECT, INSERT on requests (for requesting items)
GRANT SELECT, INSERT ON public.requests TO anon;

-- Grant SELECT, INSERT on reports (for reporting issues)
GRANT SELECT, INSERT ON public.reports TO anon;

-- Grant INSERT on visits (for tracking page views)
GRANT INSERT ON public.visits TO anon;

-- Grant INSERT on search_logs (for tracking searches)
GRANT INSERT ON public.search_logs TO anon;

-- Grant INSERT on user_activity_days (for tracking daily activity)
GRANT INSERT ON public.user_activity_days TO anon;

-- Now grant permissions to authenticated role (logged-in users)
GRANT ALL ON public.items TO authenticated;
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.requests TO authenticated;
GRANT ALL ON public.reports TO authenticated;
GRANT ALL ON public.visits TO authenticated;
GRANT ALL ON public.search_logs TO authenticated;
GRANT ALL ON public.user_activity_days TO authenticated;

-- Grant usage on sequences (needed for auto-increment)
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Done! Anonymous users can now read items and profiles,
-- and authenticated users have full access to their own data (controlled by RLS)
