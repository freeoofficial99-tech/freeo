// Mock Data Service - Uses localStorage for demo/development
import type {
  Profile,
  Item,
  Request,
  Report,
  Visit,
  VisitStats,
  DailyVisits,
  CreateItemData,
  CreateRequestData,
  CreateReportData,
  ItemStatus,
  RequestStatus,
  UserActivityDay,
  RetentionMetrics,
  TopReturningUser,
  AdminReport,
  SearchLog,
} from '../types';
import { generateShortCode, isShortCode } from '../utils';

const STORAGE_KEYS = {
  PROFILES: 'freeo_profiles',
  ITEMS: 'freeo_items',
  REQUESTS: 'freeo_requests',
  REPORTS: 'freeo_reports',
  CURRENT_USER: 'freeo_current_user',
  SEARCH_LOGS: 'freeo_search_logs',
  VISITS: 'freeo_visits',
  ACTIVITY_DAYS: 'freeo_activity_days',
  LAST_ACTIVITY_LOG: 'freeo_last_activity_log', // Session cache
};

// Demo user IDs for quick switching
export const DEMO_USERS = {
  PRIYA: '11111111-1111-1111-1111-111111111111',
  RAHUL: '22222222-2222-2222-2222-222222222222',
  ANJALI: '33333333-3333-3333-3333-333333333333',
};

