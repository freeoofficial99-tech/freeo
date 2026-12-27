// Data Service - Abstraction layer that switches between Supabase and Mock data
import type {
  Profile,
  Item,
  Request,
  Report,
  Visit,
  VisitStats,
  DailyVisits,
  RetentionMetrics,
  TopReturningUser,
  CreateItemData,
  CreateRequestData,
  CreateReportData,
  ItemStatus,
  RequestStatus,
} from '../types';

import {
  mockAuth,
  mockProfiles,
  mockItems,
  mockRequests,
  mockReports,
  mockVisits,
  mockActivity,
  DEMO_USERS,
} from './mockData';

import {
  supabaseAuth,
  supabaseProfiles,
  supabaseItems,
  supabaseRequests,
  supabaseVisits,
  supabaseActivity,
  supabaseReports,
} from './supabaseData';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

// Auth Service
export const auth = {
  getCurrentUser: async (): Promise<string | null> => {
    if (USE_MOCK) {
      return mockAuth.getCurrentUser();
    }
    return await supabaseAuth.getCurrentUser();
  },

  setCurrentUser: (userId: string): void => {
    // For now, we're using localStorage for both mock and Supabase mode
    // since we're not using Supabase Auth's session management yet
    if (typeof window !== 'undefined') {
      localStorage.setItem('currentUserId', userId);
    }
    if (USE_MOCK) {
      mockAuth.setCurrentUser(userId);
    }
  },

  signOut: async (): Promise<void> => {
    if (USE_MOCK) {
      mockAuth.signOut();
      return;
    }
    await supabaseAuth.signOut();
  },

  isAuthenticated: async (): Promise<boolean> => {
    if (USE_MOCK) {
      return mockAuth.isAuthenticated();
    }
    return await supabaseAuth.isAuthenticated();
  },
};

// Profile Service
export const profiles = {
  getById: async (id: string): Promise<Profile | null> => {
    if (USE_MOCK) {
      return mockProfiles.getById(id);
    }
    return await supabaseProfiles.getProfile(id);
  },

  getByEmail: async (email: string): Promise<Profile | null> => {
    if (USE_MOCK) {
      return mockProfiles.getByEmail(email);
    }
    // Supabase doesn't have email in profiles, only in auth
    return null;
  },

  getByPhone: async (phone: string): Promise<Profile | null> => {
    if (USE_MOCK) {
      return mockProfiles.getByPhone(phone);
    }
    return await supabaseProfiles.getByPhone(phone);
  },

  getProfile: async (id: string): Promise<Profile | null> => {
    if (USE_MOCK) {
      return mockProfiles.getProfile(id);
    }
    return await supabaseProfiles.getProfile(id);
  },

  getAllProfiles: async (): Promise<Profile[]> => {
    if (USE_MOCK) {
      return mockProfiles.getAllProfiles();
    }
    return await supabaseProfiles.getAllProfiles();
  },

  createProfile: async (profileData: Profile): Promise<Profile> => {
    if (USE_MOCK) {
      return mockProfiles.createProfile(profileData);
    }
    return await supabaseProfiles.createProfile(profileData);
  },

  update: async (id: string, updates: Partial<Profile>): Promise<Profile | null> => {
    if (USE_MOCK) {
      return mockProfiles.update(id, updates);
    }
    return await supabaseProfiles.updateProfile(id, updates);
  },

  updateProfile: async (id: string, updates: Partial<Profile>): Promise<Profile | null> => {
    if (USE_MOCK) {
      return mockProfiles.updateProfile(id, updates);
    }
    return await supabaseProfiles.updateProfile(id, updates);
  },

  incrementGiven: async (userId: string): Promise<void> => {
    if (USE_MOCK) {
      mockProfiles.incrementGiven(userId);
      return;
    }
    await supabaseProfiles.incrementPassedOn(userId);
  },

  incrementPassedOn: async (userId: string): Promise<void> => {
    if (USE_MOCK) {
      mockProfiles.incrementPassedOn(userId);
      return;
    }
    await supabaseProfiles.incrementPassedOn(userId);
  },

  incrementReceived: async (userId: string): Promise<void> => {
    if (USE_MOCK) {
      mockProfiles.incrementReceived(userId);
      return;
    }
    await supabaseProfiles.incrementReceived(userId);
  },
};

// Items Service
export const items = {
  getAll: async (filters?: {
    category?: string;
    search?: string;
    location?: string;
    userId?: string;
    includeAll?: boolean;
  }): Promise<Item[]> => {
    if (USE_MOCK) {
      return mockItems.getAll(filters);
    }
    return await supabaseItems.getAll(filters);
  },

  getById: async (id: string): Promise<Item | null> => {
    if (USE_MOCK) {
      return mockItems.getById(id);
    }
    return await supabaseItems.getById(id);
  },

  getByGiverId: async (giverId: string): Promise<Item[]> => {
    if (USE_MOCK) {
      return mockItems.getByGiverId(giverId);
    }
    return await supabaseItems.getAll({ userId: giverId, includeAll: true });
  },

  create: async (data: CreateItemData, userId: string): Promise<Item | null> => {
    if (USE_MOCK) {
      return mockItems.create(data, userId);
    }
    return await supabaseItems.create(data, userId);
  },

  incrementViews: async (id: string): Promise<void> => {
    if (USE_MOCK) {
      mockItems.incrementViews(id);
      return;
    }
    // Not tracking views in Supabase yet
  },

  markAsGiven: async (id: string, requestId: string): Promise<Item | null> => {
    if (USE_MOCK) {
      return mockItems.markAsGiven(id, requestId);
    }
    return await supabaseItems.updateStatus(id, 'given', requestId);
  },

  updateStatus: async (
    id: string,
    status: ItemStatus,
    approvedRequestId?: string
  ): Promise<Item | null> => {
    if (USE_MOCK) {
      return mockItems.updateStatus(id, status, approvedRequestId);
    }
    return await supabaseItems.updateStatus(id, status, approvedRequestId);
  },

  delete: async (id: string): Promise<boolean> => {
    if (USE_MOCK) {
      return mockItems.delete(id);
    }
    return await supabaseItems.delete(id);
  },
};

