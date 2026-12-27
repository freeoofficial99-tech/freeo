'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Edit2, Trash2, MessageSquare, Bell, BellOff } from 'lucide-react';
import { auth, profiles, items, requests } from '@/lib/data';
import type { Profile, Item, Request } from '@/lib/types';
import StatusBadge from '@/components/StatusBadge';
import { getRelativeTime } from '@/lib/utils';

export default function ProfilePage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [activeTab, setActiveTab] = useState<'giving' | 'taking'>('giving');
  const [myItems, setMyItems] = useState<Item[]>([]);
  const [myRequests, setMyRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit profile modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editLocality, setEditLocality] = useState('');
  const [editPhone, setEditPhone] = useState('');

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  async function checkAuthAndLoadData() {
    setLoading(true);
    const userId = await auth.getCurrentUser();

    if (!userId) {
      // Redirect to auth page if not signed in
      router.push('/auth');
      return;
    }

    const [profile, userItems, userRequests] = await Promise.all([
      profiles.getProfile(userId),
      items.getByGiverId(userId),
      requests.getByRequesterId(userId),
    ]);

    setCurrentUser(profile);
    setMyItems(userItems);
    setMyRequests(userRequests);
    setLoading(false);

    if (profile) {
      setEditName(profile.name);
      setEditLocality(profile.locality || '');
      setEditPhone(profile.phone_private || '');
    }
  }

  async function handleEditProfile() {
    if (!currentUser) return;

    if (!editName.trim()) {
      alert('Name is required');
      return;
    }

    await profiles.updateProfile(currentUser.id, {
      name: editName.trim(),
      locality: editLocality.trim() || null,
      phone_private: editPhone.trim() || null,
    });

    setShowEditModal(false);
    await checkAuthAndLoadData();
    alert('Profile updated successfully');
  }

  async function handleToggleSMS() {
    if (!currentUser) return;

    const newValue = !currentUser.sms_notifications;

    await profiles.updateProfile(currentUser.id, {
      sms_notifications: newValue,
    });

    await checkAuthAndLoadData();

    if (newValue) {
      alert('📱 SMS notifications enabled!\n\nYou will receive SMS alerts when:\n• Someone requests your items\n• Your requests are approved\n• Items are posted');
    } else {
      alert('🔕 SMS notifications disabled');
    }
  }

  async function handleDeleteItem(itemId: string) {
    const confirmed = confirm('Are you sure you want to delete this item?');
    if (!confirmed) return;

    const success = await items.delete(itemId);
    if (success) {
      await checkAuthAndLoadData();
      alert('Item deleted successfully');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-text-muted">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <p className="text-text-muted text-lg">Please sign in to view your profile</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Profile Header */}
      <div className="bg-white rounded-lg shadow-sm border border-border p-6 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-text-primary">{currentUser.name}</h1>
            <p className="text-text-muted">{currentUser.locality || 'No locality set'}</p>
            <p className="text-sm text-text-muted mt-1">
              Member since {new Date(currentUser.created_at).toLocaleDateString()}
            </p>

            {/* Stats */}
            <div className="flex items-center space-x-6 mt-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{currentUser.items_passed_on}</p>
                <p className="text-sm text-text-muted">Items Given</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{currentUser.items_received}</p>
                <p className="text-sm text-text-muted">Items Received</p>
              </div>
            </div>

            {/* SMS Notification Toggle */}
            <div className="mt-4 flex items-center space-x-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <button
                onClick={handleToggleSMS}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  currentUser.sms_notifications
                    ? 'bg-primary text-white hover:bg-primary-hover'
                    : 'bg-gray-200 text-text-muted hover:bg-gray-300'
                }`}
              >
                {currentUser.sms_notifications ? (
                  <Bell className="w-4 h-4" />
                ) : (
                  <BellOff className="w-4 h-4" />
                )}
                <span className="text-sm">
                  {currentUser.sms_notifications ? 'SMS Alerts ON' : 'SMS Alerts OFF'}
                </span>
              </button>
              <p className="text-xs text-blue-800">
                {currentUser.sms_notifications
                  ? '📱 You\'ll receive SMS when items are requested or approved'
                  : '🔕 Enable to get SMS notifications'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowEditModal(true)}
            className="flex items-center space-x-1 text-sm text-primary hover:text-primary-hover"
          >
            <Edit2 className="w-4 h-4" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-border">
        <div className="border-b border-border">
          <div className="flex">
            <button
              onClick={() => setActiveTab('giving')}
              className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                activeTab === 'giving'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              My Posts (Giving) ({myItems.length})
            </button>
            <button
              onClick={() => setActiveTab('taking')}
              className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                activeTab === 'taking'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              My Requests (Taking) ({myRequests.length})
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* My Posts Tab */}
          {activeTab === 'giving' && (
            <div className="space-y-4">
              {myItems.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-text-muted mb-4">You haven't posted any items yet</p>
                  <Link
                    href="/post"
                    className="inline-block bg-primary hover:bg-primary-hover text-white px-6 py-2 rounded-lg font-medium transition-colors"
                  >
                    Post Your First Item
                  </Link>
                </div>
              ) : (
                myItems.map((item) => (
                  <div key={item.id} className="border border-border rounded-lg p-4 hover:bg-background transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <StatusBadge status={item.status} size="sm" />
                          <span className="text-xs text-text-muted">•</span>
                          <span className="text-xs text-text-muted">{getRelativeTime(item.created_at)}</span>
                        </div>

                        <Link href={`/item/${item.id}`} className="block hover:text-primary">
                          <h3 className="font-semibold text-text-primary mb-1">{item.title}</h3>
                        </Link>

                        <p className="text-sm text-text-muted mb-2">{item.category} • {item.locality}</p>

                        {item.status === 'available' && (
                          <Link
                            href={`/item/${item.id}`}
                            className="inline-flex items-center space-x-1 text-sm text-primary hover:underline"
                          >
                            <MessageSquare className="w-4 h-4" />
                            <span>View & Manage Requests</span>
                          </Link>
                        )}
                      </div>

                      <div className="flex items-center space-x-2 ml-4">
                        <Link
                          href={`/item/${item.id}`}
                          className="text-sm text-primary hover:text-primary-hover"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => handleDeleteItem(item.id)}
                          className="text-sm text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* My Requests Tab */}
          {activeTab === 'taking' && (
            <div className="space-y-4">
              {myRequests.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-text-muted mb-4">You haven't requested any items yet</p>
                  <Link
                    href="/"
                    className="inline-block bg-primary hover:bg-primary-hover text-white px-6 py-2 rounded-lg font-medium transition-colors"
                  >
                    Browse Items
                  </Link>
                </div>
              ) : (
                myRequests.map((request) => (
                  <div key={request.id} className="border border-border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <StatusBadge status={request.status} size="sm" />
                      <span className="text-xs text-text-muted">{getRelativeTime(request.created_at)}</span>
                    </div>

                    {request.item && (
                      <>
                        <Link href={`/item/${request.item.id}`} className="block hover:text-primary">
                          <h3 className="font-semibold text-text-primary mb-1">{request.item.title}</h3>
                        </Link>

                        <p className="text-sm text-text-muted mb-2">
                          {request.item.category} • {request.item.locality}
                        </p>

                        {request.item.giver && (
                          <p className="text-sm text-text-muted mb-2">
                            Posted by: {request.item.giver.name}
                          </p>
                        )}

                        {request.note && (
                          <p className="text-sm text-text-muted italic mb-2">
                            Your note: "{request.note}"
                          </p>
                        )}

                        {request.status === 'approved' && (
                          <div className="mt-3">
                            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                              <p className="text-sm font-semibold text-green-900 mb-2">✓ Request Approved!</p>
                              <Link
                                href={`/item/${request.item.id}`}
                                className="text-sm text-green-700 hover:underline"
                              >
                                View contact details and pickup instructions →
                              </Link>
                            </div>
                          </div>
                        )}

                        {request.status === 'waitlisted' && (
                          <p className="text-sm text-orange-600 mt-2">
                            Waitlisted - Another request was accepted. You'll be notified if it becomes available.
                          </p>
                        )}

                        <Link
                          href={`/item/${request.item.id}`}
                          className="inline-block mt-3 text-sm text-primary hover:underline"
                        >
                          View Item Details →
                        </Link>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-text-primary mb-4">Edit Profile</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Default Locality
                </label>
                <input
                  type="text"
                  value={editLocality}
                  onChange={(e) => setEditLocality(e.target.value)}
                  placeholder="e.g., KR Puram, Bengaluru"
                  className="w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Phone / WhatsApp
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <p className="text-xs text-text-muted mt-1">Only shared with approved requesters</p>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 border border-border hover:bg-background py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEditProfile}
                  className="flex-1 bg-primary hover:bg-primary-hover text-white py-2 rounded-lg font-semibold transition-colors"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
