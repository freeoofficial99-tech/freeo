import { mockVisits } from '../mockData'

describe('mockData - Visits', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
  })

  describe('track', () => {
    it('should track a visit', () => {
      mockVisits.track('item', 'item-123', 'user-123')

      const stats = mockVisits.getStats()
      expect(stats.total_visits).toBeGreaterThan(0)
    })

    it('should track page visit without user', () => {
      mockVisits.track('home')

      const stats = mockVisits.getStats()
      expect(stats.total_visits).toBeGreaterThan(0)
    })
  })

  describe('getStats', () => {
    it('should return visit statistics', () => {
      mockVisits.track('item', 'item-456')
      mockVisits.track('home')

      const stats = mockVisits.getStats()

      expect(stats).toHaveProperty('total_visits')
      expect(stats).toHaveProperty('unique_visitors')
      expect(stats).toHaveProperty('today')
      expect(typeof stats.total_visits).toBe('number')
    })
  })

  describe('getDailyVisits', () => {
    it('should return daily visit data', () => {
      mockVisits.track('item', 'item-789')

      const dailyVisits = mockVisits.getDailyVisits(7)

      expect(Array.isArray(dailyVisits)).toBe(true)
      expect(dailyVisits.length).toBeGreaterThan(0)
      expect(dailyVisits[0]).toHaveProperty('date')
      expect(dailyVisits[0]).toHaveProperty('visits')
    })
  })

  describe('getMostViewedItems', () => {
    it('should return most viewed items', () => {
      mockVisits.track('item', 'popular-item')
      mockVisits.track('item', 'popular-item')
      mockVisits.track('item', 'popular-item')

      const mostViewed = mockVisits.getMostViewedItems(5)

      expect(Array.isArray(mostViewed)).toBe(true)
      if (mostViewed.length > 0) {
        expect(mostViewed[0]).toHaveProperty('item_id')
        expect(mostViewed[0]).toHaveProperty('views')
      }
    })
  })

  describe('getPageBreakdown', () => {
    it('should return page visit breakdown', () => {
      mockVisits.track('home')
      mockVisits.track('item', 'item-999')
      mockVisits.track('profile', 'user-999')

      const breakdown = mockVisits.getPageBreakdown()

      expect(Array.isArray(breakdown)).toBe(true)
      if (breakdown.length > 0) {
        expect(breakdown[0]).toHaveProperty('page')
        expect(breakdown[0]).toHaveProperty('visits')
      }
    })
  })
})