// Initialize mock data on first load
function initMockData() {
  if (typeof window === 'undefined') return;

  console.log('Running initMockData...');

  // Seed profiles
  const profiles: Profile[] = [
    {
      id: DEMO_USERS.PRIYA,
      name: 'Priya Sharma',
      locality: 'KR Puram, Bengaluru',
      phone_private: '+91 98765 43210',
      items_passed_on: 3,
      items_received: 2,
      is_admin: true, // Priya is the admin
      sms_notifications: true, // SMS enabled by default
      created_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(), // 90 days ago
    },
    {
      id: DEMO_USERS.RAHUL,
      name: 'Rahul Kumar',
      locality: 'Coimbatore',
      phone_private: '+91 98765 43211',
      items_passed_on: 1,
      items_received: 1,
      is_admin: false,
      sms_notifications: true, // SMS enabled by default
      created_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(), // 20 days ago
    },
    {
      id: DEMO_USERS.ANJALI,
      name: 'Anjali Reddy',
      locality: 'Whitefield, Bengaluru',
      phone_private: '+91 98765 43212',
      items_passed_on: 2,
      items_received: 0,
      is_admin: false,
      sms_notifications: true, // SMS enabled by default
      created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
    },
  ];

  // Seed some passed on items for analytics
  const completedItem1: Item = {
    id: 'completed-1',
    short_code: 'xK9mP2', // Short code for shareable URLs
    giver_id: DEMO_USERS.PRIYA,
    title: 'Microwave Oven',
    description: 'Working microwave, passed on last week',
    category: 'Electronics',
    condition: 'Good',
    locality: 'KR Puram, Bengaluru',
    pickup_window: 'Weekends',
    pickup_instructions_private: 'Ground floor',
    images: [],
    status: 'passed_on',
    approved_request_id: 'req-completed-1',
    given_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago - should be archived
    created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
  };

  const completedItem2: Item = {
    id: 'completed-2',
    short_code: 'bN5tQ8', // Short code for shareable URLs
    giver_id: DEMO_USERS.ANJALI,
    title: 'Study Chair',
    description: 'Wooden study chair, passed on 12 hours ago',
    category: 'Furniture',
    condition: 'Good',
    locality: 'Whitefield, Bengaluru',
    pickup_window: 'Flexible',
    pickup_instructions_private: 'Lobby',
    images: [],
    status: 'passed_on',
    approved_request_id: 'req-completed-2',
    given_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // 12 hours ago - should be visible (social proof)
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  };

  // Add some older items for "All Time" filter testing
  const oldItem1: Item = {
    id: 'old-item-1',
    short_code: 'cR7wL4', // Short code for shareable URLs
    giver_id: DEMO_USERS.RAHUL,
    title: 'Old Bookshelf (45 days ago)',
    description: 'Old item for testing date filters',
    category: 'Furniture',
    condition: 'Good',
    locality: 'Coimbatore',
    pickup_window: 'Weekends',
    pickup_instructions_private: 'Ground floor',
    images: [],
    status: 'passed_on',
    approved_request_id: 'req-old-1',
    given_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(), // 45 days ago - should be archived
    created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
  };

  const oldItem2: Item = {
    id: 'old-item-2',
    short_code: 'dF3hM9', // Short code for shareable URLs
    giver_id: DEMO_USERS.PRIYA,
    title: 'Old Lamp (60 days ago)',
    description: 'Old item for testing date filters',
    category: 'Home & Kitchen',
    condition: 'Good',
    locality: 'KR Puram, Bengaluru',
    pickup_window: 'Flexible',
    pickup_instructions_private: 'Lobby',
    images: [],
    status: 'passed_on',
    approved_request_id: 'req-old-2',
    given_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days ago - should be archived
    created_at: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
  };

  // Seed items
  const items: Item[] = [
    completedItem1,
    completedItem2,
    oldItem1,
    oldItem2,
    {
      id: 'a1111111-1111-1111-1111-111111111111',
      short_code: 'eJ2kX7', // Short code for shareable URLs
      giver_id: DEMO_USERS.PRIYA,
      title: 'Wooden Study Desk with Drawer',
      description:
        'Solid wood study desk in excellent condition. Perfect for students or home office. Dimensions: 120cm x 60cm. Has one large drawer for storage. No damage, just upgrading to a larger desk.',
      category: 'Furniture',
      condition: 'Like New',
      locality: 'KR Puram, Bengaluru',
      pickup_window: 'Weekends, 10 AM - 6 PM',
      pickup_instructions_private: 'Ground floor apartment, easy access. Building has security gate.',
      images: ['https://images.unsplash.com/photo-1530018607912-eff2daa1bac4?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a2222222-2222-2222-2222-222222222222',
      short_code: 'fH8pY1', // Short code for shareable URLs
      giver_id: DEMO_USERS.RAHUL,
      title: 'Preethi Mixer Grinder - 750W',
      description:
        'Barely used mixer grinder with 3 jars. Bought 1 year ago but moving abroad. All jars and blades included. Works perfectly.',
      category: 'Home & Kitchen',
      condition: 'Good',
      locality: 'RS Puram, Coimbatore',
      pickup_window: 'Evenings after 6 PM',
      pickup_instructions_private: 'Second floor, no lift. Please bring someone to help carry.',
      images: ['https://images.unsplash.com/photo-1585515320310-259814833e62?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a3333333-3333-3333-3333-333333333333',
      short_code: 'gM4vT5', // Short code for shareable URLs
      giver_id: DEMO_USERS.ANJALI,
      title: 'Engineering Textbooks - Set of 5',
      description:
        'Complete set of Computer Science engineering books: Data Structures, DBMS, Operating Systems, Computer Networks, and Software Engineering. Good condition with minor highlighting.',
      category: 'Books & Study',
      condition: 'Good',
      locality: 'Whitefield, Bengaluru',
      pickup_window: 'Flexible',
      pickup_instructions_private: 'Available at apartment lobby during evening hours.',
      images: ['https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a4444444-4444-4444-4444-444444444444',
      short_code: 'hP6nS3', // Short code for shareable URLs
      giver_id: DEMO_USERS.PRIYA,
      title: 'Kids Bicycle (6-9 years)',
      description:
        'Hero bicycle for kids, purple color with training wheels. My daughter has outgrown it. Some scratches but mechanically perfect.',
      category: 'Sports & Bicycles',
      condition: 'Fair / Needs Minor Repair',
      locality: 'KR Puram, Bengaluru',
      pickup_window: 'Weekends',
      pickup_instructions_private: 'Ground floor, can meet at building entrance.',
      images: ['https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a5555555-5555-5555-5555-555555555555',
      short_code: 'iQ9rW7', // Short code for shareable URLs
      giver_id: DEMO_USERS.RAHUL,
      title: '5-Tier Wooden Bookshelf',
      description:
        'Sturdy bookshelf, can hold lots of books or showpieces. 180cm height. You need to disassemble and transport yourself. I can help with disassembly.',
      category: 'Furniture',
      condition: 'Good',
      locality: 'Coimbatore',
      pickup_window: 'Weekends 9 AM - 12 PM',
      pickup_instructions_private: 'Third floor apartment. Tools provided for disassembly.',
      images: ['https://images.unsplash.com/photo-1594620302200-9a762244a156?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a6666666-6666-6666-6666-666666666666',
      short_code: 'jL2kZ1', // Short code for shareable URLs
      giver_id: DEMO_USERS.ANJALI,
      title: 'Modern Desk/Table Lamp',
      description: 'Sleek black table lamp with adjustable head. LED bulb included. Perfect working condition.',
      category: 'Home & Kitchen',
      condition: 'Like New',
      locality: 'Whitefield, Bengaluru',
      pickup_window: 'Evenings after 7 PM',
      pickup_instructions_private: 'Meet at apartment parking area.',
      images: ['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a7777777-7777-7777-7777-777777777777',
      giver_id: DEMO_USERS.PRIYA,
      short_code: 'kA5mB8', // Short code for shareable URLs
      title: 'Crompton Ceiling Fan - 48 inch',
      description:
        'White ceiling fan, 3 years old. Working perfectly, just redecorating with a different style. Buyer must arrange electrician for removal.',
      category: 'Electronics',
      condition: 'Good',
      locality: 'KR Puram, Bengaluru',
      pickup_window: 'Weekdays evenings',
      pickup_instructions_private: 'Need to coordinate with electrician for safe removal.',
      images: ['https://images.unsplash.com/photo-1555470100-1728256970aa?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a8888888-8888-8888-8888-888888888888',
      giver_id: DEMO_USERS.RAHUL,
      short_code: 'lD7cF4', // Short code for shareable URLs
      title: 'Board Games Bundle - 3 Games',
      description: 'Monopoly, Scrabble, and Uno. All pieces intact. Great for family game nights!',
      category: 'Kids & Toys',
      condition: 'Good',
      locality: 'Coimbatore',
      pickup_window: 'Flexible - Evenings preferred',
      pickup_instructions_private: 'Can meet at coffee shop or apartment entrance.',
      images: ['https://images.unsplash.com/photo-1632501641765-e568d28b0015?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 15 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a9999999-9999-9999-9999-999999999999',
      giver_id: DEMO_USERS.ANJALI,
      title: 'Ceramic Dinnerware Set for 4',
      short_code: 'mW3xH9', // Short code for shareable URLs
      description:
        'Beautiful white ceramic plates, bowls, and cups for 4 people. One small chip on a plate, rest are perfect.',
      category: 'Home & Kitchen',
      condition: 'Good',
      locality: 'Whitefield, Bengaluru',
      pickup_window: 'Weekends',
      pickup_instructions_private: 'Ground floor, easy pickup.',
      images: ['https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      giver_id: DEMO_USERS.PRIYA,
      title: 'Ergonomic Office Chair',
      short_code: 'nT8yK6', // Short code for shareable URLs
      description:
        'Black mesh office chair with lumbar support and adjustable height. Some wear on armrests but very comfortable for long hours.',
      category: 'Furniture',
      condition: 'Fair / Needs Minor Repair',
      locality: 'KR Puram, Bengaluru',
      pickup_window: 'Weekends',
      pickup_instructions_private: 'Elevator available, easy transport.',
      images: ['https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'abbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      short_code: '', // filled in by migrateToShortCodes()
      giver_id: DEMO_USERS.RAHUL,
      title: 'NCERT Textbooks - Class 10 Complete Set',
      description:
        'All subjects for Class 10 CBSE. Lightly used with some pencil marks. Perfect for the new academic year.',
      category: 'Books & Study',
      condition: 'Good',
      locality: 'Coimbatore',
      pickup_window: 'Flexible timing',
      pickup_instructions_private: 'Can deliver within 5km radius.',
      images: ['https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'acccccc-cccc-cccc-cccc-cccccccccccc',
      short_code: '', // filled in by migrateToShortCodes()
      giver_id: DEMO_USERS.ANJALI,
      title: 'Yoga Mat with 2 Blocks',
      description:
        'Purple yoga mat (6mm thick) with 2 foam blocks. Barely used, like new condition. Mat comes with carrying strap.',
      category: 'Sports & Bicycles',
      condition: 'Like New',
      locality: 'Whitefield, Bengaluru',
      pickup_window: 'Mornings before 10 AM or evenings',
      pickup_instructions_private: 'Available at apartment gym area.',
      images: ['https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
    },
    // Additional items for better location filtering demo
    {
      id: 'adddddd-dddd-dddd-dddd-dddddddddddd',
      short_code: '', // filled in by migrateToShortCodes()
      giver_id: DEMO_USERS.PRIYA,
      title: 'Samsung LED TV - 32 inch',
      description: 'Working LED TV with remote. Upgraded to a larger size. Perfect for bedroom or kitchen.',
      category: 'Electronics',
      condition: 'Good',
      locality: 'Andheri, Mumbai',
      pickup_window: 'Weekends',
      pickup_instructions_private: 'Third floor, elevator available.',
      images: ['https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'aeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
      short_code: '', // filled in by migrateToShortCodes()
      giver_id: DEMO_USERS.RAHUL,
      title: 'Plastic Storage Containers - Set of 10',
      description: 'Various sizes of food storage containers. All with lids. Great for kitchen organization.',
      category: 'Home & Kitchen',
      condition: 'Like New',
      locality: 'Dwarka, Delhi',
      pickup_window: 'Evenings',
      pickup_instructions_private: 'Ground floor house.',
      images: [],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'affffff-ffff-ffff-ffff-ffffffffffff',
      short_code: '', // filled in by migrateToShortCodes()
      giver_id: DEMO_USERS.ANJALI,
      title: 'Kids Study Table with Chair',
      description: 'Colorful kids study table and chair set. My son has outgrown it. Good condition.',
      category: 'Furniture',
      condition: 'Good',
      locality: 'Viman Nagar, Pune',
      pickup_window: 'Flexible',
      pickup_instructions_private: 'First floor, narrow staircase.',
      images: ['https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'agggggg-gggg-gggg-gggg-gggggggggggg',
      short_code: '', // filled in by migrateToShortCodes()
      giver_id: DEMO_USERS.PRIYA,
      title: 'Electric Kettle - 1.5L',
      description: 'Stainless steel electric kettle. Works perfectly. Boils water in 3-4 minutes.',
      category: 'Home & Kitchen',
      condition: 'Good',
      locality: 'T Nagar, Chennai',
      pickup_window: 'Weekends',
      pickup_instructions_private: 'Apartment complex, security gate entry.',
      images: ['https://images.unsplash.com/photo-1594213114663-d94db9b17125?w=800&h=600&fit=crop'],
      status: 'available',
      given_at: null,
      approved_request_id: null,
      created_at: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
    },
  ];

  localStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(profiles));
  localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items));
  localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify([]));

  // Seed search logs for analytics
  const searchLogs = [
    { query: 'desk', resultsCount: 2, timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(), location: 'Bengaluru' },
    { query: 'mixer', resultsCount: 1, timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(), location: 'Coimbatore' },
    { query: 'books', resultsCount: 2, timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), location: 'All Locations' },
    { query: 'bicycle', resultsCount: 1, timestamp: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(), location: 'Bengaluru' },
    { query: 'laptop', resultsCount: 0, timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), location: 'Mumbai' },
    { query: 'sofa', resultsCount: 0, timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), location: 'Delhi' },
    { query: 'chair', resultsCount: 2, timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), location: 'Bengaluru' },
    { query: 'bookshelf', resultsCount: 1, timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(), location: 'Coimbatore' },
    { query: 'mixer', resultsCount: 1, timestamp: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(), location: 'Chennai' },
    { query: 'textbooks', resultsCount: 2, timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), location: 'Bengaluru' },
  ];
  localStorage.setItem(STORAGE_KEYS.SEARCH_LOGS, JSON.stringify(searchLogs));

  // Set default user - REMOVED, users must sign in
  // localStorage.setItem(STORAGE_KEYS.CURRENT_USER, DEMO_USERS.PRIYA);

  console.log('Mock data initialized with', items.length, 'items');
}

// Get storage data with initialization
function getStorageData<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];

  // Always ensure initialization happens
  ensureInitialized();

  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

// Ensure data is initialized
function ensureInitialized() {
  if (typeof window === 'undefined') return;

  const items = localStorage.getItem(STORAGE_KEYS.ITEMS);
  if (!items || items === '[]' || items === 'null') {
    console.log('Initializing mock data...');
    initMockData();
  } else {
    // Migration: Add short_code to existing items that don't have it
    migrateToShortCodes();
  }
}

// Migration function to add short_code to existing items
function migrateToShortCodes() {
  if (typeof window === 'undefined') return;

  try {
    // Read directly from localStorage to avoid infinite loop
    const data = localStorage.getItem(STORAGE_KEYS.ITEMS);
    if (!data) return;

    const items: Item[] = JSON.parse(data);
    let updated = false;

    items.forEach(item => {
      if (!item.short_code) {
        // Generate unique short code
        let shortCode = generateShortCode();
        while (items.some(i => i.short_code === shortCode)) {
          shortCode = generateShortCode();
        }
        item.short_code = shortCode;
        updated = true;
      }
    });

    if (updated) {
      localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items));
      console.log('✅ Migrated items to include short codes');
    }
  } catch (error) {
    console.error('Migration error:', error);
  }
}

// Helper to set data in localStorage
function setStorageData<T>(key: string, data: T[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(data));
}

// Generate UUID
function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Auth Functions
export const mockAuth = {
  getCurrentUser: (): string | null => {
    if (typeof window === 'undefined') return null;
    ensureInitialized(); // Make sure data exists
    return localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  },

  setCurrentUser: (userId: string): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, userId);
  },

  signOut: (): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  },

  isAuthenticated: (): boolean => {
    if (typeof window === 'undefined') return false;
    const userId = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return userId !== null && userId !== '';
  },
};

