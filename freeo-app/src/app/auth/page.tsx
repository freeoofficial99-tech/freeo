'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Leaf, Mail, Lock, User, ArrowRight, Smartphone } from 'lucide-react';
import { auth, profiles, DEMO_USERS } from '@/lib/data';

type AuthMode = 'email' | 'phone' | 'otp';

export default function AuthPage() {
  const router = useRouter();
  const [isSignIn, setIsSignIn] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>('email');

  // Email/Password fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Phone/OTP fields
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [isNewPhoneUser, setIsNewPhoneUser] = useState(false);
  const [phoneUserName, setPhoneUserName] = useState('');

  const [loading, setLoading] = useState(false);

  async function handleDemoSignIn(userId: string, userName: string) {
    setLoading(true);
    auth.setCurrentUser(userId);

    setTimeout(() => {
      router.push('/');
    }, 500);
  }

  async function handleGoogleSignIn() {
    setLoading(true);

    try {
      // Use Supabase OAuth for Google sign-in
      const { supabase } = await import('@/lib/supabase/client');

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        console.error('Google sign-in error:', error);
        alert('Failed to sign in with Google. Please try again.');
        setLoading(false);
      }
      // If successful, Supabase will redirect to Google OAuth page
    } catch (error) {
      console.error('Google sign-in error:', error);
      alert('Failed to sign in with Google. Please try again.');
      setLoading(false);
    }
  }

  async function handleSendOtp() {
    if (!phoneNumber || phoneNumber.length < 10) {
      alert('Please enter a valid 10-digit phone number');
      return;
    }

    setLoading(true);

    // Simulate OTP generation
    const mockOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(mockOtp);

    setTimeout(() => {
      setOtpSent(true);
      setLoading(false);

      // Show OTP in demo mode (in production, this would be sent via SMS)
      alert(`Demo Mode: Your OTP is ${mockOtp}\n\nIn production, this would be sent to your phone via SMS.`);
    }, 1500);
  }

  async function handleVerifyOtp() {
    if (!otp) {
      alert('Please enter the OTP');
      return;
    }

    if (otp !== generatedOtp) {
      alert('Invalid OTP. Please try again.');
      return;
    }

    setLoading(true);

    // Check if user exists with this phone number
    const allProfiles = await profiles.getAllProfiles();
    const existingUser = allProfiles.find(p => p.phone_private === phoneNumber);

    if (existingUser) {
      // Existing user - sign them in directly
      auth.setCurrentUser(existingUser.id);
      setTimeout(() => {
        router.push('/');
      }, 500);
    } else {
      // New user - ask for their name
      setIsNewPhoneUser(true);
      setOtpVerified(true);
      setLoading(false);
    }
  }

  async function handleCompletePhoneRegistration() {
    if (!phoneUserName.trim()) {
      alert('Please enter your name');
      return;
    }

    setLoading(true);

    try {
      // Create new user profile with phone number
      const newUserId = generateUserId();
      const newProfile = await profiles.createProfile({
        id: newUserId,
        name: phoneUserName.trim(),
        locality: null,
        phone_private: phoneNumber,
        items_passed_on: 0,
        items_received: 0,
        is_admin: false,
        created_at: new Date().toISOString(),
      });

      if (newProfile) {
        // Sign in the new user
        auth.setCurrentUser(newUserId);

        setTimeout(() => {
          alert(`Welcome to Freeo, ${phoneUserName}! 🎉\n\nYour account has been created successfully.`);
          router.push('/');
        }, 500);
      } else {
        setLoading(false);
        alert('Failed to create account. Please try again.');
      }
    } catch (error) {
      setLoading(false);
      alert('Error creating account. Please try again.');
      console.error('Phone registration error:', error);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (authMode === 'phone') {
      if (!otpSent) {
        handleSendOtp();
      } else if (!otpVerified) {
        handleVerifyOtp();
      } else if (isNewPhoneUser) {
        handleCompletePhoneRegistration();
      }
      return;
    }

    if (isSignIn) {
      // Sign In Logic
      if (!email || !password) {
        alert('Please enter email and password');
        return;
      }

      setLoading(true);

      // Check if user exists with this email
      const existingProfiles = await profiles.getAllProfiles();
      console.log('All profiles:', existingProfiles);
      console.log('Looking for email:', email.toLowerCase());
      console.log('Profile emails:', existingProfiles.map(p => ({ name: p.name, email: p.email })));

      const existingUser = existingProfiles.find(p => p.email?.toLowerCase() === email.toLowerCase());
      console.log('Found user:', existingUser);

      if (existingUser) {
        auth.setCurrentUser(existingUser.id);
        setTimeout(() => {
          router.push('/');
        }, 500);
      } else {
        setLoading(false);
        alert('User not found. Please register first.');
      }
    } else {
      // Register Logic - CREATE NEW USER
      if (!name || !email || !password) {
        alert('Please fill in all fields');
        return;
      }

      if (password.length < 6) {
        alert('Password must be at least 6 characters');
        return;
      }

      setLoading(true);

      try {
        // Create new user profile
        const newUserId = generateUserId();
        const newProfile = await profiles.createProfile({
          id: newUserId,
          name: name.trim(),
          email: email.toLowerCase().trim(),
          locality: null,
          phone_private: null,
          items_passed_on: 0,
          items_received: 0,
          is_admin: false,
          created_at: new Date().toISOString(),
        });

        if (newProfile) {
          // Sign in the new user
          auth.setCurrentUser(newUserId);

          setTimeout(() => {
            alert(`Welcome to Freeo, ${name}! 🎉\n\nYour account has been created successfully.`);
            router.push('/');
          }, 500);
        } else {
          setLoading(false);
          alert('Failed to create account. Please try again.');
        }
      } catch (error) {
        setLoading(false);
        alert('Error creating account. Please try again.');
        console.error('Registration error:', error);
      }
    }
  }

  // Helper function to generate unique user ID (UUID format for Supabase)
  function generateUserId(): string {
    // Use crypto.randomUUID() for proper UUID format
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    // Fallback for older browsers
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function resetPhoneAuth() {
    setOtpSent(false);
    setOtpVerified(false);
    setOtp('');
    setGeneratedOtp('');
    setIsNewPhoneUser(false);
    setPhoneUserName('');
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4">
            <Leaf className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-text-primary mb-2">Welcome to Freeo</h1>
          <p className="text-text-muted">Give what you don't need. Take what you do.</p>
        </div>

        {/* Auth Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-border p-8">
          {/* Toggle Tabs */}
          <div className="flex border-b border-border mb-6">
            <button
              onClick={() => setIsSignIn(true)}
              className={`flex-1 pb-3 text-center font-semibold transition-colors ${
                isSignIn
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsSignIn(false)}
              className={`flex-1 pb-3 text-center font-semibold transition-colors ${
                !isSignIn
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Register
            </button>
          </div>

          {/* Google Sign In Button */}
          <button
            disabled={true}
            className="w-full bg-gray-100 border-2 border-gray-300 text-gray-400 py-3 rounded-lg font-semibold transition-all flex items-center justify-center space-x-2 mb-4 cursor-not-allowed"
          >
            <svg className="w-5 h-5 opacity-50" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>Continue with Google</span>
            <span className="text-xs">(Coming Soon)</span>
          </button>

          {/* Auth Mode Selector */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => {
                setAuthMode('email');
                resetPhoneAuth();
              }}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                authMode === 'email'
                  ? 'bg-primary text-white'
                  : 'bg-background text-text-muted hover:bg-accent/20'
              }`}
            >
              <Mail className="w-4 h-4 inline mr-1" />
              Email
            </button>
            <button
              disabled={true}
              className="flex-1 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-400 cursor-not-allowed"
            >
              <Smartphone className="w-4 h-4 inline mr-1" />
              Phone <span className="text-xs">(Coming Soon)</span>
            </button>
          </div>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-text-muted">Or {isSignIn ? 'sign in' : 'register'} with {authMode === 'email' ? 'email' : 'phone'}</span>
            </div>
          </div>

          {/* Email/Password Form */}
          {authMode === 'email' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isSignIn && (
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-hover text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <span>{isSignIn ? 'Sign In' : 'Create Account'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}

          {/* Phone/OTP Form */}
          {authMode === 'phone' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    disabled={otpSent}
                    className="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:bg-gray-100"
                  />
                </div>
                <p className="text-xs text-text-muted mt-1">
                  {!otpSent ? 'Enter your 10-digit mobile number' : 'OTP sent to your phone'}
                </p>
              </div>

              {otpSent && !otpVerified && (
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">
                    Enter OTP
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit OTP"
                      maxLength={6}
                      className="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-text-muted">
                      Didn't receive OTP?
                    </p>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={loading}
                      className="text-xs text-primary hover:underline disabled:opacity-50"
                    >
                      Resend OTP
                    </button>
                  </div>
                </div>
              )}

              {/* Name input for new phone users after OTP verification */}
              {isNewPhoneUser && otpVerified && (
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1">
                    Your Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                    <input
                      type="text"
                      value={phoneUserName}
                      onChange={(e) => setPhoneUserName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full pl-10 pr-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
                      autoFocus
                    />
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    ✅ Phone verified! Please enter your name to complete registration.
                  </p>
                </div>
              )}

              {otpSent && !otpVerified && (
                <button
                  type="button"
                  onClick={resetPhoneAuth}
                  className="w-full text-sm text-text-muted hover:text-primary transition-colors"
                >
                  Change phone number
                </button>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-hover text-white py-3 rounded-lg font-semibold transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <span>
                  {!otpSent
                    ? 'Send OTP'
                    : !otpVerified
                    ? 'Verify OTP'
                    : 'Complete Registration'}
                </span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-text-muted mt-6">
          By continuing, you agree to Freeo's Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
