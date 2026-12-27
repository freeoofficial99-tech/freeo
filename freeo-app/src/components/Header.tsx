'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Leaf, MapPin, Search, User, Plus, ChevronDown, Navigation, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { auth, profiles, DEMO_USERS } from '@/lib/data';
import type { Profile } from '@/lib/types';
import {
  saveLocationPreference,
  loadLocationPreference,
  saveSearchQuery,
  loadSearchQuery,
  TIER_1_CITIES,
  TIER_2_CITIES_BY_STATE
} from '@/lib/locationUtils';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

export default function Header() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLocationMenu, setShowLocationMenu] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadUser();
    // Load saved location preference and search query
    const savedLocation = loadLocationPreference();
    const savedSearch = loadSearchQuery();
    setSelectedLocation(savedLocation);
    setSearchQuery(savedSearch);
  }, [pathname]);

  async function loadUser() {
    const userId = await auth.getCurrentUser();
    console.log('🔍 Header loadUser - userId:', userId);
    if (userId) {
      const profile = await profiles.getProfile(userId);
      console.log('🔍 Header loadUser - profile:', profile);
      setCurrentUser(profile);
    } else {
      console.log('🔍 Header loadUser - No userId found');
    }
  }

  async function handleUserSwitch(userId: string) {
    auth.setCurrentUser(userId);
    setShowUserMenu(false);
    window.location.reload();
  }

  async function handleSignOut() {
    await auth.signOut();
    setShowUserMenu(false);
    setCurrentUser(null); // Clear current user state
    // Redirect to auth page and reload to clear all state
    router.push('/auth');
    setTimeout(() => {
      window.location.reload();
    }, 100);
  }

  function handleLocationSelect(location: string) {
    setSelectedLocation(location);
    setShowLocationMenu(false);
    saveLocationPreference(location);

    // Trigger a custom event that the home page can listen to
    window.dispatchEvent(new CustomEvent('locationChange', { detail: location }));
  }

  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    const query = e.target.value;
    setSearchQuery(query);
    saveSearchQuery(query);

    // Trigger search event with debouncing
    window.dispatchEvent(new CustomEvent('searchChange', { detail: query }));
  }

  function handleSearchClear() {
    setSearchQuery('');
    saveSearchQuery('');
    window.dispatchEvent(new CustomEvent('searchChange', { detail: '' }));
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Already dispatching on change, but this handles Enter key
    window.dispatchEvent(new CustomEvent('searchChange', { detail: searchQuery }));
  }

  async function handleUseCurrentLocation() {
    setShowLocationMenu(false);
    if ('geolocation' in navigator) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });

        const location = 'Current Location';
        setSelectedLocation(location);
        saveLocationPreference(location);

        // Trigger location change event
        window.dispatchEvent(new CustomEvent('locationChange', { detail: location }));

        alert(`Location detected: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}\n\nShowing items from all locations (would filter by proximity in production)`);
      } catch (error) {
        alert('Unable to get your location. Please enable location access in your browser.');
      }
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  }

  return (
    <header className="bg-white border-b border-border sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
            <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
              <Leaf className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl">
              <span className="font-medium text-[#2C302E]">free</span>
              <span className="font-bold text-[#4F6D5E]">O</span>
            </span>
          </Link>

          {/* Search Bar (Desktop) */}
          <div className="hidden md:flex flex-1 max-w-xl mx-8">
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Find free furniture, books, electronics..."
                className="w-full pl-10 pr-10 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleSearchClear}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-4">
            {/* Location Dropdown (Desktop) */}
            <div className="hidden md:block relative">
              <button
                onClick={() => setShowLocationMenu(!showLocationMenu)}
                className="flex items-center space-x-1 text-text-muted hover:text-text-primary transition-colors px-3 py-2 rounded-lg hover:bg-background"
              >
                <MapPin className="w-4 h-4" />
                <span className="text-sm font-medium">{selectedLocation}</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              {/* Location Dropdown Menu */}
              {showLocationMenu && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-border py-2 max-h-[32rem] overflow-y-auto">
                  {/* Use Current Location */}
                  <button
                    onClick={handleUseCurrentLocation}
                    className="w-full text-left px-4 py-2.5 hover:bg-background flex items-center space-x-3 text-primary font-medium border-b border-border"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Use Current Location</span>
                  </button>

                  {/* All Locations */}
                  <div className="border-b border-border">
                    <button
                      onClick={() => handleLocationSelect('All Locations')}
                      className={`w-full text-left px-4 py-2 hover:bg-background text-sm transition-colors ${
                        selectedLocation === 'All Locations'
                          ? 'text-primary font-semibold bg-hero'
                          : 'text-text-primary'
                      }`}
                    >
                      All Locations
                    </button>
                  </div>

                  {/* Popular Cities */}
                  <div className="py-2 border-b border-border">
                    <div className="px-4 py-1 text-xs font-semibold text-text-muted uppercase tracking-wide">
                      Popular Cities
                    </div>
                    {TIER_1_CITIES.map((city) => (
                      <button
                        key={city}
                        onClick={() => handleLocationSelect(city)}
                        className={`w-full text-left px-4 py-2 hover:bg-background text-sm transition-colors ${
                          selectedLocation === city
                            ? 'text-primary font-semibold bg-hero'
                            : 'text-text-primary'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>

                  {/* Tier 2 Cities by State */}
                  {Object.entries(TIER_2_CITIES_BY_STATE).map(([state, cities]) => (
                    <div key={state} className="py-2 border-b border-border last:border-0">
                      <div className="px-4 py-1 text-xs font-semibold text-text-muted uppercase tracking-wide">
                        {state}
                      </div>
                      {cities.map((city) => (
                        <button
                          key={city}
                          onClick={() => handleLocationSelect(city)}
                          className={`w-full text-left px-4 py-1.5 hover:bg-background text-sm transition-colors ${
                            selectedLocation === city
                              ? 'text-primary font-semibold bg-hero'
                              : 'text-text-primary'
                          }`}
                        >
                          {city}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* User Menu / Sign In Button */}
            <div className="relative">
              {currentUser ? (
                <>
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="flex items-center space-x-2 px-3 py-2 rounded-lg hover:bg-background transition-colors"
                  >
                    <User className="w-5 h-5 text-text-muted" />
                    <span className="hidden sm:inline text-sm font-medium text-text-primary">
                      {currentUser.name}
                    </span>
                  </button>

                  {/* Dropdown Menu */}
                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-border py-2">
                      <div className="px-4 py-2 border-b border-border">
                        <p className="font-medium text-text-primary">{currentUser.name}</p>
                        <p className="text-sm text-text-muted">{currentUser.locality}</p>
                        <div className="mt-1 flex items-center space-x-4 text-xs text-text-muted">
                          <span>Given: {currentUser.items_passed_on}</span>
                          <span>Received: {currentUser.items_received}</span>
                        </div>
                      </div>
                      <Link
                        href="/profile"
                        className="block px-4 py-2 text-sm text-text-primary hover:bg-background"
                        onClick={() => setShowUserMenu(false)}
                      >
                        My Profile
                      </Link>

                      {/* Admin Dashboard Link (only for admin users) */}
                      {currentUser.is_admin && (
                        <Link
                          href="/admin"
                          className="block px-4 py-2 text-sm text-primary font-medium hover:bg-background"
                          onClick={() => setShowUserMenu(false)}
                        >
                          🛡️ Admin Dashboard
                        </Link>
                      )}

                      <div className="border-t border-border my-2" />

                      {/* Demo User Switcher - Only in Mock Mode */}
                      {USE_MOCK && (
                        <div className="px-4 py-2">
                          <p className="text-xs font-medium text-text-muted mb-2">Switch Demo User:</p>
                          <button
                            onClick={() => handleUserSwitch(DEMO_USERS.PRIYA)}
                            className="block w-full text-left px-2 py-1 text-sm rounded hover:bg-background"
                          >
                            Priya Sharma
                          </button>
                          <button
                            onClick={() => handleUserSwitch(DEMO_USERS.RAHUL)}
                            className="block w-full text-left px-2 py-1 text-sm rounded hover:bg-background"
                          >
                            Rahul Kumar
                          </button>
                          <button
                            onClick={() => handleUserSwitch(DEMO_USERS.ANJALI)}
                            className="block w-full text-left px-2 py-1 text-sm rounded hover:bg-background"
                          >
                            Anjali Reddy
                          </button>
                        </div>
                      )}

                      <div className="border-t border-border mt-2" />
                      <button
                        onClick={handleSignOut}
                        className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-background"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  href="/auth"
                  className="flex items-center space-x-2 px-4 py-2 rounded-lg border-2 border-primary text-primary hover:bg-hero transition-colors font-medium"
                >
                  <User className="w-5 h-5" />
                  <span className="hidden sm:inline text-sm">Sign In</span>
                </Link>
              )}
            </div>

            {/* Post Ad Button */}
            <Link
              href="/post"
              className="flex items-center space-x-2 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">Post Ad</span>
            </Link>
          </div>
        </div>

        {/* Mobile Search & Location */}
        <div className="md:hidden pb-3 space-y-2">
          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search free items..."
              className="w-full pl-10 pr-10 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleSearchClear}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>

          {/* Mobile Location */}
          <div className="relative">
            <button
              onClick={() => setShowLocationMenu(!showLocationMenu)}
              className="w-full flex items-center justify-between px-3 py-2 border border-border rounded-lg hover:bg-background transition-colors"
            >
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-text-muted" />
                <span className="text-sm font-medium text-text-primary">{selectedLocation}</span>
              </div>
              <ChevronDown className="w-4 h-4 text-text-muted" />
            </button>

            {/* Mobile Location Dropdown */}
            {showLocationMenu && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-lg shadow-lg border border-border py-2 max-h-[28rem] overflow-y-auto z-50">
                {/* Use Current Location */}
                <button
                  onClick={handleUseCurrentLocation}
                  className="w-full text-left px-4 py-2.5 hover:bg-background flex items-center space-x-3 text-primary font-medium border-b border-border"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Use Current Location</span>
                </button>

                {/* All Locations */}
                <div className="border-b border-border">
                  <button
                    onClick={() => handleLocationSelect('All Locations')}
                    className={`w-full text-left px-4 py-2 hover:bg-background text-sm transition-colors ${
                      selectedLocation === 'All Locations'
                        ? 'text-primary font-semibold bg-hero'
                        : 'text-text-primary'
                    }`}
                  >
                    All Locations
                  </button>
                </div>

                {/* Popular Cities */}
                <div className="py-2 border-b border-border">
                  <div className="px-4 py-1 text-xs font-semibold text-text-muted uppercase tracking-wide">
                    Popular Cities
                  </div>
                  {TIER_1_CITIES.map((city) => (
                    <button
                      key={city}
                      onClick={() => handleLocationSelect(city)}
                      className={`w-full text-left px-4 py-2 hover:bg-background text-sm transition-colors ${
                        selectedLocation === city
                          ? 'text-primary font-semibold bg-hero'
                          : 'text-text-primary'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>

                {/* Tier 2 Cities by State */}
                {Object.entries(TIER_2_CITIES_BY_STATE).map(([state, cities]) => (
                  <div key={state} className="py-2 border-b border-border last:border-0">
                    <div className="px-4 py-1 text-xs font-semibold text-text-muted uppercase tracking-wide">
                      {state}
                    </div>
                    {cities.map((city) => (
                      <button
                        key={city}
                        onClick={() => handleLocationSelect(city)}
                        className={`w-full text-left px-4 py-1.5 hover:bg-background text-sm transition-colors ${
                          selectedLocation === city
                            ? 'text-primary font-semibold bg-hero'
                            : 'text-text-primary'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

