-- Check if trigger exists and is working
-- Run this in Supabase SQL Editor

-- Check if the trigger exists
SELECT
  trigger_name,
  event_object_table,
  action_timing,
  event_manipulation
FROM information_schema.triggers
WHERE trigger_name = 'trigger_update_profile_counts';

-- Check if the function exists
SELECT
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_name = 'update_profile_counts'
  AND routine_schema = 'public';

-- If nothing shows up, the trigger wasn't created
-- Re-run create-trigger-for-counts.sql
