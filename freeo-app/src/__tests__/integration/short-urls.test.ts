// Integration tests for Short URL functionality
import { mockItems } from '@/lib/data/mockData';

describe('Short URL Integration Tests', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  describe('Item Creation with Short Codes', () => {
    it('should create item with unique short code', () => {
      const itemData = {
        title: 'Test Item',
        description: 'Test description',
        category: 'Furniture',
        condition: 'Good' as const,
        locality: 'Test City',
        pickup_window: 'Weekends',
        pickup_instructions_private: 'Ground floor',
        images: [],
      };

      const newItem = mockItems.create(itemData, 'test-user-id');

      expect(newItem.short_code).toBeDefined();
      expect(newItem.short_code).toHaveLength(6);
      expect(newItem.short_code).toMatch(/^[0-9a-zA-Z]{6}$/);
    });

    it('should create multiple items with unique short codes', () => {
      const codes = new Set<string>();

      for (let i = 0; i < 10; i++) {
        const item = mockItems.create(
          {
            title: `Test Item ${i}`,
            description: 'Test',
            category: 'Furniture',
            condition: 'Good' as const,
            locality: 'Test City',
            pickup_window: 'Weekends',
            pickup_instructions_private: 'Test',
            images: [],
          },
          'test-user-id'
        );
        codes.add(item.short_code);
      }

      // All codes should be unique
      expect(codes.size).toBe(10);
    });

    it('should include both id and short_code in created item', () => {
      const item = mockItems.create(
        {
          title: 'Test Item',
          description: 'Test',
          category: 'Furniture',
          condition: 'Good' as const,
          locality: 'Test City',
          pickup_window: 'Weekends',
          pickup_instructions_private: 'Test',
          images: [],
        },
        'test-user-id'
      );

      expect(item.id).toBeDefined();
      expect(item.short_code).toBeDefined();
      expect(item.id).not.toBe(item.short_code);
      expect(item.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/); // UUID format
      expect(item.short_code).toMatch(/^[0-9a-zA-Z]{6}$/);
    });
  });

  describe('Item Lookup by Short Code', () => {
    it('should find item by short code', () => {
      const item = mockItems.create(
        {
          title: 'Test Item',
          description: 'Test',
          category: 'Furniture',
          condition: 'Good' as const,
          locality: 'Test City',
          pickup_window: 'Weekends',
          pickup_instructions_private: 'Test',
          images: [],
        },
        'test-user-id'
      );

      const foundItem = mockItems.getById(item.short_code);

      expect(foundItem).toBeDefined();
      expect(foundItem?.id).toBe(item.id);
      expect(foundItem?.title).toBe('Test Item');
    });

    it('should find item by UUID (backward compatibility)', () => {
      const item = mockItems.create(
        {
          title: 'Test Item',
          description: 'Test',
          category: 'Furniture',
          condition: 'Good' as const,
          locality: 'Test City',
          pickup_window: 'Weekends',
          pickup_instructions_private: 'Test',
          images: [],
        },
        'test-user-id'
      );

      const foundItem = mockItems.getById(item.id);

      expect(foundItem).toBeDefined();
      expect(foundItem?.id).toBe(item.id);
      expect(foundItem?.short_code).toBe(item.short_code);
    });

    it('should return null for non-existent short code', () => {
      const foundItem = mockItems.getById('xyz999');
      expect(foundItem).toBeNull();
    });

    it('should differentiate between similar short codes', () => {
      const item1 = mockItems.create(
        {
          title: 'Item 1',
          description: 'Test',
          category: 'Furniture',
          condition: 'Good' as const,
          locality: 'Test City',
          pickup_window: 'Weekends',
          pickup_instructions_private: 'Test',
          images: [],
        },
        'test-user-id'
      );

      const item2 = mockItems.create(
        {
          title: 'Item 2',
          description: 'Test',
          category: 'Electronics',
          condition: 'Like New' as const,
          locality: 'Test City',
          pickup_window: 'Weekends',
          pickup_instructions_private: 'Test',
          images: [],
        },
        'test-user-id'
      );

      const found1 = mockItems.getById(item1.short_code);
      const found2 = mockItems.getById(item2.short_code);

      expect(found1?.title).toBe('Item 1');
      expect(found2?.title).toBe('Item 2');
      expect(found1?.id).not.toBe(found2?.id);
    });
  });

  describe('Short Code Migration', () => {
    it('should not break existing functionality', () => {
      const items = mockItems.getAll();

      items.forEach(item => {
        expect(item.short_code).toBeDefined();
        expect(item.short_code).toHaveLength(6);
        expect(item.short_code).toMatch(/^[0-9a-zA-Z]{6}$/);
      });
    });

    it('should maintain referential integrity', () => {
      const item = mockItems.create(
        {
          title: 'Test Item',
          description: 'Test',
          category: 'Furniture',
          condition: 'Good' as const,
          locality: 'Test City',
          pickup_window: 'Weekends',
          pickup_instructions_private: 'Test',
          images: [],
        },
        'test-user-id'
      );

      // Lookup by ID
      const foundById = mockItems.getById(item.id);
      // Lookup by short_code
      const foundByCode = mockItems.getById(item.short_code);

      // Both should return the same item
      expect(foundById?.id).toBe(foundByCode?.id);
      expect(foundById?.short_code).toBe(foundByCode?.short_code);
    });
  });

  describe('Short Code Collision Handling', () => {
    it('should handle collision by regenerating code', () => {
      // This is a stress test - create many items and ensure no collisions
      const codes = new Set<string>();
      const items = [];

      for (let i = 0; i < 50; i++) {
        const item = mockItems.create(
          {
            title: `Item ${i}`,
            description: 'Test',
            category: 'Furniture',
            condition: 'Good' as const,
            locality: 'Test City',
            pickup_window: 'Weekends',
            pickup_instructions_private: 'Test',
            images: [],
          },
          'test-user-id'
        );
        items.push(item);
        codes.add(item.short_code);
      }

      // All short codes must be unique
      expect(codes.size).toBe(50);

      // Each item should be retrievable by its short code
      items.forEach(item => {
        const found = mockItems.getById(item.short_code);
        expect(found?.id).toBe(item.id);
      });
    });
  });
});
