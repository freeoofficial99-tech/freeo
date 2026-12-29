// Utility functions for Freeo

// Generate a short, URL-safe alphanumeric code (6 characters)
// Uses base62 encoding (0-9, a-z, A-Z) for maximum compactness
export function generateShortCode(): string {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// Check if a string is a short code format (6 alphanumeric characters)
export function isShortCode(str: string): boolean {
  return /^[0-9a-zA-Z]{6}$/.test(str);
}

// Format relative time (e.g., "2h ago", "3 days ago")
export function getRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return date.toLocaleDateString();
}

// Get WhatsApp link
export function getWhatsAppLink(phoneNumber: string): string {
  // Remove all non-digit characters
  const cleanNumber = phoneNumber.replace(/\D/g, '');
  // WhatsApp needs a country code; a bare 10-digit number is an Indian mobile.
  return `https://wa.me/${cleanNumber.length === 10 ? `91${cleanNumber}` : cleanNumber}`;
}

// Get phone call link
export function getPhoneLink(phoneNumber: string): string {
  return `tel:${phoneNumber}`;
}

// Categories list
export const CATEGORIES = [
  'All Items',
  'Furniture',
  'Electronics',
  'Books & Study',
  'Home & Kitchen',
  'Kids & Toys',
  'Clothes & Accessories',
  'Sports & Bicycles',
  'Other Household',
] as const;

// Condition options
export const CONDITIONS = ['Like New', 'Good', 'Fair / Needs Minor Repair'] as const;

// Report reasons
export const REPORT_REASONS = [
  'Asked for money/scam',
  'Reseller/hoarder',
  'No-show',
  'Inappropriate content',
  'Other',
] as const;

// Locations/Cities (can be expanded)
export const LOCATIONS = [
  'All Locations',
  'Bengaluru',
  'Coimbatore',
  'Mumbai',
  'Delhi',
  'Pune',
  'Chennai',
  'Hyderabad',
] as const;

// Validate phone number (simple validation)
export function isValidPhone(phone: string): boolean {
  // Simple validation for Indian phone numbers
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10 || (cleaned.length === 12 && cleaned.startsWith('91'));
}

// Truncate text with ellipsis
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}
