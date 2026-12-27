import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

// Validate credentials
if (!supabaseUrl || !supabasePublishableKey) {
  console.error('Missing Supabase credentials:', {
    hasUrl: !!supabaseUrl,
    hasKey: !!supabasePublishableKey,
  });
}

// Log key format for debugging (only in development)
if (process.env.NODE_ENV === 'development' && supabasePublishableKey) {
  const keyFormat = supabasePublishableKey.startsWith('eyJ')
    ? 'JWT format (legacy)'
    : supabasePublishableKey.startsWith('sb_')
    ? 'New sb_ format'
    : 'Unknown format';
  console.log('🔑 Supabase Key Format:', keyFormat);
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});
