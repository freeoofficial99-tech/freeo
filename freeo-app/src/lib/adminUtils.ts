// Admin-specific types and utilities

export interface KPIData {
  totalUsers: number;
  usersDelta: number;
  activeListings: number;
  pendingRequests: number;
  completedHandovers: number;
  openReports: number;
}

export interface DailyActivity {
  date: string;
  newUsers: number;
  newListings: number;
  completedHandovers: number;
}

export interface CategoryStats {
  category: string;
  totalListings: number;
  totalRequests: number;
  completedHandovers: number;
  completionRate: number;
}

export interface SearchKeyword {
  keyword: string;
  searchCount: number;
  avgResults: number;
  zeroResults: boolean;
}

export interface LocationInsight {
  location: string;
  searchCount: number;
  listingCount: number;
}

export interface ReportedItem {
  id: string;
  itemId: string;
  itemTitle: string;
  reportedUserId: string;
  reportedUserName: string;
  reporterId: string;
  reporterName: string;
  reason: string;
  details: string;
  createdAt: string;
}

export interface ReciprocityAlert {
  userId: string;
  userName: string;
  itemsReceived: number;
  itemsPassedOn: number;
  riskScore: number;
}

export type DateRange = 'today' | '7days' | '30days' | 'all';

export function getDateRangeStart(range: DateRange): Date {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (range) {
    case 'today':
      return today;
    case '7days':
      return new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    case '30days':
      return new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    case 'all':
      return new Date(0); // Beginning of time
  }
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function calculateDelta(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}
