# Google OAuth Setup Guide for Freeo

## Step 1: Configure Google OAuth in Supabase

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard/project/wmbfeinuapbkkeehvcmf
   - Click **Authentication** (left sidebar)
   - Click **Providers** tab

2. **Enable Google Provider**
   - Find "Google" in the list
   - Toggle it **ON**
   - You'll see it needs a Client ID and Client Secret

## Step 2: Create Google OAuth Credentials

1. **Go to Google Cloud Console**
   - Visit: https://console.cloud.google.com/
   - Sign in with your Google account

2. **Create a New Project** (or use existing)
   - Click the project dropdown at the top
   - Click "New Project"
   - Name it "Freeo" or similar
   - Click "Create"

3. **Enable Google+ API**
   - In the sidebar, go to **APIs & Services** > **Library**
   - Search for "Google+ API"
   - Click it and click "Enable"

4. **Configure OAuth Consent Screen**
   - Go to **APIs & Services** > **OAuth consent screen**
   - Choose "External" (unless you have a Google Workspace)
   - Click "Create"
   - Fill in required fields:
     - App name: **Freeo**
     - User support email: Your email
     - Developer contact: Your email
   - Click "Save and Continue"
   - Skip scopes (click "Save and Continue")
   - Add test users if in testing mode
   - Click "Save and Continue"

5. **Create OAuth 2.0 Credentials**
   - Go to **APIs & Services** > **Credentials**
   - Click "Create Credentials" > "OAuth client ID"
   - Application type: **Web application**
   - Name: **Freeo Web Client**
   - **Authorized JavaScript origins:**
     - Add: `http://localhost:3000`
     - Add: `https://your-vercel-app.vercel.app` (your production URL)
   - **Authorized redirect URIs:**
     - Add: `https://wmbfeinuapbkkeehvcmf.supabase.co/auth/v1/callback`
   - Click "Create"
   - **Copy the Client ID and Client Secret**

## Step 3: Add Credentials to Supabase

1. **Go back to Supabase Dashboard**
   - Authentication > Providers > Google

2. **Paste Credentials**
   - Client ID: Paste from Google Console
   - Client Secret: Paste from Google Console

3. **Save Changes**

## Step 4: Update Site URL in Supabase

1. **Go to Authentication > URL Configuration**
2. **Site URL**: Set to `http://localhost:3000` for development
3. **Redirect URLs**: Add these:
   - `http://localhost:3000/auth/callback`
   - `https://your-vercel-app.vercel.app/auth/callback`

## Step 5: Test Google Sign-In

1. Restart your dev server: `npm run dev`
2. Go to http://localhost:3000/auth
3. Click "Continue with Google"
4. You should be redirected to Google sign-in
5. After signing in, you'll be redirected back to your app

## Production Deployment

When deploying to Vercel:

1. Add your production domain to Google OAuth credentials:
   - Authorized JavaScript origins: `https://your-domain.vercel.app`
   - Authorized redirect URIs: `https://wmbfeinuapbkkeehvcmf.supabase.co/auth/v1/callback`

2. Update Supabase Site URL:
   - Authentication > URL Configuration
   - Site URL: `https://your-domain.vercel.app`
   - Add redirect URL: `https://your-domain.vercel.app/auth/callback`

## Troubleshooting

### "redirect_uri_mismatch" error
- Check that `https://wmbfeinuapbkkeehvcmf.supabase.co/auth/v1/callback` is in Google Console's Authorized redirect URIs

### "Access blocked: This app's request is invalid"
- Make sure Google+ API is enabled
- Configure OAuth consent screen properly
- Add yourself as a test user if app is in testing mode

### User signs in but profile doesn't load
- Check browser console for errors
- Verify the callback page is working: `/auth/callback`
- Check Supabase logs: Dashboard > Logs

## Security Notes

- **Never commit** your Client Secret to git
- In production, verify the OAuth consent screen is configured properly
- Consider adding email verification if needed
- Review Google's OAuth 2.0 policies: https://developers.google.com/identity/protocols/oauth2
