-- ============================================
-- FREEO DATABASE SCHEMA - COMPLETE
-- ============================================
-- Run this entire file in Supabase SQL Editor
-- Order matters! Tables are created with dependencies first

-- ============================================
-- 1. PROFILES TABLE (Users)
-- ============================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  phone_private TEXT,
  locality TEXT NOT NULL,
  is_admin BOOLEAN DEFAULT false,
  items_passed_on INTEGER DEFAULT 0,
  items_received INTEGER DEFAULT 0,
  sms_notifications BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policies: Users can read all profiles (public info)
CREATE POLICY "Profiles are viewable by everyone"
  ON profiles FOR SELECT
  USING (true);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Users can insert their own profile (on registration)
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Index for faster queries
CREATE INDEX idx_profiles_phone ON profiles(phone);
CREATE INDEX idx_profiles_is_admin ON profiles(is_admin);

COMMENT ON TABLE profiles IS 'User profiles - both givers and requesters';

-- ============================================
-- 2. ITEMS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  short_code TEXT UNIQUE,
  giver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  condition TEXT NOT NULL CHECK (condition IN ('Like New', 'Good', 'Fair / Needs Minor Repair')),
  locality TEXT NOT NULL,
  pickup_window TEXT DEFAULT 'Flexible',
  pickup_instructions_private TEXT,
  images TEXT[] DEFAULT ARRAY[]::TEXT[],
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'given')),
  views INTEGER DEFAULT 0,
  given_at TIMESTAMP WITH TIME ZONE,
  approved_request_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE items ENABLE ROW LEVEL SECURITY;

-- Anyone can view available items
CREATE POLICY "Available items are viewable by everyone"
  ON items FOR SELECT
  USING (status = 'available' OR giver_id = auth.uid());

-- Users can insert their own items
CREATE POLICY "Users can insert own items"
  ON items FOR INSERT
  WITH CHECK (auth.uid() = giver_id);

-- Users can update their own items
CREATE POLICY "Users can update own items"
  ON items FOR UPDATE
  USING (auth.uid() = giver_id);

-- Users can delete their own items
CREATE POLICY "Users can delete own items"
  ON items FOR DELETE
  USING (auth.uid() = giver_id);

-- Indexes
CREATE INDEX idx_items_giver ON items(giver_id);
CREATE INDEX idx_items_status ON items(status);
CREATE INDEX idx_items_category ON items(category);
CREATE INDEX idx_items_created ON items(created_at DESC);
CREATE INDEX idx_items_short_code ON items(short_code);

COMMENT ON TABLE items IS 'Items posted by givers';

-- ============================================
-- 3. REQUESTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  requester_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  note TEXT,
  requester_phone_private TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(item_id, requester_id)
);

-- Enable RLS
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;

-- Givers can see requests on their items
CREATE POLICY "Givers can view requests on their items"
  ON requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM items
      WHERE items.id = requests.item_id
      AND items.giver_id = auth.uid()
    )
  );

-- Requesters can see their own requests
CREATE POLICY "Users can view own requests"
  ON requests FOR SELECT
  USING (auth.uid() = requester_id);

-- Users can insert requests
CREATE POLICY "Users can insert requests"
  ON requests FOR INSERT
  WITH CHECK (auth.uid() = requester_id);

-- Givers can update request status
CREATE POLICY "Givers can update request status"
  ON requests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM items
      WHERE items.id = requests.item_id
      AND items.giver_id = auth.uid()
    )
  );

-- Users can delete their own requests
CREATE POLICY "Users can delete own requests"
  ON requests FOR DELETE
  USING (auth.uid() = requester_id);

-- Indexes
CREATE INDEX idx_requests_item ON requests(item_id);
CREATE INDEX idx_requests_requester ON requests(requester_id);
CREATE INDEX idx_requests_status ON requests(status);

COMMENT ON TABLE requests IS 'Requests from users wanting items';

-- ============================================
-- 4. REPORTS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES profiles(id)
);

-- Enable RLS
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Only admins can view reports
CREATE POLICY "Admins can view all reports"
  ON reports FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Users can insert reports
CREATE POLICY "Users can insert reports"
  ON reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

-- Admins can update reports
CREATE POLICY "Admins can update reports"
  ON reports FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Indexes
CREATE INDEX idx_reports_item ON reports(item_id);
CREATE INDEX idx_reports_status ON reports(status);

COMMENT ON TABLE reports IS 'User reports for moderation';

-- ============================================
-- 5. VISITS TABLE (Analytics)
-- ============================================

CREATE TABLE IF NOT EXISTS visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  page_type TEXT NOT NULL,
  page_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;

-- Anyone can insert visits (anonymous tracking)
CREATE POLICY "Anyone can insert visits"
  ON visits FOR INSERT
  WITH CHECK (true);

