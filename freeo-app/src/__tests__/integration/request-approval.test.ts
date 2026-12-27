// Request approval integration test
import { mockItems, mockRequests, mockProfiles } from '@/lib/data/mockData'

describe('Request Approval Flow', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should approve a request', () => {
    // Create giver
    const giver = mockProfiles.create({
      name: 'Item Giver',
      locality: 'Giver City',
      phone_private: '+91 7777777777',
      sms_notifications: true,
    })

    // Create item
    const item = mockItems.create({
      title: 'Item to Request',
      description: 'Test item',
      category: 'Furniture',
      condition: 'Good',
      locality: 'Test City',
      pickup_window: 'Weekends',
      pickup_instructions_private: 'Test location',
      images: [],
    }, giver.id)

    // Create request
    const request = mockRequests.create({
      item_id: item.id,
      requester_id: 'requester-123',
      note: 'I need this',
      requester_phone_private: '+91 6666666666',
    })

    // Approve request
    const approvedRequest = mockRequests.updateStatus(request.id, 'approved')
    expect(approvedRequest?.status).toBe('approved')

    // Update item status
    const updatedItem = mockItems.updateStatus(item.id, 'reserved', request.id)
    expect(updatedItem?.status).toBe('reserved')
    expect(updatedItem?.approved_request_id).toBe(request.id)
  })

  it('should handle request cancellation', () => {
    const item = mockItems.create({
      title: 'Cancelable Item',
      description: 'Test',
      category: 'Electronics',
      condition: 'Like New',
      locality: 'Test City',
      pickup_window: 'Flexible',
      pickup_instructions_private: 'Test',
      images: [],
    }, 'giver-cancel')

    const request = mockRequests.create({
      item_id: item.id,
      requester_id: 'requester-cancel',
      note: 'Want this',
      requester_phone_private: '+91 5555555555',
    })

    const cancelled = mockRequests.updateStatus(request.id, 'cancelled')
    expect(cancelled?.status).toBe('cancelled')
  })
})