// Requests Service
export const requests = {
  getByItemId: async (itemId: string): Promise<Request[]> => {
    if (USE_MOCK) {
      return mockRequests.getByItemId(itemId);
    }
    return await supabaseRequests.getByItemId(itemId);
  },

  getByRequesterId: async (requesterId: string): Promise<Request[]> => {
    if (USE_MOCK) {
      return mockRequests.getByRequesterId(requesterId);
    }
    return await supabaseRequests.getByRequesterId(requesterId);
  },

  countByItemId: async (itemId: string): Promise<number> => {
    if (USE_MOCK) {
      return mockRequests.countByItemId(itemId);
    }
    const requests = await supabaseRequests.getByItemId(itemId);
    return requests.length;
  },

  countPendingByRequester: async (requesterId: string): Promise<number> => {
    if (USE_MOCK) {
      return mockRequests.countPendingByRequester(requesterId);
    }
    return await supabaseRequests.countPendingByRequester(requesterId);
  },

  create: async (data: CreateRequestData, requesterId: string): Promise<Request | null> => {
    if (USE_MOCK) {
      return mockRequests.create(data, requesterId);
    }
    return await supabaseRequests.create(data, requesterId);
  },

  updateStatus: async (id: string, status: RequestStatus): Promise<Request | null> => {
    if (USE_MOCK) {
      return mockRequests.updateStatus(id, status);
    }
    return await supabaseRequests.updateStatus(id, status);
  },

  delete: async (id: string): Promise<boolean> => {
    if (USE_MOCK) {
      return mockRequests.delete(id);
    }
    return await supabaseRequests.delete(id);
  },

  approveRequest: async (requestId: string, itemId: string): Promise<void> => {
    if (USE_MOCK) {
      mockRequests.approveRequest(requestId, itemId);
      return;
    }
    await supabaseRequests.approveRequest(requestId, itemId);
  },
};

// Reports Service
export const reports = {
  create: async (data: CreateReportData, reporterId: string): Promise<Report | null> => {
    if (USE_MOCK) {
      return mockReports.create(data, reporterId);
    }
    return await supabaseReports.create(data, reporterId);
  },

  getAll: async (): Promise<Report[]> => {
    if (USE_MOCK) {
      return mockReports.getAll();
    }
    return await supabaseReports.getAll();
  },

  updateStatus: async (id: string, status: string, resolvedBy?: string): Promise<Report | null> => {
    if (USE_MOCK) {
      return mockReports.updateStatus(id, status, resolvedBy);
    }
    return await supabaseReports.updateStatus(id, status, resolvedBy);
  },
};

// Visits Service
export const visits = {
  track: async (pageType: string, pageId?: string, userId?: string): Promise<void> => {
    if (USE_MOCK) {
      mockVisits.track(pageType, pageId, userId);
      return;
    }
    await supabaseVisits.track(pageType, pageId, userId);
  },

  getStats: async (dateRange?: string): Promise<VisitStats> => {
    if (USE_MOCK) {
      return mockVisits.getStats(dateRange);
    }
    return await supabaseVisits.getStats(dateRange);
  },

  getDailyVisits: async (days: number = 30): Promise<DailyVisits[]> => {
    if (USE_MOCK) {
      return mockVisits.getDailyVisits(days);
    }
    return await supabaseVisits.getDailyVisits(days);
  },

  getMostViewedItems: async (limit: number = 10): Promise<Array<{ item_id: string; views: number; item?: Item }>> => {
    if (USE_MOCK) {
      return mockVisits.getMostViewedItems(limit);
    }
    return await supabaseVisits.getMostViewedItems(limit);
  },

  getPageBreakdown: async (): Promise<Array<{ page: string; visits: number }>> => {
    if (USE_MOCK) {
      return mockVisits.getPageBreakdown();
    }
    return await supabaseVisits.getPageBreakdown();
  },
};

// Activity Service (Retention)
export const activity = {
  trackDailyActivity: async (userId: string): Promise<void> => {
    if (USE_MOCK) {
      mockActivity.trackDailyActivity(userId);
      return;
    }
    await supabaseActivity.trackDailyActivity(userId);
  },

  getRetentionMetrics: async (): Promise<RetentionMetrics> => {
    if (USE_MOCK) {
      return mockActivity.getRetentionMetrics();
    }
    return await supabaseActivity.getRetentionMetrics();
  },

  getTopReturningUsers: async (limit: number = 10): Promise<TopReturningUser[]> => {
    if (USE_MOCK) {
      return mockActivity.getTopReturningUsers(limit);
    }
    return await supabaseActivity.getTopReturningUsers(limit);
  },
};

// Export DEMO_USERS for convenience
export { DEMO_USERS };
