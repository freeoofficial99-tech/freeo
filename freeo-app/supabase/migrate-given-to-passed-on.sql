-- Migrate old 'given' status to 'passed_on'
-- Run this in Supabase SQL Editor

-- Update all items from 'given' to 'passed_on'
UPDATE items
SET status = 'passed_on'
WHERE status = 'given';

-- Verify the migration
SELECT status, COUNT(*) as count
FROM items
GROUP BY status
ORDER BY count DESC;

-- Now recalculate counts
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

-- Verify counts are now correct
SELECT name, items_passed_on, items_received
FROM profiles
WHERE items_passed_on > 0 OR items_received > 0
ORDER BY name;
