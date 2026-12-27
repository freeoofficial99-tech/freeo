// Location utilities for filtering items

// City lists organized by tier and state
export const TIER_1_CITIES = [
  'Bengaluru',
  'Chennai',
  'Hyderabad',
  'Coimbatore',
  'Kochi',
  'Visakhapatnam',
];

export const TIER_2_CITIES_BY_STATE = {
  Karnataka: [
    'Mysuru',
    'Mangaluru',
    'Hubballi–Dharwad',
    'Belagavi',
    'Shivamogga',
    'Tumakuru',
    'Kalaburagi',
    'Udupi',
  ],
  'Tamil Nadu': [
    'Madurai',
    'Tiruchirappalli',
    'Salem',
    'Tiruppur',
    'Erode',
    'Vellore',
    'Tirunelveli',
    'Thanjavur',
    'Hosur',
    'Thoothukudi',
  ],
  Kerala: [
    'Thiruvananthapuram',
    'Kozhikode',
    'Thrissur',
    'Kollam',
    'Kannur',
    'Kottayam',
    'Alappuzha',
    'Palakkad',
  ],
  Telangana: [
    'Warangal',
    'Karimnagar',
    'Nizamabad',
    'Khammam',
  ],
  'Andhra Pradesh': [
    'Vijayawada',
    'Guntur',
    'Tirupati',
    'Nellore',
    'Kakinada',
    'Rajahmundry',
    'Kurnool',
    'Amaravati',
  ],
  'Union Territory': [
    'Puducherry',
  ],
};

// Get all cities in flat list (for filtering)
export function getAllCities(): string[] {
  const tier2Cities = Object.values(TIER_2_CITIES_BY_STATE).flat();
  return [...TIER_1_CITIES, ...tier2Cities];
}

export function getLocationFromItem(locality: string): string {
  // Extract city from locality string like "KR Puram, Bengaluru" -> "Bengaluru"
  const parts = locality.split(',');
  if (parts.length > 1) {
    return parts[parts.length - 1].trim();
  }
  return locality.trim();
}

export function filterItemsByLocation(items: any[], selectedLocation: string): any[] {
  if (selectedLocation === 'All Locations') {
    return items;
  }

  if (selectedLocation === 'Current Location') {
    // In production, this would filter by user's actual location
    // For now, return all items
    return items;
  }

  // Filter items by matching city
  return items.filter(item => {
    const itemCity = getLocationFromItem(item.locality);
    return itemCity.toLowerCase().includes(selectedLocation.toLowerCase());
  });
}

// Search filtering
export function filterItemsBySearch(items: any[], searchQuery: string): any[] {
  if (!searchQuery || searchQuery.trim() === '') {
    return items;
  }

  const query = searchQuery.toLowerCase().trim();

  return items.filter(item => {
    // Search in title
    if (item.title?.toLowerCase().includes(query)) return true;

    // Search in description
    if (item.description?.toLowerCase().includes(query)) return true;

    // Search in category
    if (item.category?.toLowerCase().includes(query)) return true;

    // Search in locality
    if (item.locality?.toLowerCase().includes(query)) return true;

    return false;
  });
}

// Save/load location preference
export function saveLocationPreference(location: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('freeo_selected_location', location);
  }
}

export function loadLocationPreference(): string {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('freeo_selected_location') || 'All Locations';
  }
  return 'All Locations';
}

// Save/load search query
export function saveSearchQuery(query: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('freeo_search_query', query);
  }
}

export function loadSearchQuery(): string {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('freeo_search_query') || '';
  }
  return '';
}
