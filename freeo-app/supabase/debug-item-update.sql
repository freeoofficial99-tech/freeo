-- Debug: Check item and update manually
-- Run this in Supabase SQL Editor

-- 1. Check if items exist and their current status
SELECT id, title, status, giver_id, approved_request_id
FROM items
ORDER BY created_at DESC
LIMIT 10;

-- 2. Try updating one item manually (replace 'ITEM_ID_HERE' with actual ID)
-- UPDATE items
-- SET status = 'passed_on', given_at = NOW()
-- WHERE id = 'ITEM_ID_HERE';

-- 3. Check if anon role can update
SELECT grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_name = 'items'
  AND grantee = 'anon';

-- 4. Check RLS policies on items
SELECT schemaname, tablename, policyname, cmd, qual
FROM pg_policies
WHERE tablename = 'items';
