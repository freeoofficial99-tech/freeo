'use client';

import { useState, useEffect } from 'react';
import FreeBanner from '@/components/FreeBanner';
import CategoryBar from '@/components/CategoryBar';
import ListingCard from '@/components/ListingCard';
import { items, auth, visits, activity } from '@/lib/data';
import type { Item } from '@/lib/types';
import { filterItemsByLocation, filterItemsBySearch, loadLocationPreference, loadSearchQuery } from '@/lib/locationUtils';

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [searchQuery, setSearchQuery] = useState('');
  const [itemsList, setItemsList] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Track home page visit and daily activity on mount
  useEffect(() => {
    const trackVisit = async () => {
      const userId = await auth.getCurrentUser();
      await visits.track('home', undefined, userId || undefined);

      // Track daily activity for logged-in users (non-blocking)
      if (userId) {
        activity.trackDailyActivity(userId);
      }
    };
    trackVisit();
  }, []);

  // Force reload on every component mount (when navigating back)
  useEffect(() => {
    console.log('🔄 Home page mounted, forcing item reload...');
    setRefreshTrigger(prev => prev + 1);
  }, []);

  useEffect(() => {
    // Load saved preferences
    const savedLocation = loadLocationPreference();
    const savedSearch = loadSearchQuery();
    setSelectedLocation(savedLocation);
    setSearchQuery(savedSearch);

    // Listen for location changes from Header
    const handleLocationChange = (event: CustomEvent) => {
      setSelectedLocation(event.detail);
    };

    // Listen for search changes from Header
    const handleSearchChange = (event: CustomEvent) => {
      setSearchQuery(event.detail);
    };

    window.addEventListener('locationChange', handleLocationChange as EventListener);
    window.addEventListener('searchChange', handleSearchChange as EventListener);

    // Reload items when page becomes visible (user navigates back)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log('👁️ Page became visible, refreshing items...');
        setRefreshTrigger(prev => prev + 1);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('locationChange', handleLocationChange as EventListener);
      window.removeEventListener('searchChange', handleSearchChange as EventListener);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    loadItems();
  }, [selectedCategory, selectedLocation, searchQuery, refreshTrigger]);

  async function loadItems() {
    setLoading(true);
    setError(null);
    try {
      let data = await items.getAll({ category: selectedCategory });

      console.log('📦 Initial items loaded:', data.length);
      console.log('🔍 Search query:', searchQuery);
      console.log('📍 Selected location:', selectedLocation);

      // Apply search filter first
      if (searchQuery) {
        data = filterItemsBySearch(data, searchQuery);
        console.log('After search filter:', data.length);
      }

      // Then apply location filter
      const beforeLocationFilter = data.length;
      data = filterItemsByLocation(data, selectedLocation);
      console.log('After location filter:', data.length, '(was', beforeLocationFilter, ')');

      if (data.length === 0 && beforeLocationFilter > 0) {
        console.warn('⚠️ Location filter removed all items! Check if items have locality set.');
      }

      setItemsList(data);
    } catch (error) {
      console.error('Error loading items:', error);
      setError('Failed to load items. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Banner */}
      <FreeBanner />

      {/* Category Filter */}
      <CategoryBar selected={selectedCategory} onSelect={setSelectedCategory} />

      {/* Listings Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="listings">
        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-lg text-text-muted">Loading free items...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-600 text-lg mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-primary hover:bg-primary-hover text-white px-6 py-2 rounded-lg font-medium transition-colors"
            >
              Reload Page
            </button>
          </div>
        ) : itemsList.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-text-muted text-lg">No items found in this category.</p>
            <button
              onClick={() => setSelectedCategory('All Items')}
              className="mt-4 text-primary hover:underline"
            >
              View all items
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-text-primary">
                  {itemsList.length} Free Items Available
                  {selectedCategory !== 'All Items' && ` in ${selectedCategory}`}
                  {selectedLocation !== 'All Locations' && (
                    <span className="text-primary"> • {selectedLocation}</span>
                  )}
                </h2>
                <p className="text-sm text-text-muted mt-1">
                  {searchQuery && (
                    <span>
                      Searching for "{searchQuery}"
                      {selectedLocation !== 'All Locations' && ` in ${selectedLocation}`}
                    </span>
                  )}
                  {!searchQuery && selectedLocation === 'All Locations' && 'Showing items from all locations'}
                  {!searchQuery && selectedLocation !== 'All Locations' && `Filtered by ${selectedLocation}`}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
              {itemsList.map((item) => (
                <ListingCard key={item.id} item={item} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
