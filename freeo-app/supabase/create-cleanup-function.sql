-- Function to clean up old "passed_on" items (24 hours after given_at)
-- Run this in Supabase SQL Editor

-- Function to delete items passed_on more than 24 hours ago
CREATE OR REPLACE FUNCTION cleanup_old_passed_on_items()
RETURNS void AS $$
BEGIN
  DELETE FROM items
  WHERE status = 'passed_on'
    AND given_at IS NOT NULL
    AND given_at < NOW() - INTERVAL '24 hours';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION cleanup_old_passed_on_items() TO anon, authenticated;

-- To run this automatically, you can:
-- 1. Use Supabase Edge Functions with a cron job
-- 2. Use pg_cron extension (if available)
-- 3. Call this function periodically from your app

-- For now, you can manually run it with:
-- SELECT cleanup_old_passed_on_items();

-- Or set up a pg_cron job (if pg_cron is enabled):
-- SELECT cron.schedule('cleanup-old-items', '0 * * * *', 'SELECT cleanup_old_passed_on_items()');
-- This runs every hour at :00
