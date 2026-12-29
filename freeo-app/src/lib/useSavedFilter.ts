import { useSyncExternalStore } from 'react';

const CHANGED = 'freeo:filter';

export const ALL_LOCATIONS = 'All Locations';

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** A home page filter remembered in this browser and shared by the header and the listings. */
function useSavedFilter(key: string, fallback: string): [string, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) || fallback,
    () => fallback
  );
  return [
    value,
    (next) => {
      localStorage.setItem(key, next);
      window.dispatchEvent(new Event(CHANGED));
    },
  ];
}

export const useLocationFilter = () => useSavedFilter('freeo_selected_location', ALL_LOCATIONS);
export const useSearchFilter = () => useSavedFilter('freeo_search_query', '');
