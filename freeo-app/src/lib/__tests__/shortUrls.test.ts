// Tests for Short URL utilities
import { generateShortCode, isShortCode } from '../utils';

describe('Short URL Utils', () => {
  describe('generateShortCode', () => {
    it('should generate a 6-character code', () => {
      const code = generateShortCode();
      expect(code).toHaveLength(6);
    });

    it('should only contain alphanumeric characters', () => {
      const code = generateShortCode();
      expect(code).toMatch(/^[0-9a-zA-Z]{6}$/);
    });

    it('should generate unique codes', () => {
      const codes = new Set();
      for (let i = 0; i < 100; i++) {
        codes.add(generateShortCode());
      }
      // Should have at least 95+ unique codes out of 100
      expect(codes.size).toBeGreaterThan(95);
    });

    it('should use all character types (numbers, lowercase, uppercase)', () => {
      const codes = Array.from({ length: 50 }, () => generateShortCode()).join('');
      expect(codes).toMatch(/[0-9]/); // Has numbers
      expect(codes).toMatch(/[a-z]/); // Has lowercase
      expect(codes).toMatch(/[A-Z]/); // Has uppercase
    });
  });

  describe('isShortCode', () => {
    it('should return true for valid 6-character alphanumeric codes', () => {
      expect(isShortCode('abc123')).toBe(true);
      expect(isShortCode('ABC123')).toBe(true);
      expect(isShortCode('xK9mP2')).toBe(true);
      expect(isShortCode('000000')).toBe(true);
      expect(isShortCode('zZzZzZ')).toBe(true);
    });

    it('should return false for invalid codes', () => {
      expect(isShortCode('abc12')).toBe(false);  // Too short
      expect(isShortCode('abc1234')).toBe(false); // Too long
      expect(isShortCode('abc-12')).toBe(false);  // Has hyphen
      expect(isShortCode('abc 12')).toBe(false);  // Has space
      expect(isShortCode('abc@12')).toBe(false);  // Has special char
      expect(isShortCode('')).toBe(false);         // Empty
      expect(isShortCode('ABC')).toBe(false);      // Too short
    });

    it('should return false for UUIDs', () => {
      expect(isShortCode('a1111111-1111-1111-1111-111111111111')).toBe(false);
      expect(isShortCode('550e8400-e29b-41d4-a916-446655440000')).toBe(false);
    });

    it('should be case-sensitive but accept mixed case', () => {
      expect(isShortCode('AbCdEf')).toBe(true);
      expect(isShortCode('ABCDEF')).toBe(true);
      expect(isShortCode('abcdef')).toBe(true);
      expect(isShortCode('123456')).toBe(true);
    });
  });
});
