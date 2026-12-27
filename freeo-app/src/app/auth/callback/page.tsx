'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { profiles } from '@/lib/data';

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Get the session from the URL hash
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          console.error('Auth callback error:', error);
          alert('Authentication failed. Please try again.');
          router.push('/auth');
          return;
        }

        if (session?.user) {
          const user = session.user;

          // Check if profile exists
          let profile = await profiles.getProfile(user.id);

          if (!profile) {
            // Create profile for new Google user
            profile = await profiles.createProfile({
              id: user.id,
              name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
              email: user.email || null,
              locality: null,
              phone_private: null,
              items_passed_on: 0,
              items_received: 0,
              is_admin: false,
              created_at: new Date().toISOString(),
            });
          }

          // Store user ID in localStorage (since we're using localStorage auth)
          if (typeof window !== 'undefined') {
            localStorage.setItem('currentUserId', user.id);
          }

          // Redirect to home page
          router.push('/');
        } else {
          // No session found
          router.push('/auth');
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        alert('Authentication failed. Please try again.');
        router.push('/auth');
      }
    };

    handleCallback();
  }, [router]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-text-muted">Completing sign-in...</p>
      </div>
    </div>
  );
}
