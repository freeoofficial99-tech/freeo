-- Create functions to increment given/received counts
-- Run this in Supabase SQL Editor

-- Function to increment items_passed_on count
CREATE OR REPLACE FUNCTION increment_items_passed_on(user_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE profiles
  SET items_passed_on = items_passed_on + 1
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment items_received count
CREATE OR REPLACE FUNCTION increment_items_received(user_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE profiles
  SET items_received = items_received + 1
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions to anon and authenticated roles
GRANT EXECUTE ON FUNCTION increment_items_passed_on(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION increment_items_received(UUID) TO anon, authenticated;

-- Done! Now counts will be updated automatically when items are marked as passed_on
