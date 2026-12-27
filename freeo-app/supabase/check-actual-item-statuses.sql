-- Check what item statuses actually exist in database
-- Run this in Supabase SQL Editor

-- 1. Count items by status
SELECT status, COUNT(*) as count
FROM items
GROUP BY status
ORDER BY count DESC;

-- 2. Show all items with their details
SELECT id, title, status, giver_id, approved_request_id, given_at, created_at
FROM items
ORDER BY created_at DESC;

-- 3. Check if any items were marked as 'given' instead of 'passed_on'
SELECT COUNT(*) FROM items WHERE status = 'given';
SELECT COUNT(*) FROM items WHERE status = 'passed_on';

-- 4. If items are marked as 'given', update them to 'passed_on'
-- (Uncomment and run if needed)
-- UPDATE items SET status = 'passed_on' WHERE status = 'given';
