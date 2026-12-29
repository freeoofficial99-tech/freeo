// Test helper: a demo-mode member with sensible defaults.
import type { Profile } from '../types';
import { mockProfiles } from './mockData';

export function createTestProfile(data: Partial<Profile>): Profile {
  return mockProfiles.createProfile({
    id: `test-${Math.random().toString(36).slice(2)}`,
    name: 'Test Member',
    locality: null,
    phone_private: null,
    items_passed_on: 0,
    items_received: 0,
    created_at: new Date().toISOString(),
    ...data,
  });
}