// Profile Functions
export const mockProfiles = {
  getProfile: (id: string): Profile | null => {
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);
    return profiles.find((p) => p.id === id) || null;
  },

  getAllProfiles: (): Profile[] => {
    return getStorageData<Profile>(STORAGE_KEYS.PROFILES);
  },

  createProfile: (profileData: Profile): Profile => {
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);
    profiles.push(profileData);
    setStorageData(STORAGE_KEYS.PROFILES, profiles);
    return profileData;
  },

  updateProfile: (id: string, updates: Partial<Profile>): Profile | null => {
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);
    const index = profiles.findIndex((p) => p.id === id);
    if (index === -1) return null;

    profiles[index] = { ...profiles[index], ...updates };
    setStorageData(STORAGE_KEYS.PROFILES, profiles);
    return profiles[index];
  },

  incrementPassedOn: (userId: string): void => {
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);
    const index = profiles.findIndex((p) => p.id === userId);
    if (index !== -1) {
      profiles[index].items_passed_on += 1;
      setStorageData(STORAGE_KEYS.PROFILES, profiles);
    }
  },

  incrementReceived: (userId: string): void => {
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);
    const index = profiles.findIndex((p) => p.id === userId);
    if (index !== -1) {
      profiles[index].items_received += 1;
      setStorageData(STORAGE_KEYS.PROFILES, profiles);
    }
  },
};

