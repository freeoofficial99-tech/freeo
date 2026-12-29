'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth, USE_MOCK } from '@/lib/data';
import Field from '@/components/Field';
import { errorText } from '@/components/Toaster';

const MIN_PASSWORD_LENGTH = 8;

/** Where to go after signing in. Only paths on this site are accepted. */
function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get('next');
  if (!next) return '/';
  const url = new URL(next, window.location.origin);
  return url.origin === window.location.origin ? url.pathname : '/';
}

export default function AuthPage() {
  const router = useRouter();
  const [isSignIn, setIsSignIn] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = {
      name: !isSignIn && !name.trim() ? 'Enter your name.' : undefined,
      email: /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Enter an email address, like name@example.com.',
      password: !password
        ? 'Enter your password.'
        : !isSignIn && password.length < MIN_PASSWORD_LENGTH
          ? `Use at least ${MIN_PASSWORD_LENGTH} characters.`
          : undefined,
    };
    setErrors(found);
    if (found.name || found.email || found.password) return;

    setLoading(true);
    try {
      if (isSignIn) await auth.signIn(email.trim(), password);
      else await auth.signUp(name.trim(), email.trim(), password);
      router.push(nextPath());
    } catch (err) {
      setErrors({ form: errorText(err) });
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:py-14">
      <h1 className="text-3xl font-bold">{isSignIn ? 'Welcome back' : 'Join Freeo'}</h1>
      <p className="mt-2 text-text-muted">
        {isSignIn ? 'Sign in to post items and request them.' : 'One account to give and to take. It is free, like everything here.'}
      </p>

      <div className="card mt-6 p-5 sm:p-6">
        <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-hero p-1">
          {[true, false].map((mode) => (
            <button
              key={String(mode)}
              type="button"
              aria-pressed={isSignIn === mode}
              onClick={() => {
                setIsSignIn(mode);
                setErrors({});
              }}
              className={`min-h-11 rounded-md font-semibold ${isSignIn === mode ? 'bg-white shadow-sm' : 'text-text-muted'}`}
            >
              {mode ? 'Sign in' : 'Register'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {!isSignIn && (
            <Field label="Name" hint="Shown on your listings and requests." error={errors.name}>
              {(props) => (
                <input {...props} type="text" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
              )}
            </Field>
          )}
          <Field label="Email" hint={isSignIn ? undefined : 'Never shown to other members.'} error={errors.email}>
            {(props) => (
              <input {...props} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            )}
          </Field>
          <Field
            label="Password"
            hint={isSignIn ? undefined : `At least ${MIN_PASSWORD_LENGTH} characters.`}
            error={errors.password}
          >
            {({ className, ...props }) => (
              <div className="relative">
                <input
                  {...props}
                  className={`${className} pr-20`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignIn ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 top-0 min-h-11 px-4 font-medium text-primary"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            )}
          </Field>

          {errors.form && (
            <p role="alert" className="rounded-lg border border-danger/40 bg-red-50 p-3 text-danger">{errors.form}</p>
          )}
          {USE_MOCK && (
            <p className="text-sm text-text-muted">
              Demo mode: accounts are kept in this browser only and passwords are not checked.
            </p>
          )}

          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? 'Please wait…' : isSignIn ? 'Sign in' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  );
}
