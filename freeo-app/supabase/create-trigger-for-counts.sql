-- Automatic counter updates using triggers (simpler and more reliable)
-- Run this in Supabase SQL Editor

-- Drop old functions if they exist
DROP FUNCTION IF EXISTS increment_items_passed_on(UUID);
DROP FUNCTION IF EXISTS increment_items_received(UUID);
DROP FUNCTION IF EXISTS increment_passed_on(UUID);
DROP FUNCTION IF EXISTS increment_received(UUID);

-- Create a trigger function to automatically update counts
CREATE OR REPLACE FUNCTION update_profile_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- When item status changes to 'passed_on'
  IF NEW.status = 'passed_on' AND OLD.status != 'passed_on' THEN
    -- Increment giver's items_passed_on count
    UPDATE profiles
    SET items_passed_on = items_passed_on + 1
    WHERE id = NEW.giver_id;

    -- Increment receiver's items_received count if there's an approved request
    IF NEW.approved_request_id IS NOT NULL THEN
      UPDATE profiles
      SET items_received = items_received + 1
      WHERE id IN (
        SELECT requester_id FROM requests WHERE id = NEW.approved_request_id
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS trigger_update_profile_counts ON items;

-- Create trigger on items table
CREATE TRIGGER trigger_update_profile_counts
  AFTER UPDATE ON items
  FOR EACH ROW
  WHEN (NEW.status = 'passed_on' AND OLD.status != 'passed_on')
  EXECUTE FUNCTION update_profile_counts();

-- Done! Counts will now update automatically via database trigger
-- No need to call RPC functions from the app