// Item Functions
export const mockItems = {
  getAll: (filters?: {
    category?: string;
    search?: string;
    location?: string;
    userId?: string;
    includeAll?: boolean
  }): Item[] => {
    ensureInitialized(); // Make sure data exists
    let items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);

    console.log('📊 getAll called:', {
      totalInStorage: items.length,
      category: filters?.category,
      search: filters?.search,
      includeAll: filters?.includeAll
    });

    // Filter by status
    items = items.filter((item) => item.status !== 'hidden');

    console.log('After status filter:', items.length, 'items (excluding hidden)');

    // 24-hour archiving: Exclude given items older than 24 hours from public feed
    // (unless includeAll is true for profile/admin views)
    if (!filters?.includeAll) {
      const now = new Date();
      const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      items = items.filter((item) => {
        // Keep all non-given items
        if (item.status !== 'passed_on') return true;

        // Keep given items without given_at timestamp (backward compatibility)
        if (!item.given_at) return true;

        // Keep given items less than 24 hours old (social proof)
        const givenDate = new Date(item.given_at);
        return givenDate > twentyFourHoursAgo;
      });

      console.log('After 24h archive filter:', items.length, 'items');
    }

    // Filter by user (for profile view)
    if (filters?.userId) {
      items = items.filter((item) => item.giver_id === filters.userId);
      console.log('After userId filter:', items.length, 'items');
    }

    // Filter by category
    if (filters?.category && filters.category !== 'All Items') {
      items = items.filter((item) => item.category === filters.category);
      console.log('After category filter:', items.length, 'items');
    }

    // Filter by location
    if (filters?.location && filters.location !== 'All Locations') {
      items = items.filter((item) =>
        item.locality.toLowerCase().includes(filters.location!.toLowerCase())
      );
      console.log('After location filter:', items.length, 'items');
    }

    // Filter by search
    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(searchLower) ||
          item.description?.toLowerCase().includes(searchLower) ||
          item.category.toLowerCase().includes(searchLower)
      );
      console.log('After search filter:', items.length, 'items');
    }

    // Join with giver profile
    const result = items.map((item) => ({
      ...item,
      giver: profiles.find((p) => p.id === item.giver_id),
    }));

    console.log('✅ Returning', result.length, 'items');

    return result;
  },

  getById: (id: string): Item | null => {
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);

    // Support lookup by both ID and short_code
    const item = isShortCode(id)
      ? items.find((i) => i.short_code === id)
      : items.find((i) => i.id === id);

    if (!item) return null;

    return {
      ...item,
      giver: profiles.find((p) => p.id === item.giver_id),
    };
  },

  getByGiverId: (giverId: string): Item[] => {
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
    return items.filter((item) => item.giver_id === giverId && item.status !== 'hidden');
  },

  create: (data: CreateItemData, giverId: string): Item => {
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);

    // Generate unique short code
    let shortCode = generateShortCode();
    while (items.some(item => item.short_code === shortCode)) {
      shortCode = generateShortCode(); // Regenerate if collision
    }

    const newItem: Item = {
      id: generateId(),
      short_code: shortCode,
      giver_id: giverId,
      ...data,
      status: 'available',
      approved_request_id: null,
      given_at: null,
      created_at: new Date().toISOString(),
    };
    items.push(newItem);
    setStorageData(STORAGE_KEYS.ITEMS, items);

    console.log('✅ Item created and saved to localStorage:', {
      id: newItem.id,
      short_code: newItem.short_code,
      title: newItem.title,
      category: newItem.category,
      status: newItem.status,
      images: newItem.images.length,
      totalItems: items.length
    });

    return newItem;
  },

  update: (id: string, updates: Partial<Item>): Item | null => {
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
    const index = items.findIndex((i) => i.id === id);
    if (index === -1) return null;

    items[index] = { ...items[index], ...updates };
    setStorageData(STORAGE_KEYS.ITEMS, items);
    return items[index];
  },

  delete: (id: string): boolean => {
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
    const filtered = items.filter((i) => i.id !== id);
    if (filtered.length === items.length) return false;
    setStorageData(STORAGE_KEYS.ITEMS, filtered);
    return true;
  },

  updateStatus: (id: string, status: ItemStatus, approvedRequestId?: string | null): Item | null => {
    const updates: Partial<Item> = {
      status,
      approved_request_id: approvedRequestId
    };

    // Set given_at timestamp when marking as given/passed_on
    if (status === 'passed_on') {
      updates.given_at = new Date().toISOString();
    }

    return mockItems.update(id, updates);
  },
};

