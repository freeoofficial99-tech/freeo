'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth, profiles, items as itemsService, requests as requestsService, visits, activity } from '@/lib/data';
import { mockAdmin } from '@/lib/data/mockData';
import { Profile, Item, Request, VisitStats, DailyVisits, RetentionMetrics, TopReturningUser } from '@/lib/types';
import {
  Users,
  Package,
  Clock,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Search,
  MapPin,
  Download,
  Eye,
  EyeOff,
  X,
  BarChart3,
  Activity,
  Repeat,
  UserCheck,
} from 'lucide-react';
import type { DateRange } from '@/lib/adminUtils';
import { getDateRangeStart, formatDate } from '@/lib/adminUtils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';

type TabType = 'overview' | 'transactions' | 'search' | 'moderation' | 'visits' | 'retention';

export default function AdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [dateRange, setDateRange] = useState<DateRange>('30days');

  // Data states
  const [allUsers, setAllUsers] = useState<Profile[]>([]);
  const [allItems, setAllItems] = useState<Item[]>([]);
  const [allRequests, setAllRequests] = useState<Request[]>([]);
  const [searchLogs, setSearchLogs] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);

  // Visit tracking states
  const [visitStats, setVisitStats] = useState<VisitStats | null>(null);
  const [dailyVisits, setDailyVisits] = useState<DailyVisits[]>([]);
  const [mostViewedItems, setMostViewedItems] = useState<Array<{ item_id: string; views: number; item?: Item }>>([]);
  const [pageBreakdown, setPageBreakdown] = useState<Array<{ page: string; visits: number }>>([]);

  // Retention metrics states
  const [retentionMetrics, setRetentionMetrics] = useState<RetentionMetrics | null>(null);
  const [topReturningUsers, setTopReturningUsers] = useState<TopReturningUser[]>([]);

  useEffect(() => {
    // Check authentication and admin status
    const checkAuth = async () => {
      const userId = await auth.getCurrentUser();
      if (!userId) {
        router.push('/auth');
        return;
      }

      const profile = await profiles.getProfile(userId);
      if (!profile?.is_admin) {
        alert('Access denied. Admin privileges required.');
        router.push('/');
        return;
      }

      setCurrentUser(profile);
      await loadData();
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  const loadData = async () => {
    // Load all data for admin analytics
    const users = await profiles.getAllProfiles();
    setAllUsers(users);

    const items = await itemsService.getAll({ includeAll: true });
    setAllItems(items);

    // Get all requests
    const allRequests: Request[] = [];
    for (const item of items) {
      const itemRequests = await requestsService.getByItemId(item.id);
      allRequests.push(...itemRequests);
    }
    setAllRequests(allRequests);

    setSearchLogs(mockAdmin.getSearchLogs());
    setReports(mockAdmin.getAllReports());

    // Load visit data
    const stats = await visits.getStats();
    setVisitStats(stats);

    const daily = await visits.getDailyVisits(30);
    setDailyVisits(daily);

    const topItems = await visits.getMostViewedItems(10);
    setMostViewedItems(topItems);

    const pages = await visits.getPageBreakdown();
    setPageBreakdown(pages);

    // Load retention metrics
    const retention = await activity.getRetentionMetrics();
    setRetentionMetrics(retention);

    const topUsers = await activity.getTopReturningUsers(10);
    setTopReturningUsers(topUsers);
  };

  // Filter data by date range
  const getFilteredData = () => {
    const startDate = getDateRangeStart(dateRange);

    const filteredUsers = allUsers.filter(u => new Date(u.created_at) >= startDate);
    const filteredItems = allItems.filter(i => new Date(i.created_at) >= startDate);
    const filteredRequests = allRequests.filter(r => new Date(r.created_at) >= startDate);

    return { filteredUsers, filteredItems, filteredRequests };
  };

  const { filteredUsers, filteredItems, filteredRequests } = getFilteredData();

  // Calculate KPIs (using filtered data)
  const kpis = {
    totalUsers: allUsers.length,
    newUsers: filteredUsers.length,
    activeListings: filteredItems.filter(i => i.status === 'available').length,
    pendingRequests: filteredRequests.filter(r => r.status === 'pending').length,
    completedHandovers: filteredItems.filter(i => i.status === 'passed_on').length,
    openReports: reports.length,
  };

  // Calculate category stats (using filtered data)
  const categoryStats = Array.from(new Set(filteredItems.map(i => i.category))).map(category => {
    const categoryItems = filteredItems.filter(i => i.category === category);
    const categoryRequests = filteredRequests.filter(r => {
      const item = filteredItems.find(i => i.id === r.item_id);
      return item?.category === category;
    });
    const completed = categoryItems.filter(i => i.status === 'passed_on').length;
    const total = categoryItems.length;

    return {
      category,
      totalListings: total,
      totalRequests: categoryRequests.length,
      completedHandovers: completed,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });

  // Calculate daily activity (using filtered data within last 7 days)
  const dailyActivity = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const dateStr = date.toISOString().split('T')[0];

    return {
      date: formatDate(date).split(',')[0], // Short date
      newUsers: filteredUsers.filter(u => u.created_at.startsWith(dateStr)).length,
      newListings: filteredItems.filter(i => i.created_at.startsWith(dateStr)).length,
      completedHandovers: filteredItems.filter(i =>
        i.status === 'passed_on' && i.created_at.startsWith(dateStr)
      ).length,
    };
  });

  // Search insights
  const searchKeywords = searchLogs.reduce((acc, log) => {
    if (!acc[log.query]) {
      acc[log.query] = { count: 0, totalResults: 0, zeroResults: 0 };
    }
    acc[log.query].count++;
    acc[log.query].totalResults += log.resultsCount;
    if (log.resultsCount === 0) acc[log.query].zeroResults++;
    return acc;
  }, {} as Record<string, any>);

  const topSearches = Object.entries(searchKeywords)
    .map(([keyword, data]: [string, any]) => ({
      keyword,
      searchCount: data.count as number,
      avgResults: Math.round(data.totalResults / data.count),
      zeroResults: data.zeroResults > 0,
    }))
    .sort((a, b) => b.searchCount - a.searchCount);

  const locationInsights = searchLogs.reduce((acc, log) => {
    if (!acc[log.location]) {
      acc[log.location] = 0;
    }
    acc[log.location]++;
    return acc;
  }, {} as Record<string, number>);

  const topLocations = Object.entries(locationInsights)
    .map(([location, count]) => ({
      location,
      searchCount: count as number,
      listingCount: allItems.filter(i => i.locality.includes(location)).length,
    }))
    .sort((a, b) => b.searchCount - a.searchCount);

  // Reciprocity watchlist
  const watchlist = allUsers
    .filter(u => u.items_received >= 5 && u.items_passed_on === 0)
    .map(u => ({
      userId: u.id,
      userName: u.name,
      itemsReceived: u.items_received,
      itemsPassedOn: u.items_passed_on,
      riskScore: u.items_received - u.items_passed_on,
    }))
    .sort((a, b) => b.riskScore - a.riskScore);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading admin dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] py-6">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-[#2C302E] mb-2">Admin Dashboard</h1>
          <p className="text-[#6B726E]">Platform analytics and moderation tools</p>
        </div>

        {/* Date Range Filter */}
        <div className="bg-white rounded-lg shadow-sm border border-[#E5E7EB] p-4 mb-6">
          <div className="flex gap-2">
            {(['today', '7days', '30days', 'all'] as DateRange[]).map((range) => (
              <button
                key={range}
                onClick={() => setDateRange(range)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  dateRange === range
                    ? 'bg-[#4F6D5E] text-white'
                    : 'bg-gray-100 text-[#2C302E] hover:bg-gray-200'
                }`}
              >
                {range === 'today' && 'Today'}
                {range === '7days' && 'Last 7 Days'}
                {range === '30days' && 'Last 30 Days'}
                {range === 'all' && 'All Time'}
              </button>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm border border-[#E5E7EB] mb-6">
          <div className="flex border-b border-[#E5E7EB] overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview & Trends', icon: BarChart3 },
              { id: 'visits', label: 'Visits', icon: Activity },
              { id: 'retention', label: 'Retention', icon: Repeat },
              { id: 'transactions', label: 'Transactions', icon: Package },
              { id: 'search', label: 'Search Insights', icon: Search },
              { id: 'moderation', label: 'Moderation', icon: AlertTriangle },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'text-[#4F6D5E] border-b-2 border-[#4F6D5E]'
                    : 'text-[#6B726E] hover:text-[#2C302E]'
                }`}
              >
                <tab.icon size={20} />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  <KPICard
                    icon={Users}
                    label="Total Users"
                    value={kpis.totalUsers}
                    delta={`+${kpis.newUsers} new`}
                    color="blue"
                  />
                  <KPICard
                    icon={Package}
                    label="Active Listings"
                    value={kpis.activeListings}
                    color="green"
                  />
                  <KPICard
                    icon={Clock}
                    label="Pending Requests"
                    value={kpis.pendingRequests}
                    color="yellow"
                  />
                  <KPICard
                    icon={CheckCircle}
                    label="Completed"
                    value={kpis.completedHandovers}
                    color="green"
                  />
                  <KPICard
                    icon={AlertTriangle}
                    label="Open Reports"
                    value={kpis.openReports}
                    color="red"
                  />
                  <KPICard
                    icon={TrendingUp}
                    label="Total Items"
                    value={allItems.length}
                    color="purple"
                  />
                </div>

                {/* Daily Activity Chart */}
                <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                  <h3 className="text-lg font-semibold text-[#2C302E] mb-4">Daily Activity (Last 7 Days)</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={dailyActivity}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="newUsers" stroke="#4F6D5E" name="New Users" />
                      <Line type="monotone" dataKey="newListings" stroke="#C9A98D" name="New Listings" />
                      <Line type="monotone" dataKey="completedHandovers" stroke="#10b981" name="Completed" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Category Breakdown */}
                <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                  <h3 className="text-lg font-semibold text-[#2C302E] mb-4">Category Breakdown</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-[#FAF9F6]">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-[#2C302E]">Category</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-[#2C302E]">Total Listings</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-[#2C302E]">Total Requests</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-[#2C302E]">Completed</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-[#2C302E]">Completion Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E7EB]">
                        {categoryStats.map((stat) => (
                          <tr key={stat.category} className="hover:bg-[#FAF9F6]">
                            <td className="px-4 py-3 text-sm text-[#2C302E]">{stat.category}</td>
                            <td className="px-4 py-3 text-sm text-right text-[#2C302E]">{stat.totalListings}</td>
                            <td className="px-4 py-3 text-sm text-right text-[#2C302E]">{stat.totalRequests}</td>
                            <td className="px-4 py-3 text-sm text-right text-[#2C302E]">{stat.completedHandovers}</td>
                            <td className="px-4 py-3 text-sm text-right">
                              <span className={`font-medium ${
                                stat.completionRate >= 50 ? 'text-green-600' : 'text-yellow-600'
                              }`}>
                                {stat.completionRate}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Visits Tab */}
            {activeTab === 'visits' && (
              <div className="space-y-6">
                {/* Visit Stats Cards */}
                {visitStats && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <KPICard
                      icon={Activity}
                      label="Total Visits"
                      value={visitStats.total_visits}
                      color="blue"
                    />
                    <KPICard
                      icon={Eye}
                      label="Today"
                      value={visitStats.today}
                      color="green"
                    />
                    <KPICard
                      icon={TrendingUp}
                      label="This Week"
                      value={visitStats.this_week}
                      color="purple"
                    />
                    <KPICard
                      icon={BarChart3}
                      label="This Month"
                      value={visitStats.this_month}
                      color="yellow"
                    />
                    <KPICard
                      icon={Users}
                      label="Unique Visitors"
                      value={visitStats.unique_visitors || 0}
                      color="red"
                    />
                  </div>
                )}

                {/* Daily Visits Chart */}
                <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                  <h3 className="text-lg font-semibold text-[#2C302E] mb-4">Daily Visits (Last 30 Days)</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={dailyVisits}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(date) => {
                          const d = new Date(date);
                          return `${d.getMonth() + 1}/${d.getDate()}`;
                        }}
                      />
                      <YAxis />
                      <Tooltip
                        labelFormatter={(date) => {
                          if (!date) return '';
                          return new Date(date as string).toLocaleDateString();
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="visits"
                        stroke="#4F6D5E"
                        strokeWidth={2}
                        dot={{ fill: '#4F6D5E', r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Most Viewed Items */}
                  <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                    <h3 className="text-lg font-semibold text-[#2C302E] mb-4">Most Viewed Items</h3>
                    <div className="space-y-3">
                      {mostViewedItems.length === 0 ? (
                        <p className="text-[#6B726E] text-center py-8">No item views yet</p>
                      ) : (
                        mostViewedItems.map((item, index) => (
                          <div key={item.item_id} className="flex items-center justify-between py-2 border-b border-[#E5E7EB] last:border-0">
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-semibold text-[#6B726E] w-6">
                                #{index + 1}
                              </span>
                              <div>
                                <p className="font-medium text-[#2C302E]">
                                  {item.item?.title || 'Unknown Item'}
                                </p>
                                <p className="text-sm text-[#6B726E]">
                                  {item.item?.category || 'Unknown'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 text-[#4F6D5E]">
                              <Eye size={16} />
                              <span className="font-semibold">{item.views}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Page Breakdown */}
                  <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                    <h3 className="text-lg font-semibold text-[#2C302E] mb-4">Page Views Breakdown</h3>
                    <div className="space-y-3">
                      {pageBreakdown.length === 0 ? (
                        <p className="text-[#6B726E] text-center py-8">No page views yet</p>
                      ) : (
                        pageBreakdown.map((page) => {
                          const total = pageBreakdown.reduce((sum, p) => sum + p.visits, 0);
                          const percentage = total > 0 ? Math.round((page.visits / total) * 100) : 0;

                          return (
                            <div key={page.page} className="space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-[#2C302E] capitalize">
                                  {page.page === 'home' ? '🏠 Home' : ''}
                                  {page.page === 'item' ? '📦 Item Details' : ''}
                                  {page.page === 'profile' ? '👤 Profile' : ''}
                                  {page.page === 'post' ? '➕ Post Ad' : ''}
                                  {page.page === 'auth' ? '🔐 Auth' : ''}
                                  {!['home', 'item', 'profile', 'post', 'auth'].includes(page.page) && page.page}
                                </span>
                                <span className="text-sm text-[#6B726E]">
                                  {page.visits} visits ({percentage}%)
                                </span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-[#4F6D5E] h-2 rounded-full"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Retention Tab */}
            {activeTab === 'retention' && (
              <div className="space-y-6">
                {/* Retention Metrics Cards */}
                {retentionMetrics && (
                  <div>
                    <div className="mb-4">
                      <h3 className="text-lg font-semibold text-[#2C302E]">User Retention & Repeat Usage</h3>
                      <p className="text-sm text-[#6B726E]">Track whether users return after their first visit</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                      <KPICard
                        icon={Users}
                        label="Total Users"
                        value={retentionMetrics.total_users}
                        color="blue"
                      />
                      <KPICard
                        icon={Repeat}
                        label="Repeat Users (2+ Days)"
                        value={retentionMetrics.repeat_users}
                        color="green"
                      />
                      <KPICard
                        icon={TrendingUp}
                        label="Repeat User Rate"
                        value={`${retentionMetrics.repeat_user_rate}%`}
                        color="purple"
                      />
                      <KPICard
                        icon={Package}
                        label="Repeat Givers (2+ Posts)"
                        value={retentionMetrics.repeat_givers}
                        color="yellow"
                      />
                      <KPICard
                        icon={UserCheck}
                        label="Repeat Requesters (2+ Reqs)"
                        value={retentionMetrics.repeat_requesters}
                        color="red"
                      />
                    </div>
                  </div>
                )}

                {/* Top Returning Users */}
                <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                  <h3 className="text-lg font-semibold text-[#2C302E] mb-4">Top Returning Users</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="border-b border-[#E5E7EB]">
                        <tr>
                          <th className="pb-3 text-sm font-semibold text-[#2C302E]">Rank</th>
                          <th className="pb-3 text-sm font-semibold text-[#2C302E]">User</th>
                          <th className="pb-3 text-sm font-semibold text-[#2C302E]">Active Days</th>
                          <th className="pb-3 text-sm font-semibold text-[#2C302E]">Posts</th>
                          <th className="pb-3 text-sm font-semibold text-[#2C302E]">Requests</th>
                          <th className="pb-3 text-sm font-semibold text-[#2C302E]">Last Active</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topReturningUsers.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-[#6B726E]">
                              No activity data yet
                            </td>
                          </tr>
                        ) : (
                          topReturningUsers.map((user, index) => (
                            <tr key={user.user_id} className="border-b border-[#E5E7EB] last:border-0">
                              <td className="py-3">
                                <span className="font-semibold text-[#6B726E]">
                                  #{index + 1}
                                </span>
                              </td>
                              <td className="py-3">
                                <span className="font-medium text-[#2C302E]">
                                  {user.name_initial}
                                </span>
                              </td>
                              <td className="py-3">
                                <span className="font-semibold text-[#4F6D5E]">
                                  {user.active_days_count} days
                                </span>
                              </td>
                              <td className="py-3">
                                <span className="text-[#2C302E]">
                                  {user.total_posts}
                                </span>
                              </td>
                              <td className="py-3">
                                <span className="text-[#2C302E]">
                                  {user.total_requests}
                                </span>
                              </td>
                              <td className="py-3">
                                <span className="text-sm text-[#6B726E]">
                                  {new Date(user.last_active_date).toLocaleDateString()}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Retention Insights */}
                <div className="bg-[#EAF0EC] rounded-lg border border-[#C9A98D]/30 p-6">
                  <h3 className="text-lg font-semibold text-[#2C302E] mb-3">💡 Retention Insights</h3>
                  <div className="space-y-2 text-sm text-[#2C302E]">
                    {retentionMetrics && (
                      <>
                        <p>
                          • <strong>{retentionMetrics.repeat_user_rate}%</strong> of users return for a second day (industry avg: 20-40%)
                        </p>
                        <p>
                          • <strong>{retentionMetrics.repeat_givers}</strong> users have posted multiple items, showing commitment
                        </p>
                        <p>
                          • <strong>{retentionMetrics.repeat_requesters}</strong> users are actively browsing for multiple items
                        </p>
                        {retentionMetrics.repeat_user_rate >= 30 && (
                          <p className="text-green-700 font-medium">
                            ✅ Strong retention! Consider building a PWA or mobile app.
                          </p>
                        )}
                        {retentionMetrics.repeat_user_rate < 20 && (
                          <p className="text-orange-700 font-medium">
                            ⚠️ Low retention. Focus on engagement before building mobile apps.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Transactions Tab */}
            {activeTab === 'transactions' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-[#2C302E]">Transaction History</h3>
                  <button
                    onClick={() => {
                      const csv = generateCSV(filteredItems);
                      downloadCSV(csv, 'freeo-transactions.csv');
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-[#4F6D5E] text-white rounded-lg hover:bg-[#3F594C] transition-colors"
                  >
                    <Download size={16} />
                    Export CSV
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-[#FAF9F6]">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-[#2C302E]">Date</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-[#2C302E]">Item Title</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-[#2C302E]">Category</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-[#2C302E]">Location</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-[#2C302E]">Giver</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-[#2C302E]">Status</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-[#2C302E]">Requests</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {filteredItems.slice(0, 50).map((item) => (
                        <tr key={item.id} className="hover:bg-[#FAF9F6]">
                          <td className="px-4 py-3 text-sm text-[#6B726E]">
                            {formatDate(new Date(item.created_at))}
                          </td>
                          <td className="px-4 py-3 text-sm text-[#2C302E] font-medium">{item.title}</td>
                          <td className="px-4 py-3 text-sm text-[#6B726E]">{item.category}</td>
                          <td className="px-4 py-3 text-sm text-[#6B726E]">{item.locality}</td>
                          <td className="px-4 py-3 text-sm text-[#6B726E]">{item.giver?.name || 'Unknown'}</td>
                          <td className="px-4 py-3 text-sm">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-4 py-3 text-sm text-right text-[#2C302E]">
                            {allRequests.filter(r => r.item_id === item.id).length}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Search Insights Tab */}
            {activeTab === 'search' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Top Search Keywords */}
                  <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                    <h3 className="text-lg font-semibold text-[#2C302E] mb-4">Top Search Keywords</h3>
                    <div className="space-y-3">
                      {topSearches.slice(0, 10).map((search, index: number) => (
                        <div key={search.keyword} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-medium text-[#6B726E] w-6">{index + 1}.</span>
                            <span className="text-sm text-[#2C302E]">{search.keyword}</span>
                            {search.zeroResults && (
                              <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded">0 results</span>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium text-[#2C302E]">{search.searchCount} searches</div>
                            <div className="text-xs text-[#6B726E]">~{search.avgResults} avg results</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Top Searched Locations */}
                  <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                    <h3 className="text-lg font-semibold text-[#2C302E] mb-4">Top Searched Locations</h3>
                    <div className="space-y-3">
                      {topLocations.map((loc, index: number) => (
                        <div key={loc.location} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <MapPin size={16} className="text-[#4F6D5E]" />
                            <span className="text-sm text-[#2C302E]">{loc.location}</span>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-medium text-[#2C302E]">{loc.searchCount} searches</div>
                            <div className="text-xs text-[#6B726E]">{loc.listingCount} listings</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Zero-Result Searches */}
                <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-6">
                  <h3 className="text-lg font-semibold text-[#2C302E] mb-4">
                    Zero-Result Searches (Unmet Demand)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {topSearches
                      .filter(s => s.zeroResults)
                      .map((search) => (
                        <span
                          key={search.keyword}
                          className="px-3 py-1 bg-white border border-yellow-300 text-sm text-[#2C302E] rounded-full"
                        >
                          {search.keyword} ({search.searchCount}×)
                        </span>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* Moderation Tab */}
            {activeTab === 'moderation' && (
              <div className="space-y-6">
                {/* Reported Listings */}
                <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                  <h3 className="text-lg font-semibold text-[#2C302E] mb-4">
                    Reported Listings ({reports.length})
                  </h3>
                  {reports.length === 0 ? (
                    <p className="text-[#6B726E] text-center py-8">No open reports</p>
                  ) : (
                    <div className="space-y-4">
                      {reports.map((report) => (
                        <div key={report.id} className="border border-[#E5E7EB] rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-medium text-[#2C302E]">{report.itemTitle}</h4>
                              <p className="text-sm text-[#6B726E]">
                                Reported by {report.reporterName} • {formatDate(new Date(report.created_at))}
                              </p>
                            </div>
                            <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded">
                              {report.reason}
                            </span>
                          </div>
                          {report.details && (
                            <p className="text-sm text-[#6B726E] mb-3">{report.details}</p>
                          )}
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                mockAdmin.hideItem(report.item_id);
                                mockAdmin.dismissReport(report.id);
                                loadData();
                              }}
                              className="px-3 py-1.5 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                            >
                              <EyeOff size={14} className="inline mr-1" />
                              Hide Listing
                            </button>
                            <button
                              onClick={() => {
                                mockAdmin.dismissReport(report.id);
                                loadData();
                              }}
                              className="px-3 py-1.5 bg-gray-200 text-[#2C302E] text-sm rounded hover:bg-gray-300"
                            >
                              <X size={14} className="inline mr-1" />
                              Dismiss Report
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Reciprocity Watchlist */}
                <div className="bg-white rounded-lg border border-[#E5E7EB] p-6">
                  <h3 className="text-lg font-semibold text-[#2C302E] mb-4">
                    Reciprocity Watchlist (Potential Resellers/Hoarders)
                  </h3>
                  {watchlist.length === 0 ? (
                    <p className="text-[#6B726E] text-center py-8">No users flagged</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-[#FAF9F6]">
                          <tr>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-[#2C302E]">User</th>
                            <th className="px-4 py-3 text-right text-sm font-semibold text-[#2C302E]">Items Received</th>
                            <th className="px-4 py-3 text-right text-sm font-semibold text-[#2C302E]">Items Given</th>
                            <th className="px-4 py-3 text-right text-sm font-semibold text-[#2C302E]">Risk Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E7EB]">
                          {watchlist.map((user) => (
                            <tr key={user.userId} className="hover:bg-[#FAF9F6]">
                              <td className="px-4 py-3 text-sm text-[#2C302E]">{user.userName}</td>
                              <td className="px-4 py-3 text-sm text-right text-[#2C302E]">{user.itemsReceived}</td>
                              <td className="px-4 py-3 text-sm text-right text-red-600 font-medium">{user.itemsPassedOn}</td>
                              <td className="px-4 py-3 text-sm text-right">
                                <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded font-medium">
                                  {user.riskScore}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// KPI Card Component
function KPICard({ icon: Icon, label, value, delta, color }: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  delta?: string;
  color: 'blue' | 'green' | 'yellow' | 'red' | 'purple';
}) {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    red: 'bg-red-100 text-red-600',
    purple: 'bg-purple-100 text-purple-600',
  };

  return (
    <div className="bg-white rounded-lg border border-[#E5E7EB] p-4">
      <div className={`w-10 h-10 rounded-lg ${colorClasses[color]} flex items-center justify-center mb-3`}>
        <Icon size={20} />
      </div>
      <div className="text-2xl font-bold text-[#2C302E] mb-1">{value}</div>
      <div className="text-xs text-[#6B726E] mb-1">{label}</div>
      {delta && <div className="text-xs text-green-600 font-medium">{delta}</div>}
    </div>
  );
}

// Status Badge Component
function StatusBadge({ status }: { status: string }) {
  const styles = {
    available: 'bg-green-100 text-green-700',
    reserved: 'bg-yellow-100 text-yellow-700',
    passed_on: 'bg-[#C9A98D] text-[#2C302E]',
    hidden: 'bg-gray-100 text-gray-700',
  };

  const labels = {
    available: 'Available',
    reserved: 'Reserved',
    passed_on: 'Given',
    hidden: 'Hidden',
  };

  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${styles[status as keyof typeof styles]}`}>
      {labels[status as keyof typeof labels]}
    </span>
  );
}

// CSV Generation Functions
function generateCSV(items: Item[]): string {
  const headers = ['Date', 'Item Title', 'Category', 'Location', 'Giver', 'Status', 'Condition'];
  const rows = items.map(item => [
    formatDate(new Date(item.created_at)),
    item.title,
    item.category,
    item.locality,
    item.giver?.name || 'Unknown',
    item.status,
    item.condition,
  ]);

  const csv = [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');

  return csv;
}

function downloadCSV(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}
