// Data access. Real data goes through the Cloudflare API; NEXT_PUBLIC_USE_MOCK=true swaps in a
// browser-only demo that keeps everything in localStorage.
import {
  DEMO_USERS,
  mockActivity,
  mockAdmin,
  mockAuth,
  mockItems,
  mockProfiles,
  mockReports,
  mockRequests,
  mockVisits,
} from './mockData';
import { apiAdmin, apiAuth, apiItems, apiProfiles, apiReports, apiRequests, apiVisits } from './apiData';
import type { AdminData } from '../types';

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

const demoAuth: typeof apiAuth = {
  getCurrentUser: async () => mockAuth.getCurrentUser(),
  // Demo accounts live only in this browser, so there is no password to check.
  signIn: async (email) => {
    const profile = mockProfiles.getAllProfiles().find((p) => p.email?.toLowerCase() === email.toLowerCase());
    if (!profile) throw new Error('User not found. Please register first.');
    mockAuth.setCurrentUser(profile.id);
  },
  signUp: async (name, email) => {
    const profile = mockProfiles.createProfile({
      id: crypto.randomUUID(),
      name,
      email: email.toLowerCase(),
      locality: null,
      phone_private: null,
      items_passed_on: 0,
      items_received: 0,
      is_admin: false,
      created_at: new Date().toISOString(),
    });
    mockAuth.setCurrentUser(profile.id);
  },
  signOut: async () => mockAuth.signOut(),
};

const demoProfiles: typeof apiProfiles = {
  getProfile: async (id) => mockProfiles.getProfile(id),
  updateProfile: async (id, updates) => mockProfiles.updateProfile(id, updates),
};

const demoItems: typeof apiItems = {
  getAll: async (filters) => mockItems.getAll(filters),
  getById: async (id) => mockItems.getById(id),
  getByGiverId: async (giverId) => mockItems.getByGiverId(giverId),
  create: async (data, userId) => mockItems.create(data, userId),
  delete: async (id) => mockItems.delete(id),
  passOn: async (id) => {
    const approved = mockRequests.getByItemId(id).find((request) => request.status === 'approved');
    const item = mockItems.getById(id);
    if (!approved || !item) throw new Error('Only reserved items can be marked as given');
    mockItems.updateStatus(item.id, 'passed_on', approved.id);
    mockProfiles.incrementPassedOn(item.giver_id);
    mockProfiles.incrementReceived(approved.requester_id);
  },
};

const demoRequests: typeof apiRequests = {
  getByItemId: async (itemId) => mockRequests.getByItemId(itemId),
  getByRequesterId: async (requesterId) => mockRequests.getByRequesterId(requesterId),
  countPendingByRequester: async (requesterId) => mockRequests.countPendingByRequester(requesterId),
  create: async (data, requesterId) => {
    const request = mockRequests.create(data, requesterId);
    if (!request) throw new Error('You have already requested this item.');
    return request;
  },
  delete: async (id) => mockRequests.delete(id),
  approveRequest: async (requestId, itemId) => mockRequests.approveRequest(requestId, itemId),
  cancelApproval: async (itemId) => mockRequests.cancelApproval(itemId),
};

const demoReports: typeof apiReports = {
  create: async (data, reporterId) => {
    mockReports.create(data, reporterId);
  },
};

const demoVisits: typeof apiVisits = {
  track: async (page, itemId, userId) => {
    mockVisits.track(page, itemId, userId);
    if (userId) mockActivity.trackDailyActivity(userId);
  },
};

const demoAdmin: typeof apiAdmin = {
  load: async (): Promise<AdminData> => {
    const items = mockItems.getAll({ includeAll: true });
    return {
      users: mockProfiles.getAllProfiles(),
      items,
      requests: items.flatMap((item) => mockRequests.getByItemId(item.id)),
      searchLogs: mockAdmin.getSearchLogs(),
      reports: mockAdmin.getAllReports(),
      visitStats: mockVisits.getStats(),
      dailyVisits: mockVisits.getDailyVisits(30),
      mostViewedItems: mockVisits.getMostViewedItems(10),
      pageBreakdown: mockVisits.getPageBreakdown(),
      retention: mockActivity.getRetentionMetrics(),
      topReturningUsers: mockActivity.getTopReturningUsers(10),
    };
  },
  hideReportedItem: async (reportId, itemId) => {
    mockAdmin.hideItem(itemId);
    mockAdmin.dismissReport(reportId);
  },
  dismissReport: async (reportId) => mockAdmin.dismissReport(reportId),
};

export const auth = USE_MOCK ? demoAuth : apiAuth;
export const profiles = USE_MOCK ? demoProfiles : apiProfiles;
export const items = USE_MOCK ? demoItems : apiItems;
export const requests = USE_MOCK ? demoRequests : apiRequests;
export const reports = USE_MOCK ? demoReports : apiReports;
export const visits = USE_MOCK ? demoVisits : apiVisits;
export const admin = USE_MOCK ? demoAdmin : apiAdmin;

/** Demo mode only: act as one of the sample members. */
export function switchDemoUser(userId: string): void {
  if (USE_MOCK) mockAuth.setCurrentUser(userId);
}

export { DEMO_USERS };
