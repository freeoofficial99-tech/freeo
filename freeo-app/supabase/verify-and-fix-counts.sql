-- Verify and fix the counts recalculation
-- Run this in Supabase SQL Editor

-- First, let's check current counts
SELECT
  id,
  name,
  items_passed_on,
  items_received,
  (SELECT COUNT(*) FROM items WHERE giver_id = profiles.id AND status = 'passed_on') as actual_given,
  (SELECT COUNT(*) FROM items
   WHERE status = 'passed_on'
   AND approved_request_id IN (SELECT id FROM requests WHERE requester_id = profiles.id)
  ) as actual_received
FROM profiles
ORDER BY name;

-- Now fix the counts for all users
UPDATE profiles
SET
  items_passed_on = (
    SELECT COUNT(*)
    FROM items
    WHERE items.giver_id = profiles.id
      AND items.status = 'passed_on'
  ),
  items_received = (
    SELECT COUNT(*)
    FROM items
    WHERE items.status = 'passed_on'
      AND items.approved_request_id IN (
        SELECT id FROM requests WHERE requests.requester_id = profiles.id
      )
  );

-- Verify the fix worked
SELECT
  id,
  name,
  items_passed_on,
  items_received
FROM profiles
ORDER BY name;
