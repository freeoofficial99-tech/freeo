'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Leaf, MapPin, Search, User, Plus, ChevronDown, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { auth, profiles, switchDemoUser, DEMO_USERS, USE_MOCK } from '@/lib/data';
import type { Profile } from '@/lib/types';
import { ALL_LOCATIONS, useLocationFilter, useSearchFilter } from '@/lib/useSavedFilter';
import CityOptions from './CityOptions';
import { errorText, toast } from './Toaster';

const MENU_ITEM = 'flex min-h-11 w-full items-center px-4 text-left hover:bg-background';
const DEMO_MEMBERS = [
  [DEMO_USERS.PRIYA, 'Priya Sharma'],
  [DEMO_USERS.RAHUL, 'Rahul Kumar'],
  [DEMO_USERS.ANJALI, 'Anjali Reddy'],
] as const;

export default function Header() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const isHome = pathname === '/';

  useEffect(() => {
    let current = true;
    (async () => {
      const userId = await auth.getCurrentUser();
      const profile = userId ? await profiles.getProfile(userId) : null;
      if (current) setCurrentUser(profile);
    })().catch(() => undefined); // The page itself reports loading problems.
    return () => {
      current = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  async function handleSignOut() {
    setMenuOpen(false);
    try {
      await auth.signOut();
      setCurrentUser(null);
      router.push('/');
      toast('You are signed out.');
    } catch (error) {
      toast(errorText(error), 'error');
    }
  }

  return (
    <header className="relative z-50 border-b border-border bg-white md:sticky md:top-0">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-2 md:gap-6">
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Freeo home">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary">
              <Leaf className="size-6 text-white" aria-hidden />
            </span>
            <span className="text-2xl font-medium">free<span className="font-bold text-primary">O</span></span>
          </Link>

          <div className="hidden min-w-0 flex-1 md:block"><Filters /></div>

          <div className="flex shrink-0 items-center gap-2">
            {currentUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen(!menuOpen)}
                  aria-expanded={menuOpen}
                  aria-label={`Your account, ${currentUser.name}`}
                  className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-medium hover:bg-background"
                >
                  <User className="size-5" aria-hidden />
                  <span className="max-w-20 truncate sm:max-w-32">{currentUser.name.split(' ')[0]}</span>
                  <ChevronDown className="size-4 text-text-muted" aria-hidden />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0" onClick={() => setMenuOpen(false)} />
                    <div className="card absolute right-0 mt-2 w-64 overflow-hidden py-2 shadow-lg">
                      <div className="border-b border-border px-4 pb-3 pt-1">
                        <p className="font-semibold">{currentUser.name}</p>
                        <p className="mt-1 text-sm text-text-muted">
                          Items Given: {currentUser.items_passed_on} · Items Received: {currentUser.items_received}
                        </p>
                      </div>
                      <Link href="/profile" className={MENU_ITEM} onClick={() => setMenuOpen(false)}>
                        My posts and requests
                      </Link>
                      {currentUser.is_admin && (
                        <Link href="/admin" className={MENU_ITEM} onClick={() => setMenuOpen(false)}>
                          Admin dashboard
                        </Link>
                      )}
                      {USE_MOCK && (
                        <div className="border-t border-border py-2">
                          <p className="px-4 py-1 text-sm text-text-muted">Demo mode: act as</p>
                          {DEMO_MEMBERS.map(([id, name]) => (
                            <button
                              key={id}
                              type="button"
                              className={MENU_ITEM}
                              onClick={() => {
                                switchDemoUser(id);
                                window.location.reload();
                              }}
                            >
                              {name}
                            </button>
                          ))}
                        </div>
                      )}
                      <button type="button" onClick={handleSignOut} className={`${MENU_ITEM} border-t border-border text-danger`}>
                        Sign out
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link href="/auth" className="flex min-h-11 items-center rounded-lg px-3 font-semibold text-primary hover:bg-hero">
                Sign in
              </Link>
            )}
            <Link href="/post" className="btn btn-primary px-3 sm:px-4">
              <Plus className="size-5" aria-hidden />
              Post Ad
            </Link>
          </div>
        </div>

        {/* On phones the filters only appear where they apply. */}
        {isHome && <div className="pb-3 md:hidden"><Filters /></div>}
      </div>
    </header>
  );
}

function Filters() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useSearchFilter();
  const [location, setLocation] = useLocationFilter();
  const showResults = () => {
    if (pathname !== '/') router.push('/');
  };

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur(); // Closes the phone keyboard.
        showResults();
      }}
      className="flex gap-2"
    >
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-text-muted" aria-hidden />
        <input
          type="text"
          enterKeyHint="search"
          aria-label="Search free items"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search items"
          className="input pl-10 pr-10"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Clear search"
            className="absolute right-0 top-0 flex size-11 items-center justify-center text-text-muted hover:text-text-primary"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      <div className="relative w-36 shrink-0 lg:w-48">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
        <select
          aria-label="Location"
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            showResults();
          }}
          className="input appearance-none truncate pl-9 pr-8"
        >
          <option value={ALL_LOCATIONS}>All cities</option>
          <CityOptions />
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-text-muted" aria-hidden />
      </div>
    </form>
  );
}