// Request Functions
export const mockRequests = {
  getByItemId: (itemId: string): Request[] => {
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);

    return requests
      .filter((r) => r.item_id === itemId)
      .map((request) => ({
        ...request,
        requester: profiles.find((p) => p.id === request.requester_id),
      }));
  },

  getByRequesterId: (requesterId: string): Request[] => {
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);

    return requests
      .filter((r) => r.requester_id === requesterId)
      .map((request) => ({
        ...request,
        item: items.find((i) => i.id === request.item_id),
      }))
      .map((request) => ({
        ...request,
        item: request.item
          ? {
              ...request.item,
              giver: profiles.find((p) => p.id === request.item!.giver_id),
            }
          : undefined,
      }));
  },

  countPendingByRequester: (requesterId: string): number => {
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);
    return requests.filter((r) => r.requester_id === requesterId && r.status === 'pending').length;
  },

  create: (data: CreateRequestData, requesterId: string): Request | null => {
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);

    // Check if request already exists
    const existing = requests.find((r) => r.item_id === data.item_id && r.requester_id === requesterId);
    if (existing) return null;

    const newRequest: Request = {
      id: generateId(),
      requester_id: requesterId,
      item_id: data.item_id,
      note: data.note || null,
      requester_phone_private: data.requester_phone_private || null,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    requests.push(newRequest);
    setStorageData(STORAGE_KEYS.REQUESTS, requests);
    return newRequest;
  },

  updateStatus: (id: string, status: RequestStatus): Request | null => {
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);
    const index = requests.findIndex((r) => r.id === id);
    if (index === -1) return null;

    requests[index] = { ...requests[index], status };
    setStorageData(STORAGE_KEYS.REQUESTS, requests);
    return requests[index];
  },

  delete: (id: string): boolean => {
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);
    const filtered = requests.filter((r) => r.id !== id);
    if (filtered.length === requests.length) return false;
    setStorageData(STORAGE_KEYS.REQUESTS, filtered);
    return true;
  },

  approveRequest: (requestId: string, itemId: string): void => {
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);

    // Update all requests for this item
    const updated = requests.map((r) => {
      if (r.item_id !== itemId) return r;
      if (r.id === requestId) return { ...r, status: 'approved' as RequestStatus };
      if (r.status === 'pending') return { ...r, status: 'waitlisted' as RequestStatus };
      return r;
    });

    setStorageData(STORAGE_KEYS.REQUESTS, updated);
    mockItems.updateStatus(itemId, 'reserved', requestId);
  },

  cancelApproval: (itemId: string): void => {
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);

    // Reset all requests for this item back to pending
    const updated = requests.map((r) => {
      if (r.item_id !== itemId) return r;
      if (r.status === 'approved' || r.status === 'waitlisted') {
        return { ...r, status: 'pending' as RequestStatus };
      }
      return r;
    });

    setStorageData(STORAGE_KEYS.REQUESTS, updated);
    mockItems.updateStatus(itemId, 'available', null);
  },
};

