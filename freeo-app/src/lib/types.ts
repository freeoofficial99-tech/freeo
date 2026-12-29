// Freeo TypeScript Types

export type ItemStatus = 'available' | 'reserved' | 'passed_on' | 'hidden';
export type ItemCondition = 'Like New' | 'Good' | 'Fair / Needs Minor Repair';
export type RequestStatus = 'pending' | 'approved' | 'waitlisted' | 'cancelled';

export type Category =
  | 'All Items'
  | 'Furniture'
  | 'Electronics'
  | 'Books & Study'
  | 'Home & Kitchen'
  | 'Kids & Toys'
  | 'Clothes & Accessories'
  | 'Sports & Bicycles'
  | 'Other Household';

export interface Profile {
  id: string;
  name: string;
  email?: string | null; // Email for email/password auth
  locality: string | null;
  phone_private: string | null;
  items_passed_on: number;
  items_received: number;
  is_admin?: boolean;
  sms_notifications?: boolean; // SMS notification preference
  created_at: string;
}

export interface Item {
  id: string;
  short_code: string; // Short alphanumeric code for shareable URLs (e.g., 'xK9mP2')
  giver_id: string;
  title: string;
  description: string | null;
  category: string;
  condition: ItemCondition;
  locality: string;
  pickup_window: string | null;
  pickup_instructions_private: string | null;
  images: string[];
  status: ItemStatus;
  approved_request_id: string | null;
  given_at: string | null; // Timestamp when marked as given (for 24h archiving)
  created_at: string;
  giver?: Profile; // Joined data
}

export interface Request {
  id: string;
  item_id: string;
  requester_id: string;
  note: string | null;
  requester_phone_private: string | null;
  status: RequestStatus;
  created_at: string;
  requester?: Profile; // Joined data
  item?: Item; // Joined data
}

export interface Report {
  id: string;
  item_id: string | null;
  reported_user_id: string | null;
  reporter_id: string;
  reason: string;
  details: string | null;
  created_at: string;
}

export interface CreateItemData {
  title: string;
  description: string;
  category: string;
  condition: ItemCondition;
  locality: string;
  pickup_window: string;
  pickup_instructions_private: string;
  images: string[];
}

export interface CreateRequestData {
  item_id: string;
  note: string;
  requester_phone_private?: string;
}

export interface CreateReportData {
  item_id?: string;
  reported_user_id?: string;
  reason: string;
  details?: string;
}

// Visit tracking
export interface Visit {
  id: string;
  page: string; // e.g., 'home', 'item', 'profile', 'post'
  item_id?: string; // For item views
  user_id?: string; // If logged in
  referrer?: string;
  created_at: string; // ISO timestamp
}

export interface VisitStats {
  total_visits: number;
  today: number;
  this_week: number;
  this_month: number;
  unique_visitors?: number;
}

export interface DailyVisits {
  date: string; // YYYY-MM-DD
  visits: number;
}

// User Activity Tracking (Retention Metrics)
export interface UserActivityDay {
  user_id: string;
  activity_date: string; // YYYY-MM-DD
}

export interface RetentionMetrics {
  total_users: number;
  repeat_users: number; // Users active on 2+ days
  repeat_user_rate: number; // Percentage
  repeat_givers: number; // Users with 2+ posts
  repeat_requesters: number; // Users with 2+ requests
}

export interface TopReturningUser {
  user_id: string;
  name_initial: string; // e.g., "P. S." for privacy
  active_days_count: number;
  total_posts: number;
  total_requests: number;
  last_active_date: string; // YYYY-MM-DD
}

export interface SearchLog {
  query: string;
  resultsCount: number;
  timestamp: string;
  location: string;
}

export interface AdminReport extends Report {
  itemTitle: string;
  reporterName: string;
  reportedUserName: string | null;
  /** 0 when a giver reported someone who asked for the item, 1 for the listing itself. */
  aboutListing?: number;
}

/** Everything the admin dashboard shows, loaded in one call. */
export interface AdminData {
  users: Profile[];
  items: Item[];
  requests: Request[];
  searchLogs: SearchLog[];
  reports: AdminReport[];
  visitStats: VisitStats;
  dailyVisits: DailyVisits[];
  mostViewedItems: Array<{ item_id: string; views: number; item?: Item }>;
  pageBreakdown: Array<{ page: string; visits: number }>;
  retention: RetentionMetrics;
  topReturningUsers: TopReturningUser[];
}
