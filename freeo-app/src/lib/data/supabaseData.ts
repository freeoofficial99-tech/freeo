// Supabase Data Service - Real database implementation
import { supabase } from '../supabase/client';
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

// ============================================
// AUTH SERVICE
// ============================================

export const supabaseAuth = {
  getCurrentUser: async (): Promise<string | null> => {
    // For now, read from localStorage since we're not using Supabase Auth sessions
    // TODO: Migrate to proper Supabase Auth with signUp/signIn
    if (typeof window !== 'undefined') {
      return localStorage.getItem('currentUserId');
    }
    return null;
  },

  setCurrentUser: (userId: string): void => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('currentUserId', userId);
    }
  },

  signOut: async (): Promise<void> => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('currentUserId');
    }
    await supabase.auth.signOut();
  },

  isAuthenticated: async (): Promise<boolean> => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem('currentUserId');
    }
    return false;
  },
};

// ============================================
// PROFILE SERVICE
// ============================================

export const supabaseProfiles = {
  getProfile: async (id: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
    return data;
  },

  getByPhone: async (phone: string): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('phone', phone)
      .single();

    if (error) return null;
    return data;
  },

  getAllProfiles: async (): Promise<Profile[]> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching profiles:', error);
      return [];
    }
    return data || [];
  },

  createProfile: async (profileData: Profile): Promise<Profile> => {
    const { data, error } = await supabase
      .from('profiles')
      .insert([{
        id: profileData.id,
        name: profileData.name,
        email: profileData.email,
        phone: profileData.phone,
        phone_private: profileData.phone_private,
        locality: profileData.locality,
        is_admin: profileData.is_admin || false,
        items_passed_on: 0,
        items_received: 0,
        sms_notifications: true,
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating profile:', error);
      console.error('Profile error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      });
      throw error;
    }
    return data;
  },

  updateProfile: async (id: string, updates: Partial<Profile>): Promise<Profile | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating profile:', error);
      return null;
    }
    return data;
  },

  incrementPassedOn: async (userId: string): Promise<void> => {
    await supabase.rpc('increment_passed_on', { user_id: userId });
  },

  incrementReceived: async (userId: string): Promise<void> => {
    await supabase.rpc('increment_received', { user_id: userId });
  },
};

// ============================================
// ITEMS SERVICE
// ============================================