// Report Functions
export const mockReports = {
  create: (data: CreateReportData, reporterId: string): Report => {
    const reports = getStorageData<Report>(STORAGE_KEYS.REPORTS);
    const newReport: Report = {
      id: generateId(),
      reporter_id: reporterId,
      item_id: data.item_id || null,
      reported_user_id: data.reported_user_id || null,
      reason: data.reason,
      details: data.details || null,
      created_at: new Date().toISOString(),
    };
    reports.push(newReport);
    setStorageData(STORAGE_KEYS.REPORTS, reports);
    return newReport;
  },
};

// Admin / Analytics Functions
export const mockAdmin = {
  logSearch: (query: string, resultsCount: number, location: string = 'All Locations'): void => {
    if (typeof window === 'undefined') return;
    const logs = getStorageData<SearchLog>(STORAGE_KEYS.SEARCH_LOGS);
    logs.push({
      query: query.toLowerCase(),
      resultsCount,
      timestamp: new Date().toISOString(),
      location,
    });
    setStorageData(STORAGE_KEYS.SEARCH_LOGS, logs);
  },

  getSearchLogs: (): SearchLog[] => {
    return getStorageData<SearchLog>(STORAGE_KEYS.SEARCH_LOGS);
  },

  getAllReports: (): AdminReport[] => {
    const reports = getStorageData<Report>(STORAGE_KEYS.REPORTS);
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);

    return reports.map((report) => {
      const item = items.find((i) => i.id === report.item_id);
      const reporter = profiles.find((p) => p.id === report.reporter_id);
      const reportedUser = profiles.find((p) => p.id === report.reported_user_id);

      return {
        ...report,
        itemTitle: item?.title || 'Unknown Item',
        reporterName: reporter?.name || 'Unknown User',
        reportedUserName: reportedUser?.name || 'Unknown User',
      };
    });
  },

  hideItem: (itemId: string): void => {
    mockItems.update(itemId, { status: 'hidden' });
  },

  restoreItem: (itemId: string): void => {
    mockItems.update(itemId, { status: 'available' });
  },

  dismissReport: (reportId: string): void => {
    const reports = getStorageData<Report>(STORAGE_KEYS.REPORTS);
    const filtered = reports.filter((r) => r.id !== reportId);
    setStorageData(STORAGE_KEYS.REPORTS, filtered);
  },
};

