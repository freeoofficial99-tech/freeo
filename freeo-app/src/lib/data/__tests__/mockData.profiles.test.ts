import { mockProfiles } from '../mockData'
import { createTestProfile } from '@/lib/data/testProfile'

describe('mockData - Profiles CRUD', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
  })

  describe('create', () => {
    it('should create a new profile', () => {
      const profile = createTestProfile({
        name: 'Test User',
        locality: 'Test City',
        phone_private: '+91 9876543210',
        sms_notifications: true,
      })

      expect(profile.id).toBeDefined()
      expect(profile.name).toBe('Test User')
      expect(profile.items_passed_on).toBe(0)
      expect(profile.items_received).toBe(0)
    })

    it('should create profile with custom ID', () => {
      const customId = 'custom-user-id'
      const profile = createTestProfile({
        id: customId,
        name: 'Custom User',
        locality: 'Custom City',
        phone_private: '+91 1234567890',
        sms_notifications: false,
      })

      expect(profile.id).toBe(customId)
    })
  })

  describe('getById', () => {
    it('should return profile by ID', () => {
      const created = createTestProfile({
        name: 'Find Me',
        locality: 'Find City',
        phone_private: '+91 5555555555',
        sms_notifications: true,
      })

      const found = mockProfiles.getProfile(created.id)
      expect(found).toBeDefined()
      expect(found?.name).toBe('Find Me')
    })

    it('should return null for non-existent ID', () => {
      const profile = mockProfiles.getProfile('does-not-exist')
      expect(profile).toBeNull()
    })
  })

  describe('update', () => {
    it('should update profile fields', () => {
      const profile = createTestProfile({
        name: 'Old Name',
        locality: 'Old City',
        phone_private: '+91 1111111111',
        sms_notifications: true,
      })

      const updated = mockProfiles.updateProfile(profile.id, {
        name: 'New Name',
        locality: 'New City',
      })

      expect(updated?.name).toBe('New Name')
      expect(updated?.locality).toBe('New City')
      expect(updated?.phone_private).toBe('+91 1111111111') // Unchanged
    })
  })

  describe('incrementStats', () => {
    it('should increment items_passed_on', () => {
      const profile = createTestProfile({
        name: 'Stats User',
        locality: 'Stats City',
        phone_private: '+91 2222222222',
        sms_notifications: false,
      })

      mockProfiles.incrementPassedOn(profile.id)

      const updated = mockProfiles.getProfile(profile.id)
      expect(updated?.items_passed_on).toBe(1)
    })

    it('should increment items_received', () => {
      const profile = createTestProfile({
        name: 'Receiver',
        locality: 'Receiver City',
        phone_private: '+91 3333333333',
        sms_notifications: true,
      })

      mockProfiles.incrementReceived(profile.id)

      const updated = mockProfiles.getProfile(profile.id)
      expect(updated?.items_received).toBe(1)
    })
  })
})