-- Only admins can view visits
CREATE POLICY "Admins can view all visits"
  ON visits FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Indexes
CREATE INDEX idx_visits_created ON visits(created_at DESC);
CREATE INDEX idx_visits_page_type ON visits(page_type);
CREATE INDEX idx_visits_page_id ON visits(page_id);
CREATE INDEX idx_visits_user ON visits(user_id);

COMMENT ON TABLE visits IS 'Page visit analytics';

-- ============================================
-- 6. SEARCH LOGS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS search_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  query TEXT NOT NULL,
  results_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE search_logs ENABLE ROW LEVEL SECURITY;

-- Anyone can insert searches
CREATE POLICY "Anyone can insert searches"
  ON search_logs FOR INSERT
  WITH CHECK (true);

-- Only admins can view searches
CREATE POLICY "Admins can view all searches"
  ON search_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Indexes
CREATE INDEX idx_search_logs_created ON search_logs(created_at DESC);
CREATE INDEX idx_search_logs_query ON search_logs(query);

COMMENT ON TABLE search_logs IS 'Search query analytics';

-- ============================================
-- 7. USER ACTIVITY DAYS (Retention Metrics)
-- ============================================

CREATE TABLE IF NOT EXISTS user_activity_days (
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, activity_date)
);

-- Enable RLS
ALTER TABLE user_activity_days ENABLE ROW LEVEL SECURITY;

-- Users can track their own activity
CREATE POLICY "Users can track their own activity"
  ON user_activity_days FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can read their own activity
CREATE POLICY "Users can view their own activity"
  ON user_activity_days FOR SELECT
  USING (auth.uid() = user_id);

-- Admins can read all activity
CREATE POLICY "Admins can view all activity"
  ON user_activity_days FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Indexes
CREATE INDEX idx_user_activity_days_user_id ON user_activity_days(user_id);
CREATE INDEX idx_user_activity_days_date ON user_activity_days(activity_date DESC);

COMMENT ON TABLE user_activity_days IS 'Tracks unique active days per user for retention metrics';

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function to track daily activity
CREATE OR REPLACE FUNCTION track_user_activity()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO user_activity_days (user_id, activity_date)
  VALUES (auth.uid(), CURRENT_DATE)
  ON CONFLICT (user_id, activity_date) DO NOTHING;
END;
$$;

GRANT EXECUTE ON FUNCTION track_user_activity() TO authenticated;

COMMENT ON FUNCTION track_user_activity IS 'Safely upsert current user activity for today (non-blocking)';

-- ============================================
-- VIEWS (Analytics)
-- ============================================

-- User activity summary
CREATE OR REPLACE VIEW user_activity_summary AS
SELECT
  user_id,
  COUNT(DISTINCT activity_date) as active_days_count,
  MIN(activity_date) as first_active_date,
  MAX(activity_date) as last_active_date
FROM user_activity_days
GROUP BY user_id;

-- Retention metrics
CREATE OR REPLACE VIEW retention_metrics AS
SELECT
  COUNT(DISTINCT p.id) as total_users,
  COUNT(DISTINCT CASE WHEN uas.active_days_count >= 2 THEN p.id END) as repeat_users,
  ROUND(
    (COUNT(DISTINCT CASE WHEN uas.active_days_count >= 2 THEN p.id END)::decimal /
     NULLIF(COUNT(DISTINCT p.id), 0)) * 100,
    1
  ) as repeat_user_rate,
  COUNT(DISTINCT CASE WHEN items_count >= 2 THEN p.id END) as repeat_givers,
  COUNT(DISTINCT CASE WHEN requests_count >= 2 THEN p.id END) as repeat_requesters
FROM profiles p
LEFT JOIN user_activity_summary uas ON p.id = uas.user_id
LEFT JOIN (
  SELECT giver_id, COUNT(*) as items_count
  FROM items
  GROUP BY giver_id
) item_counts ON p.id = item_counts.giver_id
LEFT JOIN (
  SELECT requester_id, COUNT(*) as requests_count
  FROM requests
  GROUP BY requester_id
) request_counts ON p.id = request_counts.requester_id;

-- Grant permissions
GRANT SELECT ON user_activity_summary TO authenticated;
GRANT SELECT ON retention_metrics TO authenticated;

COMMENT ON VIEW user_activity_summary IS 'Per-user activity statistics';
COMMENT ON VIEW retention_metrics IS 'Overall platform retention metrics';

-- ============================================
-- TRIGGERS (Optional - for updated_at)
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to tables
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_items_updated_at
  BEFORE UPDATE ON items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_requests_updated_at
  BEFORE UPDATE ON requests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- DONE!
-- ============================================
-- Verify by checking Table Editor:
-- - profiles, items, requests, reports
-- - visits, search_logs, user_activity_days