// Visit Tracking Functions
export const mockVisits = {
  /**
   * Track a page visit
   */
  track: (page: string, itemId?: string, userId?: string): Visit => {
    const visits = getStorageData<Visit>(STORAGE_KEYS.VISITS);
    const newVisit: Visit = {
      id: generateId(),
      page,
      item_id: itemId,
      user_id: userId,
      referrer: typeof window !== 'undefined' ? document.referrer : undefined,
      created_at: new Date().toISOString(),
    };
    visits.push(newVisit);
    setStorageData(STORAGE_KEYS.VISITS, visits);
    console.log('📊 Visit tracked:', { page, itemId, userId });
    return newVisit;
  },

  /**
   * Get all visits (for admin)
   */
  getAll: (): Visit[] => {
    return getStorageData<Visit>(STORAGE_KEYS.VISITS);
  },

  /**
   * Get visit statistics
   */
  getStats: (): VisitStats => {
    const visits = getStorageData<Visit>(STORAGE_KEYS.VISITS);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    return {
      total_visits: visits.length,
      today: visits.filter(v => new Date(v.created_at) >= todayStart).length,
      this_week: visits.filter(v => new Date(v.created_at) >= weekStart).length,
      this_month: visits.filter(v => new Date(v.created_at) >= monthStart).length,
      unique_visitors: new Set(visits.filter(v => v.user_id).map(v => v.user_id)).size,
    };
  },

  /**
   * Get daily visit counts for the last N days
   */
  getDailyVisits: (days: number = 30): DailyVisits[] => {
    const visits = getStorageData<Visit>(STORAGE_KEYS.VISITS);
    const now = new Date();
    const result: DailyVisits[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);

      const dayVisits = visits.filter(v => {
        const visitDate = new Date(v.created_at);
        return visitDate >= date && visitDate < nextDate;
      });

      result.push({
        date: dateStr,
        visits: dayVisits.length,
      });
    }

    return result;
  },

  /**
   * Get most viewed items
   */
  getMostViewedItems: (limit: number = 10): Array<{ item_id: string; views: number; item?: Item }> => {
    const visits = getStorageData<Visit>(STORAGE_KEYS.VISITS);
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);

    // Count views per item
    const itemViews = visits
      .filter(v => v.page === 'item' && v.item_id)
      .reduce((acc, v) => {
        const id = v.item_id!;
        acc[id] = (acc[id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    // Convert to array and sort
    return Object.entries(itemViews)
      .map(([item_id, views]) => ({
        item_id,
        views,
        item: items.find(i => i.id === item_id),
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, limit);
  },

  /**
   * Get page view breakdown
   */
  getPageBreakdown: (): Array<{ page: string; visits: number }> => {
    const visits = getStorageData<Visit>(STORAGE_KEYS.VISITS);

    const pageViews = visits.reduce((acc, v) => {
      acc[v.page] = (acc[v.page] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(pageViews)
      .map(([page, visits]) => ({ page, visits }))
      .sort((a, b) => b.visits - a.visits);
  },

  /**
   * Clear all visit data (for testing)
   */
  clear: (): void => {
    setStorageData(STORAGE_KEYS.VISITS, []);
  },
};

// User Activity Tracking Service (for retention metrics)
export const mockActivity = {
  /**
   * Track user activity for today (non-blocking, once per day)
   */
  trackDailyActivity: (userId: string): void => {
    if (typeof window === 'undefined' || !userId) return;

    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    // Check session cache to avoid duplicate writes
    const lastLogged = sessionStorage.getItem(STORAGE_KEYS.LAST_ACTIVITY_LOG);
    if (lastLogged === `${userId}:${today}`) {
      return; // Already logged today in this session
    }

    try {
      const activities = getStorageData<UserActivityDay>(STORAGE_KEYS.ACTIVITY_DAYS);

      // Check if already tracked today
      const exists = activities.some(
        a => a.user_id === userId && a.activity_date === today
      );

      if (!exists) {
        activities.push({
          user_id: userId,
          activity_date: today,
        });
        setStorageData(STORAGE_KEYS.ACTIVITY_DAYS, activities);
      }

      // Cache in session to avoid duplicate writes
      sessionStorage.setItem(STORAGE_KEYS.LAST_ACTIVITY_LOG, `${userId}:${today}`);
    } catch (error) {
      console.error('Failed to track activity:', error);
      // Fail silently - don't block UI
    }
  },

  /**
   * Get retention metrics
   */
  getRetentionMetrics: (): RetentionMetrics => {
    const activities = getStorageData<UserActivityDay>(STORAGE_KEYS.ACTIVITY_DAYS);
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);

    // Count users with 2+ activity days
    const userActivityCounts: Record<string, number> = {};
    activities.forEach(a => {
      userActivityCounts[a.user_id] = (userActivityCounts[a.user_id] || 0) + 1;
    });

    const repeat_users = Object.values(userActivityCounts).filter((count: number) => count >= 2).length;
    const total_users = profiles.length;
    const repeat_user_rate = total_users > 0 ? (repeat_users / total_users) * 100 : 0;

    // Count users with 2+ posts
    const userPostCounts: Record<string, number> = {};
    items.forEach(item => {
      userPostCounts[item.giver_id] = (userPostCounts[item.giver_id] || 0) + 1;
    });
    const repeat_givers = Object.values(userPostCounts).filter((count: number) => count >= 2).length;

    // Count users with 2+ requests
    const userRequestCounts: Record<string, number> = {};
    requests.forEach(req => {
      userRequestCounts[req.requester_id] = (userRequestCounts[req.requester_id] || 0) + 1;
    });
    const repeat_requesters = Object.values(userRequestCounts).filter((count: number) => count >= 2).length;

    return {
      total_users,
      repeat_users,
      repeat_user_rate: Math.round(repeat_user_rate * 10) / 10, // 1 decimal
      repeat_givers,
      repeat_requesters,
    };
  },

  /**
   * Get top returning users
   */
  getTopReturningUsers: (limit: number = 10): TopReturningUser[] => {
    const activities = getStorageData<UserActivityDay>(STORAGE_KEYS.ACTIVITY_DAYS);
    const profiles = getStorageData<Profile>(STORAGE_KEYS.PROFILES);
    const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
    const requests = getStorageData<Request>(STORAGE_KEYS.REQUESTS);

    // Group activities by user
    const userActivities: Record<string, string[]> = {};
    activities.forEach(a => {
      if (!userActivities[a.user_id]) userActivities[a.user_id] = [];
      userActivities[a.user_id].push(a.activity_date);
    });

    // Build top users list
    const topUsers: TopReturningUser[] = Object.entries(userActivities)
      .map(([user_id, dates]) => {
        const profile = profiles.find(p => p.id === user_id);
        if (!profile) return null;

        // Get name initial (e.g., "P. S.")
        const nameParts = profile.name.split(' ');
        const name_initial = nameParts
          .map(part => part[0].toUpperCase() + '.')
          .join(' ');

        // Count posts and requests
        const total_posts = items.filter(i => i.giver_id === user_id).length;
        const total_requests = requests.filter(r => r.requester_id === user_id).length;

        // Last active date
        const sortedDates = dates.sort();
        const last_active_date = sortedDates[sortedDates.length - 1];

        return {
          user_id,
          name_initial,
          active_days_count: dates.length,
          total_posts,
          total_requests,
          last_active_date,
        };
      })
      .filter((u): u is TopReturningUser => u !== null)
      .sort((a, b) => b.active_days_count - a.active_days_count)
      .slice(0, limit);

    return topUsers;
  },
};

// Seed demo activity data
function seedDemoActivityDays() {
  if (typeof window === 'undefined') return;

  const existing = getStorageData<UserActivityDay>(STORAGE_KEYS.ACTIVITY_DAYS);
  if (existing.length > 0) return; // Already seeded

  const activities: UserActivityDay[] = [];
  const now = new Date();
  const users = [DEMO_USERS.PRIYA, DEMO_USERS.RAHUL, DEMO_USERS.ANJALI];

  users.forEach(userId => {
    // Generate realistic activity patterns
    const activityDays = userId === DEMO_USERS.PRIYA ? 15 : userId === DEMO_USERS.RAHUL ? 8 : 12;

    for (let i = 0; i < activityDays; i++) {
      // Random day in the past 30 days (more recent = more likely)
      const daysAgo = Math.floor(Math.pow(Math.random(), 2) * 30); // Weighted toward recent
      const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      const activity_date = date.toISOString().split('T')[0];

      // Avoid duplicates
      if (!activities.some(a => a.user_id === userId && a.activity_date === activity_date)) {
        activities.push({ user_id: userId, activity_date });
      }
    }
  });

  setStorageData(STORAGE_KEYS.ACTIVITY_DAYS, activities);
  console.log(`📅 Seeded ${activities.length} activity days for retention metrics`);
}


// Seed some demo visit data
function seedDemoVisits() {
  if (typeof window === 'undefined') return;

  const existing = getStorageData<Visit>(STORAGE_KEYS.VISITS);
  if (existing.length > 0) return; // Already seeded

  const visits: Visit[] = [];
  const items = getStorageData<Item>(STORAGE_KEYS.ITEMS);
  const now = new Date();

  // Generate visits over the last 30 days
  for (let day = 29; day >= 0; day--) {
    const date = new Date(now.getTime() - day * 24 * 60 * 60 * 1000);

    // Random number of visits per day (10-50)
    const dailyVisits = Math.floor(Math.random() * 40) + 10;

    for (let i = 0; i < dailyVisits; i++) {
      const hour = Math.floor(Math.random() * 24);
      const minute = Math.floor(Math.random() * 60);
      const visitDate = new Date(date);
      visitDate.setHours(hour, minute, 0, 0);

      // Random page
      const pages = ['home', 'home', 'home', 'item', 'item', 'profile', 'post', 'auth'];
      const page = pages[Math.floor(Math.random() * pages.length)];

      visits.push({
        id: generateId(),
        page,
        item_id: page === 'item' && items.length > 0
          ? items[Math.floor(Math.random() * Math.min(items.length, 10))].id
          : undefined,
        user_id: Math.random() > 0.5 ? DEMO_USERS.PRIYA : undefined,
        created_at: visitDate.toISOString(),
      });
    }
  }

  setStorageData(STORAGE_KEYS.VISITS, visits);
  console.log(`📊 Seeded ${visits.length} demo visits`);
}

// Call seed function during init
if (typeof window !== 'undefined') {
  setTimeout(() => {
    seedDemoVisits();
    seedDemoActivityDays();
  }, 100);
}

// Remove the auto-init at module load - we'll do it on demand
// if (typeof window !== 'undefined') {
//   initMockData();
// }
