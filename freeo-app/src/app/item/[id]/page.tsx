'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { Phone, MessageCircle, MapPin, Calendar, Package, AlertCircle, Flag, Share2 } from 'lucide-react';
import { items, requests, auth, profiles, reports, visits } from '@/lib/data';
import type { Item, Request, Profile } from '@/lib/types';
import { getRelativeTime, getWhatsAppLink, getPhoneLink, REPORT_REASONS } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import ShareButton from '@/components/ShareButton';
import { sendSMSNotification, generateItemRequestedMessage, generateRequestApprovedMessage } from '@/lib/smsService';
import SafetyBanner from '@/components/SafetyBanner';

export default function ItemDetailPage() {
  const params = useParams();
  const router = useRouter();
  const itemId = params.id as string;

  const [item, setItem] = useState<Item | null>(null);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [itemRequests, setItemRequests] = useState<Request[]>([]);
  const [userRequest, setUserRequest] = useState<Request | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [requestNote, setRequestNote] = useState('');
  const [requestPhone, setRequestPhone] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    loadData();
  }, [itemId]);

  async function loadData() {
    setLoading(true);
    const [itemData, userId] = await Promise.all([items.getById(itemId), auth.getCurrentUser()]);

    if (!itemData) {
      router.push('/');
      return;
    }

    setItem(itemData);

    // Track visit
    await visits.track('item', itemId, userId || undefined);

    if (userId) {
      const userProfile = await profiles.getProfile(userId);
      setCurrentUser(userProfile);

      // Load requests
      if (itemData.giver_id === userId) {
        // User is the giver - load all requests
        const allRequests = await requests.getByItemId(itemId);
        console.log('🔍 [ItemDetail] Giver viewing their item:', {
          itemId,
          userId,
          requestsFound: allRequests.length,
          requests: allRequests
        });
        setItemRequests(allRequests);
      } else {
        // User might be a requester - check for their request
        const userRequests = await requests.getByRequesterId(userId);
        const matchingRequest = userRequests.find((r) => r.item_id === itemId);
        console.log('🔍 [ItemDetail] User checking request status:', {
          itemId,
          userId,
          hasRequest: !!matchingRequest,
          requestStatus: matchingRequest?.status
        });
        setUserRequest(matchingRequest || null);
      }
    }

    setLoading(false);
  }

  async function handleRequestItem() {
    if (!currentUser) {
      // Redirect to sign in if not authenticated
      router.push('/auth');
      return;
    }

    // Check if user has 5+ pending requests
    const pendingCount = await requests.countPendingByRequester(currentUser.id);
    if (pendingCount >= 5) {
      alert('You have reached the maximum of 5 active pending requests. Please wait for responses before making more requests.');
      return;
    }

    setShowRequestModal(true);
  }

  async function submitRequest() {
    if (!currentUser || !item) return;

    if (!requestNote.trim()) {
      alert('Please provide a pickup note');
      return;
    }

    const newRequest = await requests.create(
      {
        item_id: item.id,
        note: requestNote,
        requester_phone_private: requestPhone || undefined,
      },
      currentUser.id
    );

    if (newRequest) {
      console.log('✅ [ItemDetail] Request created successfully:', newRequest);
      setUserRequest(newRequest);
      setShowRequestModal(false);
      setRequestNote('');
      setRequestPhone('');

      // Send SMS notification to giver if enabled
      if (item.giver && item.giver.sms_notifications && item.giver.phone_private) {
        const message = generateItemRequestedMessage(item.title, currentUser.name);
        await sendSMSNotification(item.giver.phone_private, message, 'item_requested');
      }

      alert('Request sent successfully!');
    } else {
      console.error('❌ [ItemDetail] Request creation failed');
      alert('Failed to send request. You may have already requested this item.');
    }
  }

  async function handleCancelRequest() {
    if (!userRequest) return;
    const success = await requests.delete(userRequest.id);
    if (success) {
      setUserRequest(null);
      alert('Request cancelled successfully');
    }
  }

  async function handleAcceptRequest(requestId: string) {
    if (!item) return;

    // Find the requester to send them SMS
    const acceptedRequest = itemRequests.find(r => r.id === requestId);

    await requests.approveRequest(requestId, item.id);
    await loadData(); // Reload data

    // Send SMS notification to requester if enabled
    if (acceptedRequest?.requester && acceptedRequest.requester.sms_notifications && acceptedRequest.requester.phone_private) {
      const giverName = currentUser?.name || 'The giver';
      const message = generateRequestApprovedMessage(item.title, giverName);
      await sendSMSNotification(acceptedRequest.requester.phone_private, message, 'request_approved');
    }

    alert('Request accepted! Contact details are now shared.');
  }

  async function handleCancelAcceptance() {
    if (!item) return;
    await requests.cancelApproval(item.id);
    await loadData(); // Reload data
    alert('Acceptance cancelled. Item is now available again.');
  }

  async function handleMarkAsPassedOn() {
    if (!item || !currentUser) return;

    const confirmed = confirm('Mark this item as passed on? This will update both your stats.');
    if (!confirmed) return;

    // Find the approved request
    const approvedRequest = itemRequests.find((r) => r.status === 'approved');
    if (!approvedRequest) return;

    // Update item status
    await items.updateStatus(item.id, 'passed_on');

    // Update stats
    await profiles.incrementPassedOn(currentUser.id);
    await profiles.incrementReceived(approvedRequest.requester_id);

    alert('Item marked as passed on! Stats updated.');
    router.push('/profile');
  }

  async function submitReport() {
    if (!currentUser) return;

    if (!reportReason) {
      alert('Please select a reason');
      return;
    }

    await reports.create(
      {
        item_id: item?.id,
        reported_user_id: item?.giver_id,
        reason: reportReason,
        details: reportDetails || undefined,
      },
      currentUser.id
    );

    setShowReportModal(false);
    setReportReason('');
    setReportDetails('');
    alert('Report submitted. Thank you for keeping Freeo safe.');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-text-muted">Loading item...</p>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center">
        <p className="text-text-muted text-lg">Item not found</p>
      </div>
    );
  }

  const isGiver = currentUser?.id === item.giver_id;
  const approvedRequest = itemRequests.find((r) => r.status === 'approved');
  const isApprovedRequester = userRequest?.status === 'approved';

  // Debug logging
  console.log('🔍 [ItemDetail] Render state:', {
    itemId: item.id,
    itemTitle: item.title,
    itemGiverId: item.giver_id,
    currentUserId: currentUser?.id,
    currentUserName: currentUser?.name,
    isGiver,
    itemRequestsCount: itemRequests.length,
    hasUserRequest: !!userRequest,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Images */}
        <div>
          <div className="relative w-full aspect-[4/3] bg-background rounded-lg overflow-hidden">
            <Image
              src={item.images && item.images.length > 0 ? item.images[0] : '/placeholder-image.jpg'}
              alt={item.title}
              fill
              className="object-cover"
              priority
            />
          </div>

          {/* Additional Images */}
          {item.images && item.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2 mt-2">
              {item.images.slice(1, 4).map((img, idx) => (
                <div key={idx} className="relative aspect-square bg-background rounded overflow-hidden">
                  <Image src={img} alt={`${item.title} ${idx + 2}`} fill className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Details */}
        <div>
          <div className="flex items-start justify-between mb-4">
            <div>
              <StatusBadge status={item.status} size="md" />
            </div>
            <div className="flex items-center gap-3">
              {/* Share Button */}
              <ShareButton
                item={{
                  title: item.title,
                  condition: item.condition,
                  locality: item.locality,
                }}
                itemId={item.short_code || item.id}
              />
              {/* Report Button */}
              <button
                onClick={() => setShowReportModal(true)}
                className="text-sm text-text-muted hover:text-red-600 flex items-center space-x-1"
              >
                <Flag className="w-4 h-4" />
                <span>Report</span>
              </button>
            </div>
          </div>

          <h1 className="text-3xl font-bold text-text-primary mb-2">{item.title}</h1>

          <div className="flex items-center space-x-4 text-sm text-text-muted mb-4">
            <span className="bg-accent/20 text-accent px-3 py-1 rounded-full font-medium">{item.condition}</span>
            <span>{item.category}</span>
          </div>

          <div className="space-y-3 mb-6">
            <div className="flex items-center space-x-2 text-text-muted">
              <MapPin className="w-5 h-5" />
              <span>{item.locality}</span>
            </div>
            <div className="flex items-center space-x-2 text-text-muted">
              <Calendar className="w-5 h-5" />
              <span>Pickup: {item.pickup_window || 'Flexible'}</span>
            </div>
            <div className="flex items-center space-x-2 text-text-muted">
              <Package className="w-5 h-5" />
              <span>Posted {getRelativeTime(item.created_at)}</span>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="font-semibold text-text-primary mb-2">Description</h3>
            <p className="text-text-muted whitespace-pre-line">{item.description}</p>
          </div>

          {/* Giver Card */}
          {item.giver && (
            <div className="bg-background rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-text-primary mb-2">Posted by</h3>
              <p className="font-medium">{item.giver.name}</p>
              <p className="text-sm text-text-muted">
                Member since {new Date(item.giver.created_at).toLocaleDateString()}
              </p>
              <div className="flex items-center space-x-4 mt-2 text-sm">
                <span className="text-green-600">Given: {item.giver.items_passed_on}</span>
                <span className="text-blue-600">Received: {item.giver.items_received}</span>
              </div>
            </div>
          )}

          {/* Action Buttons - For Requesters */}
          {!isGiver && currentUser && (
            <div className="space-y-4">
              {item.status === 'available' && !userRequest && (
                <button
                  onClick={handleRequestItem}
                  className="w-full bg-primary hover:bg-primary-hover text-white py-3 rounded-lg font-semibold transition-colors"
                >
                  Request Item
                </button>
              )}

              {userRequest && userRequest.status === 'pending' && (
                <div className="space-y-2">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                    <p className="font-semibold text-blue-900">Request Sent</p>
                    <p className="text-sm text-blue-700 mt-1">Waiting for giver's response</p>
                  </div>
                  <button
                    onClick={handleCancelRequest}
                    className="w-full border border-border hover:bg-background py-2 rounded-lg transition-colors"
                  >
                    Cancel Request
                  </button>
                </div>
              )}

              {userRequest && userRequest.status === 'approved' && (
                <div className="space-y-4">
                  <SafetyBanner />
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h3 className="font-semibold text-green-900 mb-3">Contact Details</h3>
                    {item.giver?.phone_private && (
                      <div className="space-y-2">
                        <p className="text-sm text-green-800">
                          <strong>Phone:</strong> {item.giver.phone_private}
                        </p>
                        <div className="flex space-x-2">
                          <a
                            href={getPhoneLink(item.giver.phone_private)}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg flex items-center justify-center space-x-2 transition-colors"
                          >
                            <Phone className="w-4 h-4" />
                            <span>Call</span>
                          </a>
                          <a
                            href={getWhatsAppLink(item.giver.phone_private)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg flex items-center justify-center space-x-2 transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    )}
                    {item.pickup_instructions_private && (
                      <div className="mt-3 pt-3 border-t border-green-200">
                        <p className="text-sm text-green-800">
                          <strong>Pickup Instructions:</strong>
                        </p>
                        <p className="text-sm text-green-700 mt-1">{item.pickup_instructions_private}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {userRequest && userRequest.status === 'waitlisted' && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
                  <p className="font-semibold text-orange-900">Waitlisted</p>
                  <p className="text-sm text-orange-700 mt-1">
                    The giver has accepted another request. You'll be notified if it becomes available again.
                  </p>
                </div>
              )}

              {item.status === 'reserved' && !userRequest && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
                  <AlertCircle className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                  <p className="font-semibold text-gray-700">Reserved / Handover in progress</p>
                </div>
              )}

              {item.status === 'passed_on' && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
                  <p className="font-semibold text-gray-700">This item has been passed on</p>
                </div>
              )}
            </div>
          )}

          {/* Giver View - Manage Requests */}
          {isGiver && (
            <div className="space-y-4">
              <h3 className="font-semibold text-text-primary text-lg">
                Manage Requests ({itemRequests.length})
              </h3>

              {itemRequests.length === 0 ? (
                <p className="text-text-muted">No requests yet</p>
              ) : (
                <div className="space-y-3">
                  {itemRequests.map((req) => (
                    <div key={req.id} className="bg-background rounded-lg p-4 border border-border">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold">{req.requester?.name}</p>
                          <p className="text-sm text-text-muted">Given: {req.requester?.items_passed_on}</p>
                        </div>
                        <StatusBadge status={req.status} size="sm" />
                      </div>
                      {req.note && <p className="text-sm text-text-muted mb-2">"{req.note}"</p>}

                      {req.status === 'pending' && (
                        <button
                          onClick={() => handleAcceptRequest(req.id)}
                          className="w-full bg-primary hover:bg-primary-hover text-white py-2 rounded-lg text-sm font-semibold transition-colors"
                        >
                          Accept Request
                        </button>
                      )}

                      {req.status === 'approved' && (
                        <div className="space-y-2">
                          <SafetyBanner />
                          {req.requester_phone_private && (
                            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                              <p className="text-sm text-green-800">
                                <strong>Phone:</strong> {req.requester_phone_private}
                              </p>
                              <div className="flex space-x-2 mt-2">
                                <a
                                  href={getPhoneLink(req.requester_phone_private)}
                                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-1.5 px-3 rounded text-sm flex items-center justify-center space-x-1 transition-colors"
                                >
                                  <Phone className="w-3 h-3" />
                                  <span>Call</span>
                                </a>
                                <a
                                  href={getWhatsAppLink(req.requester_phone_private)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex-1 bg-green-500 hover:bg-green-600 text-white py-1.5 px-3 rounded text-sm flex items-center justify-center space-x-1 transition-colors"
                                >
                                  <MessageCircle className="w-3 h-3" />
                                  <span>WhatsApp</span>
                                </a>
                              </div>
                            </div>
                          )}
                          <div className="flex space-x-2">
                            <button
                              onClick={handleCancelAcceptance}
                              className="flex-1 border border-border hover:bg-background py-2 rounded-lg text-sm transition-colors"
                            >
                              Cancel Acceptance
                            </button>
                            <button
                              onClick={handleMarkAsPassedOn}
                              className="flex-1 bg-accent hover:bg-accent/80 text-white py-2 rounded-lg text-sm font-semibold transition-colors"
                            >
                              Mark as Given
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-text-primary mb-4">Request Item</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Pickup Note <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="e.g., I can pick this up Saturday morning"
                  className="w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Your Phone/WhatsApp (optional)
                </label>
                <input
                  type="tel"
                  value={requestPhone}
                  onChange={(e) => setRequestPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <p className="text-xs text-text-muted mt-1">Only shared if your request is accepted</p>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowRequestModal(false)}
                  className="flex-1 border border-border hover:bg-background py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={submitRequest}
                  className="flex-1 bg-primary hover:bg-primary-hover text-white py-2 rounded-lg font-semibold transition-colors"
                >
                  Send Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-text-primary mb-4">Report Listing</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">
                  Reason <span className="text-red-500">*</span>
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="">Select a reason</option>
                  {REPORT_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">Additional Details</label>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide more information..."
                  className="w-full border border-border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  rows={3}
                />
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowReportModal(false)}
                  className="flex-1 border border-border hover:bg-background py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={submitReport}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg font-semibold transition-colors"
                >
                  Submit Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
