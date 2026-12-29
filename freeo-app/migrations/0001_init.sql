-- Sign-in tables (Better Auth 1.7). Generated with getMigrations(); keep names as they are.
CREATE TABLE "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null);
CREATE TABLE "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);
CREATE TABLE "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);
CREATE TABLE "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);
CREATE TABLE "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);
CREATE INDEX "session_userId_idx" ON "session" ("userId");
CREATE INDEX "account_userId_idx" ON "account" ("userId");
CREATE INDEX "verification_identifier_idx" ON "verification" ("identifier");

-- Freeo tables. D1 has no row-level security: access rules live in src/server/api.ts.
-- Timestamps are ISO 8601 UTC text.
CREATE TABLE profiles (
  id TEXT PRIMARY KEY REFERENCES "user" ("id") ON DELETE CASCADE,
  name TEXT NOT NULL,
  locality TEXT,
  phone_private TEXT,
  is_admin INTEGER NOT NULL DEFAULT 0,
  items_passed_on INTEGER NOT NULL DEFAULT 0,
  items_received INTEGER NOT NULL DEFAULT 0,
  sms_notifications INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE items (
  id TEXT PRIMARY KEY,
  short_code TEXT NOT NULL UNIQUE,
  giver_id TEXT NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  condition TEXT NOT NULL CHECK (condition IN ('Like New', 'Good', 'Fair / Needs Minor Repair')),
  locality TEXT NOT NULL,
  pickup_window TEXT NOT NULL DEFAULT 'Flexible',
  pickup_instructions_private TEXT,
  images TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(images)),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'passed_on', 'hidden')),
  auto_hidden INTEGER NOT NULL DEFAULT 0,
  approved_request_id TEXT,
  given_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_items_status_created ON items (status, created_at DESC);
CREATE INDEX idx_items_giver ON items (giver_id);

CREATE TABLE requests (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES items (id) ON DELETE CASCADE,
  requester_id TEXT NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  note TEXT,
  requester_phone_private TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'waitlisted', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (item_id, requester_id)
);
CREATE INDEX idx_requests_requester_status ON requests (requester_id, status);

CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES items (id) ON DELETE CASCADE,
  reported_user_id TEXT REFERENCES profiles (id) ON DELETE SET NULL,
  reporter_id TEXT NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (item_id, reporter_id, reported_user_id)
);
CREATE INDEX idx_reports_status ON reports (status);

CREATE TABLE visits (
  id INTEGER PRIMARY KEY,
  page TEXT NOT NULL,
  item_id TEXT,
  user_id TEXT REFERENCES profiles (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_visits_created ON visits (created_at);

CREATE TABLE search_logs (
  id INTEGER PRIMARY KEY,
  query TEXT NOT NULL,
  results_count INTEGER NOT NULL DEFAULT 0,
  location TEXT NOT NULL DEFAULT 'All Locations',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE user_activity_days (
  user_id TEXT NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  activity_date TEXT NOT NULL,
  PRIMARY KEY (user_id, activity_date)
);

-- Every account gets a member profile in the same transaction.
CREATE TRIGGER create_profile_for_user AFTER INSERT ON "user"
BEGIN
  INSERT INTO profiles (id, name) VALUES (NEW.id, NEW.name);
END;

-- Given / Received counters change once, when an item is actually handed over.
CREATE TRIGGER count_handover AFTER UPDATE OF status ON items
WHEN NEW.status = 'passed_on' AND OLD.status <> 'passed_on'
BEGIN
  UPDATE profiles SET items_passed_on = items_passed_on + 1 WHERE id = NEW.giver_id;
  UPDATE profiles SET items_received = items_received + 1
    WHERE id = (SELECT requester_id FROM requests WHERE id = NEW.approved_request_id);
END;
