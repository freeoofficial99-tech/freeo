'use client';

import { useState, useEffect, useMemo } from 'react';
import { PackageOpen } from 'lucide-react';
import Link from 'next/link';
import FreeBanner from '@/components/FreeBanner';
import CategoryBar from '@/components/CategoryBar';
import ListingCard, { ListingCardSkeleton } from '@/components/ListingCard';
import { items, auth, visits } from '@/lib/data';
import type { Item } from '@/lib/types';
import { filterItemsByLocation, filterItemsBySearch } from '@/lib/locationUtils';
import { ALL_LOCATIONS, useLocationFilter, useSearchFilter } from '@/lib/useSavedFilter';

const ALL_ITEMS = 'All Items';
const STATUS_ORDER = ['available', 'reserved', 'passed_on'];

export default function HomePage() {
  const [category, setCategory] = useState(ALL_ITEMS);
  const [location, setLocation] = useLocationFilter();
  const [search, setSearch] = useSearchFilter();
  const [allItems, setAllItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    auth
      .getCurrentUser()
      .then((userId) => visits.track('home', undefined, userId || undefined))
      .catch(() => undefined);
  }, []);

  // Loads on arrival and refreshes quietly whenever the tab is shown again.
  useEffect(() => {
    const load = () =>
      items.getAll().then(
        (data) => {
          setAllItems(data);
          setFailed(false);
        },
        () => setFailed(true)
      );
    const refresh = () => {
      if (document.visibilityState === 'visible') load();
    };
    load();
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  const shown = useMemo(() => {
    if (!allItems) return [];
    const inCategory = category === ALL_ITEMS ? allItems : allItems.filter((item) => item.category === category);
    return filterItemsByLocation(filterItemsBySearch(inCategory, search), location).toSorted(
      (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
    );
  }, [allItems, category, search, location]);

  const available = shown.filter((item) => item.status === 'available').length;
  const filtered = category !== ALL_ITEMS || location !== ALL_LOCATIONS || search.trim() !== '';
  const clearFilters = () => {
    setCategory(ALL_ITEMS);
    setLocation(ALL_LOCATIONS);
    setSearch('');
  };

  return (
    <>
      <FreeBanner />
      <CategoryBar selected={category} onSelect={setCategory} />

      <section aria-label="Listings" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {allItems ? (
          <>
            {shown.length > 0 && (
              <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-x-4">
                <h2 className="text-lg font-semibold" aria-live="polite">
                  {available} {available === 1 ? 'item' : 'items'} available
                  {category !== ALL_ITEMS && ` in ${category}`}
                  {location !== ALL_LOCATIONS && ` near ${location}`}
                </h2>
                {filtered && (
                  <button type="button" onClick={clearFilters} className="min-h-11 font-medium text-primary underline underline-offset-4">
                    Clear filters
                  </button>
                )}
              </div>
            )}
            {shown.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {shown.map((item) => <ListingCard key={item.id} item={item} />)}
              </div>
            ) : (
              <div className="mx-auto max-w-md py-12 text-center">
                <PackageOpen className="mx-auto mb-3 size-10 text-primary" aria-hidden />
                <h2 className="text-xl font-semibold">{filtered ? 'No items match' : 'Nothing listed yet'}</h2>
                <p className="mt-1 text-text-muted">
                  {filtered ? 'Try another category, city or search word.' : 'Be the first to pass something on.'}
                </p>
                {filtered ? (
                  <button type="button" onClick={clearFilters} className="btn btn-primary mt-5">Show all items</button>
                ) : (
                  <Link href="/post" className="btn btn-primary mt-5">Post a free item</Link>
                )}
              </div>
            )}
          </>
        ) : failed ? (
          <div role="alert" className="py-12 text-center">
            <h2 className="text-xl font-semibold">Listings couldn&apos;t be loaded</h2>
            <p className="mt-1 text-text-muted">Check your connection, then try again.</p>
            <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-5">Try again</button>
          </div>
        ) : (
          <div role="status" aria-label="Loading items" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => <ListingCardSkeleton key={i} />)}
          </div>
        )}
      </section>
    </>
  );
}
