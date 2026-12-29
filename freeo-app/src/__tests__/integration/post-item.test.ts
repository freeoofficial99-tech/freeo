// Integration test for posting items
import { mockItems, mockProfiles } from '@/lib/data/mockData'
import { createTestProfile } from '@/lib/data/testProfile'
import type { CreateItemData } from '@/lib/types'

describe('Post Item Integration', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
  })

  it('should create item with all required fields', () => {
    const giverId = 'test-giver-123'

    // Create giver profile first
    createTestProfile({
      id: giverId,
      name: 'Test Giver',
      locality: 'Test City',
      phone_private: '+91 9876543210',
      sms_notifications: true,
    })

    const itemData: CreateItemData = {
      title: 'Test Furniture',
      description: 'A nice piece of furniture',
      category: 'Furniture',
      condition: 'Good',
      locality: 'Test City, Bengaluru',
      pickup_window: 'Weekends 10 AM - 6 PM',
      pickup_instructions_private: 'Ground floor, easy access',
      images: ['https://example.com/image.jpg'],
    }

    const item = mockItems.create(itemData, giverId)

    expect(item).toBeDefined()
    expect(item.id).toBeDefined()
    expect(item.short_code).toBeDefined()
    expect(item.short_code).toHaveLength(6)
    expect(item.title).toBe('Test Furniture')
    expect(item.giver_id).toBe(giverId)
    expect(item.status).toBe('available')
    expect(item.given_at).toBeNull()
  })

  it('should create item with short code for sharing', () => {
    const itemData: CreateItemData = {
      title: 'Shareable Item',
      description: 'Can be shared easily',
      category: 'Electronics',
      condition: 'Like New',
      locality: 'Whitefield, Bengaluru',
      pickup_window: 'Flexible',
      pickup_instructions_private: 'Lobby pickup',
      images: [],
    }

    const item = mockItems.create(itemData, 'giver-123')

    // Short code should be valid
    expect(item.short_code).toMatch(/^[0-9a-zA-Z]{6}$/)

    // Should be retrievable by short code
    const retrieved = mockItems.getById(item.short_code)
    expect(retrieved?.id).toBe(item.id)
  })

  it('should validate item appears in list', () => {
    const itemData: CreateItemData = {
      title: 'Listed Item',
      description: 'Should appear in listings',
      category: 'Books & Study',
      condition: 'Good',
      locality: 'KR Puram, Bengaluru',
      pickup_window: 'Evenings',
      pickup_instructions_private: 'Meet at gate',
      images: [],
    }

    const item = mockItems.create(itemData, 'giver-456')

    const allItems = mockItems.getAll()
    const found = allItems.find(i => i.id === item.id)

    expect(found).toBeDefined()
    expect(found?.title).toBe('Listed Item')
  })

  it('should create multiple items with unique short codes', () => {
    const codes = new Set<string>()

    for (let i = 0; i < 5; i++) {
      const item = mockItems.create({
        title: `Item ${i}`,
        description: 'Test',
        category: 'Other Household',
        condition: 'Fair / Needs Minor Repair',
        locality: 'Test City',
        pickup_window: 'Flexible',
        pickup_instructions_private: 'Test',
        images: [],
      }, 'giver-789')

      codes.add(item.short_code)
    }

    expect(codes.size).toBe(5) // All unique
  })

  it('should include giver information when retrieved', () => {
    const giverId = 'giver-with-profile'

    createTestProfile({
      id: giverId,
      name: 'Profile Giver',
      locality: 'Profile City',
      phone_private: '+91 1234567890',
      sms_notifications: false,
    })

    const item = mockItems.create({
      title: 'Item with Profile',
      description: 'Has giver info',
      category: 'Furniture',
      condition: 'Good',
      locality: 'Profile City',
      pickup_window: 'Weekends',
      pickup_instructions_private: 'Test',
      images: [],
    }, giverId)

    const retrieved = mockItems.getById(item.id)

    expect(retrieved?.giver).toBeDefined()
    expect(retrieved?.giver?.name).toBe('Profile Giver')
  })
})
