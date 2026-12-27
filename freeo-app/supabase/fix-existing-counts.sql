-- Recalculate and fix all users' given/received counts
-- Run this in Supabase SQL Editor

-- Update items_passed_on count for all users
UPDATE profiles
SET items_passed_on = (
  SELECT COUNT(*)
  FROM items
  WHERE items.giver_id = profiles.id
    AND items.status = 'passed_on'
);

-- Update items_received count for all users
UPDATE profiles
SET items_received = (
  SELECT COUNT(*)
  FROM items
  WHERE items.status = 'passed_on'
    AND items.approved_request_id IN (
      SELECT id FROM requests WHERE requests.requester_id = profiles.id
    )
);

-- Done! All existing users now have correct counts
-- The trigger will keep them accurate going forward
