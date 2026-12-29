// User registration integration test
import { mockProfiles } from '@/lib/data/mockData'
import { createTestProfile } from '@/lib/data/testProfile'

describe('User Registration', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should register a new user', () => {
    const user = createTestProfile({
      name: 'New User',
      locality: 'Registration City',
      phone_private: '+91 9999999999',
      sms_notifications: true,
    })

    expect(user.id).toBeDefined()
    expect(user.name).toBe('New User')
    expect(user.items_passed_on).toBe(0)
    expect(user.items_received).toBe(0)
  })

  it('should retrieve registered user', () => {
    const user = createTestProfile({
      name: 'Retrievable User',
      locality: 'Test City',
      phone_private: '+91 8888888888',
      sms_notifications: false,
    })

    const found = mockProfiles.getProfile(user.id)
    expect(found).toBeDefined()
    expect(found?.name).toBe('Retrievable User')
  })
})
