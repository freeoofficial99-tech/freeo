import { mockRequests, mockItems, mockProfiles } from '../mockData'
import type { CreateRequestData } from '@/lib/types'

describe('mockData - Requests CRUD', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
  })

  describe('create', () => {
    it('should create a new request', () => {
      const item = mockItems.create({
        title: 'Test Item',
        description: 'Test',
        category: 'Furniture',
        condition: 'Good',
        locality: 'Test City',
        pickup_window: 'Weekends',
        pickup_instructions_private: 'Test',
        images: [],
      }, 'giver-123')

      const requestData: CreateRequestData = {
        item_id: item.id,
        requester_id: 'requester-123',
        note: 'I would like this item',
        requester_phone_private: '+91 9876543210',
      }

      const request = mockRequests.create(requestData)

      expect(request.id).toBeDefined()
      expect(request.item_id).toBe(item.id)
      expect(request.status).toBe('pending')
      expect(request.created_at).toBeDefined()
    })
  })

  describe('getByItemId', () => {
    it('should return requests for specific item', () => {
      const item = mockItems.create({
        title: 'Popular Item',
        description: 'Test',
        category: 'Electronics',
        condition: 'Like New',
        locality: 'Test City',
        pickup_window: 'Flexible',
        pickup_instructions_private: 'Test',
        images: [],
      }, 'giver-456')

      mockRequests.create({
        item_id: item.id,
        requester_id: 'req-1',
        note: 'Request 1',
        requester_phone_private: '+91 1111111111',
      })

      mockRequests.create({
        item_id: item.id,
        requester_id: 'req-2',
        note: 'Request 2',
        requester_phone_private: '+91 2222222222',
      })

      const requests = mockRequests.getByItemId(item.id)
      expect(requests.length).toBe(2)
      expect(requests.every(r => r.item_id === item.id)).toBe(true)
    })
  })

  describe('getByRequesterId', () => {
    it('should return requests from specific user', () => {
      const requesterId = 'active-requester'

      const item1 = mockItems.create({
        title: 'Item 1',
        description: 'Test',
        category: 'Books & Study',
        condition: 'Good',
        locality: 'Test City',
        pickup_window: 'Weekends',
        pickup_instructions_private: 'Test',
        images: [],
      }, 'giver-789')

      mockRequests.create({
        item_id: item1.id,
        requester_id: requesterId,
        note: 'My request',
        requester_phone_private: '+91 3333333333',
      })

      const requests = mockRequests.getByRequesterId(requesterId)
      expect(requests.length).toBeGreaterThan(0)
      expect(requests.every(r => r.requester_id === requesterId)).toBe(true)
    })
  })

  describe('updateStatus', () => {
    it('should update request status', () => {
      const item = mockItems.create({
        title: 'Item to Request',
        description: 'Test',
        category: 'Home & Kitchen',
        condition: 'Fair / Needs Minor Repair',
        locality: 'Test City',
        pickup_window: 'Evenings',
        pickup_instructions_private: 'Test',
        images: [],
      }, 'giver-999')

      const request = mockRequests.create({
        item_id: item.id,
        requester_id: 'req-999',
        note: 'Please approve',
        requester_phone_private: '+91 4444444444',
      })

      const updated = mockRequests.updateStatus(request.id, 'approved')
      expect(updated?.status).toBe('approved')
    })

    it('should return null for non-existent request', () => {
      const result = mockRequests.updateStatus('fake-id', 'approved')
      expect(result).toBeNull()
    })
  })
})
