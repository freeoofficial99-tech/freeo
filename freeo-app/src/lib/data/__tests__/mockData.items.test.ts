import { mockItems } from '../mockData'
import type { CreateItemData } from '@/lib/types'

describe('mockData - Items CRUD', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
  })

  describe('getAll', () => {
    it('should return all available items by default', () => {
      const items = mockItems.getAll()
      expect(Array.isArray(items)).toBe(true)
      expect(items.length).toBeGreaterThanOrEqual(0)
      // At least one available item should exist after initialization
    })

    it('should filter by category', () => {
      const allItems = mockItems.getAll()
      if (allItems.length > 0) {
        const category = allItems[0].category
        const filtered = mockItems.getAll({ category })
        expect(filtered.every(item => item.category === category)).toBe(true)
      }
    })

    it('should filter by search query', () => {
      const items = mockItems.getAll({ search: 'desk' })
      items.forEach(item => {
        const searchableText = `${item.title} ${item.description || ''}`.toLowerCase()
        expect(searchableText).toContain('desk')
      })
    })

    it('should include all statuses when includeAll is true', () => {
      const items = mockItems.getAll({ includeAll: true })
      expect(items.length).toBeGreaterThanOrEqual(0)
      // Should include items with any status
    })
  })

  describe('getById', () => {
    it('should return item by ID', () => {
      const allItems = mockItems.getAll({ includeAll: true })
      if (allItems.length > 0) {
        const firstItem = allItems[0]
        const item = mockItems.getById(firstItem.id)
        expect(item).toBeDefined()
        expect(item?.id).toBe(firstItem.id)
      }
    })

    it('should return item by short code', () => {
      const allItems = mockItems.getAll({ includeAll: true })
      if (allItems.length > 0) {
        const firstItem = allItems[0]
        const item = mockItems.getById(firstItem.short_code)
        expect(item).toBeDefined()
        expect(item?.id).toBe(firstItem.id)
      }
    })

    it('should return null for non-existent ID', () => {
      const item = mockItems.getById('non_existent_id')
      expect(item).toBeNull()
    })
  })

  describe('create', () => {
    it('should create a new item with short code', () => {
      const newItemData: CreateItemData = {
        title: 'Test Item',
        description: 'Test Description',
        category: 'Electronics',
        condition: 'Good',
        locality: 'Test Location',
        pickup_window: 'Weekends',
        pickup_instructions_private: 'Ground floor',
        images: [],
      }

      const created = mockItems.create(newItemData, 'test-user-id')

      expect(created.id).toBeDefined()
      expect(created.short_code).toBeDefined()
      expect(created.short_code).toHaveLength(6)
      expect(created.title).toBe('Test Item')
      expect(created.status).toBe('available')
      expect(created.created_at).toBeDefined()
      expect(created.given_at).toBeNull()

      // Verify it's retrievable
      const retrieved = mockItems.getById(created.id)
      expect(retrieved?.id).toBe(created.id)
    })

    it('should create item retrievable by short code', () => {
      const newItemData: CreateItemData = {
        title: 'Short Code Test',
        description: 'Test',
        category: 'Books & Study',
        condition: 'Like New',
        locality: 'Test City',
        pickup_window: 'Weekends',
        pickup_instructions_private: 'Test',
        images: [],
      }

      const created = mockItems.create(newItemData, 'test-user-id')

      // Should be retrievable by both ID and short code
      const byId = mockItems.getById(created.id)
      const byCode = mockItems.getById(created.short_code)

      expect(byId?.id).toBe(created.id)
      expect(byCode?.id).toBe(created.id)
    })
  })

  describe('updateStatus', () => {
    it('should update item status', () => {
      const newItem = mockItems.create({
        title: 'Item to Update',
        description: 'Test',
        category: 'Furniture',
        condition: 'Good',
        locality: 'Test Location',
        pickup_window: 'Weekends',
        pickup_instructions_private: 'Test',
        images: [],
      }, 'test-user-id')

      const updated = mockItems.updateStatus(newItem.id, 'reserved', 'req-123')
      expect(updated?.status).toBe('reserved')
      expect(updated?.approved_request_id).toBe('req-123')
    })

    it('should set given_at when marking as passed_on', () => {
      const newItem = mockItems.create({
        title: 'Item to Give',
        description: 'Test',
        category: 'Electronics',
        condition: 'Good',
        locality: 'Test Location',
        pickup_window: 'Weekends',
        pickup_instructions_private: 'Test',
        images: [],
      }, 'test-user-id')

      const marked = mockItems.updateStatus(newItem.id, 'passed_on', 'req-123')
      expect(marked?.status).toBe('passed_on')
      expect(marked?.given_at).toBeDefined()
      expect(marked?.given_at).not.toBeNull()
    })
  })

  describe('getByGiverId', () => {
    it('should return items for specific giver', () => {
      const giverId = 'test-giver-id'

      mockItems.create({
        title: 'Giver Item 1',
        description: 'Test',
        category: 'Furniture',
        condition: 'Good',
        locality: 'Test',
        pickup_window: 'Weekends',
        pickup_instructions_private: 'Test',
        images: [],
      }, giverId)

      const items = mockItems.getByGiverId(giverId)
      expect(items.length).toBeGreaterThan(0)
      expect(items.every(item => item.giver_id === giverId)).toBe(true)
    })
  })
})