export const supabaseItems = {
  getAll: async (filters?: {
    category?: string;
    search?: string;
    location?: string;
    userId?: string;
    includeAll?: boolean;
  }): Promise<Item[]> => {
    let query = supabase
      .from('items')
      .select(`
        *,
        giver:profiles!giver_id(*)
      `)
      .order('created_at', { ascending: false });

    // Filter by status unless includeAll
    if (!filters?.includeAll) {
      const hidePassedOn = process.env.NEXT_PUBLIC_HIDE_PASSED_ON_ITEMS || 'immediate';

      if (hidePassedOn === 'immediate') {
        // Hide passed_on items immediately (default behavior)
        query = query.in('status', ['available', 'reserved']);
      } else if (hidePassedOn === '24hours') {
        // Show passed_on items until 24 hours after given_at
        query = query.or(`status.in.(available,reserved),and(status.eq.passed_on,given_at.gt.${new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()})`);
      } else {
        // Default: immediate hiding
        query = query.in('status', ['available', 'reserved']);
      }
    }

    // Filter by category
    if (filters?.category && filters.category !== 'All Items') {
      query = query.eq('category', filters.category);
    }

    // Filter by user
    if (filters?.userId) {
      query = query.eq('giver_id', filters.userId);
    }

    // Search
    if (filters?.search) {
      query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }

    // Location filter
    if (filters?.location && filters.location !== 'All Locations') {
      query = query.ilike('locality', `%${filters.location}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching items:', error);
      console.error('Error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      });
      return [];
    }
    return data || [];
  },

  getById: async (id: string): Promise<Item | null> => {
    const { data, error } = await supabase
      .from('items')
      .select(`
        *,
        giver:profiles!giver_id(*)
      `)
      .or(`id.eq.${id},short_code.eq.${id}`)
      .single();

    if (error) {
      console.error('Error fetching item:', error);
      return null;
    }
    return data;
  },

  create: async (itemData: CreateItemData, userId: string): Promise<Item | null> => {
    const { data, error } = await supabase
      .from('items')
      .insert([{
        giver_id: userId,
        ...itemData,
      }])
      .select(`
        *,
        giver:profiles!giver_id(*)
      `)
      .single();

    if (error) {
      console.error('Error creating item:', error);
      return null;
    }
    return data;
  },

  updateStatus: async (
    id: string,
    status: ItemStatus,
    approvedRequestId?: string
  ): Promise<Item | null> => {
    const updates: any = { status };
    if (approvedRequestId) {
      updates.approved_request_id = approvedRequestId;
    }
    if (status === 'passed_on') {
      updates.given_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('items')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    console.log('🔍 Update result - data:', data);
    console.log('🔍 Update result - error:', error);
    console.log('🔍 Update result - error type:', typeof error);
    console.log('🔍 Update result - error JSON:', JSON.stringify(error));

    if (error) {
      console.error('Error updating item status:', error);
      console.error('Update error details:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      });
      return null;
    }

    // Counts are updated automatically by database trigger
    return data;
  },

  delete: async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('items')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting item:', error);
      return false;
    }
    return true;
  },
};

// ============================================
// REQUESTS SERVICE
// ============================================

export const supabaseRequests = {
  getByItemId: async (itemId: string): Promise<Request[]> => {
    const { data, error } = await supabase
      .from('requests')
      .select(`
        *,
        requester:profiles!requester_id(*)
      `)
      .eq('item_id', itemId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching requests:', error);
      return [];
    }
    return data || [];
  },

  getByRequesterId: async (requesterId: string): Promise<Request[]> => {
    const { data, error } = await supabase
      .from('requests')
      .select(`
        *,
        item:items!item_id(
          *,
          giver:profiles!giver_id(*)
        )
      `)
      .eq('requester_id', requesterId)
      .order('created_at', { ascending: false});

    if (error) {
      console.error('Error fetching user requests:', error);
      return [];
    }
    return data || [];
  },

  countPendingByRequester: async (requesterId: string): Promise<number> => {
    const { count, error } = await supabase
      .from('requests')
      .select('*', { count: 'exact', head: true })
      .eq('requester_id', requesterId)
      .eq('status', 'pending');

    if (error) {
      console.error('Error counting pending requests:', error);
      return 0;
    }
    return count || 0;
  },

  create: async (data: CreateRequestData, requesterId: string): Promise<Request | null> => {
    const { data: request, error } = await supabase
      .from('requests')
      .insert([{
        item_id: data.item_id,
        requester_id: requesterId,
        note: data.note,
        requester_phone_private: data.requester_phone_private,
        status: 'pending',
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating request:', error);
      return null;
    }
    return request;
  },

  updateStatus: async (id: string, status: RequestStatus): Promise<Request | null> => {
    const { data, error } = await supabase
      .from('requests')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating request status:', error);
      return null;
    }
    return data;
  },

  delete: async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('requests')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting request:', error);
      return false;
    }
    return true;
  },

  approveRequest: async (requestId: string, itemId: string): Promise<void> => {
    // Update request status to approved
    await supabase
      .from('requests')
      .update({ status: 'approved' })
      .eq('id', requestId);

    // Reject all other requests for this item
    await supabase
      .from('requests')
      .update({ status: 'rejected' })
      .eq('item_id', itemId)
      .neq('id', requestId);

    // Update item status to reserved
    await supabase
      .from('items')
      .update({
        status: 'reserved',
        approved_request_id: requestId,
      })
      .eq('id', itemId);
  },
};

// ============================================
// VISITS SERVICE
// ============================================

export const supabaseVisits = {
  track: async (pageType: string, pageId?: string, userId?: string): Promise<void> => {
    await supabase
      .from('visits')
      .insert([{
        user_id: userId || null,
        page_type: pageType,
        page_id: pageId || null,
      }]);
  },

  getStats: async (dateRange?: string): Promise<VisitStats> => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeekStart = new Date(today);
    thisWeekStart.setDate(today.getDate() - today.getDay());
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get total visits
    const { count: totalVisits } = await supabase
      .from('visits')
      .select('*', { count: 'exact', head: true });

    // Get today's visits
    const { count: todayVisits } = await supabase
      .from('visits')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', today.toISOString());

    // Get this week's visits
    const { count: thisWeekVisits } = await supabase
      .from('visits')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', thisWeekStart.toISOString());

    // Get this month's visits
    const { count: thisMonthVisits } = await supabase
      .from('visits')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', thisMonthStart.toISOString());

    // Get unique visitors
    const { data: uniqueUsers } = await supabase
      .from('visits')
      .select('user_id')
      .not('user_id', 'is', null);

    const uniqueVisitors = new Set(uniqueUsers?.map(v => v.user_id)).size;

    return {
      total_visits: totalVisits || 0,
      today: todayVisits || 0,
      this_week: thisWeekVisits || 0,
      this_month: thisMonthVisits || 0,
      unique_visitors: uniqueVisitors,
    };
  },

  getDailyVisits: async (days: number = 30): Promise<DailyVisits[]> => {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await supabase
      .from('visits')
      .select('created_at')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: true });

    if (error || !data) return [];

    // Group by date
    const grouped: { [date: string]: number } = {};
    data.forEach(visit => {
      const date = new Date(visit.created_at).toISOString().split('T')[0];
      grouped[date] = (grouped[date] || 0) + 1;
    });

    return Object.entries(grouped).map(([date, visits]) => ({ date, visits }));
  },

  getMostViewedItems: async (limit: number = 10): Promise<Array<{ item_id: string; views: number; item?: Item }>> => {
    const { data, error } = await supabase
      .from('visits')
      .select('page_id')
      .eq('page_type', 'item')
      .not('page_id', 'is', null);

    if (error || !data) return [];

    // Count occurrences
    const counts: { [key: string]: number } = {};
    data.forEach(visit => {
      if (visit.page_id) {
        counts[visit.page_id] = (counts[visit.page_id] || 0) + 1;
      }
    });

    // Sort and limit
    const sorted = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    return sorted.map(([item_id, views]) => ({ item_id, views }));
  },

  getPageBreakdown: async (): Promise<Array<{ page: string; visits: number }>> => {
    const { data, error } = await supabase
      .from('visits')
      .select('page_type');

    if (error || !data) return [];

    const counts: { [key: string]: number } = {};
    data.forEach(visit => {
      counts[visit.page_type] = (counts[visit.page_type] || 0) + 1;
    });

    return Object.entries(counts).map(([page, visits]) => ({ page, visits }));
  },
};

// ============================================
// ACTIVITY SERVICE (Retention)
// ============================================

export const supabaseActivity = {
  trackDailyActivity: async (userId: string): Promise<void> => {
    // Call the Supabase function we created
    await supabase.rpc('track_user_activity');
  },

  getRetentionMetrics: async (): Promise<RetentionMetrics> => {
    const { data, error } = await supabase
      .from('retention_metrics')
      .select('*')
      .single();

    if (error || !data) {
      return {
        total_users: 0,
        repeat_users: 0,
        repeat_user_rate: 0,
        repeat_givers: 0,
        repeat_requesters: 0,
      };
    }

    return data;
  },

  getTopReturningUsers: async (limit: number = 10): Promise<TopReturningUser[]> => {
    const { data, error } = await supabase
      .from('user_activity_summary')
      .select(`
        user_id,
        active_days_count,
        last_active_date,
        profile:profiles!user_id(name)
      `)
      .gte('active_days_count', 2)
      .order('active_days_count', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    // Get items and requests counts for each user
    const usersWithStats = await Promise.all(
      data.map(async (user: any) => {
        const [itemsCount, requestsCount] = await Promise.all([
          supabase.from('items').select('*', { count: 'exact', head: true }).eq('giver_id', user.user_id),
          supabase.from('requests').select('*', { count: 'exact', head: true }).eq('requester_id', user.user_id),
        ]);

        // Create name initial
        const name = user.profile?.name || 'Unknown';
        const nameParts = name.split(' ');
        const name_initial = nameParts.map((part: string) => part[0].toUpperCase() + '.').join(' ');

        return {
          user_id: user.user_id,
          name_initial,
          active_days_count: user.active_days_count,
          total_posts: itemsCount.count || 0,
          total_requests: requestsCount.count || 0,
          last_active_date: user.last_active_date,
        };
      })
    );

    return usersWithStats;
  },
};

// ============================================
// REPORTS SERVICE
// ============================================

export const supabaseReports = {
  create: async (data: CreateReportData, reporterId: string): Promise<Report | null> => {
    const { data: report, error } = await supabase
      .from('reports')
      .insert([{
        item_id: data.item_id,
        reporter_id: reporterId,
        reason: data.reason,
        details: data.details,
        status: 'pending',
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating report:', error);
      return null;
    }
    return report;
  },

  getAll: async (): Promise<Report[]> => {
    const { data, error } = await supabase
      .from('reports')
      .select(`
        *,
        item:items(*),
        reporter:profiles!reporter_id(*)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching reports:', error);
      return [];
    }
    return data || [];
  },

  updateStatus: async (id: string, status: string, resolvedBy?: string): Promise<Report | null> => {
    const updates: any = { status };
    if (status !== 'pending') {
      updates.resolved_at = new Date().toISOString();
      if (resolvedBy) {
        updates.resolved_by = resolvedBy;
      }
    }

    const { data, error } = await supabase
      .from('reports')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating report:', error);
      return null;
    }
    return data;
  },
};
