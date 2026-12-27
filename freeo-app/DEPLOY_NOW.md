# Quick Vercel Deployment Checklist

**Complete guide available at:** [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)

---

## PRE-DEPLOYMENT CHECKLIST

### ✅ Step 1: Verify Build Works Locally

```bash
npm run build
```

**Expected:** Build succeeds with "Compiled successfully"
**If errors:** Fix all TypeScript/ESLint errors first

### ✅ Step 2: Push Latest Code to GitHub

```bash
# Check status
git status

# Add all changes
git add .

# Commit with message
git commit -m "Add retention metrics, city dropdown, logo resize - ready for deployment"

# Push to main branch
git push origin main
```

**Verify:** Check GitHub to confirm code is pushed

---

## SUPABASE SETUP (Required for Production)

### Step 3: Create Supabase Project

1. Go to https://supabase.com
2. Click **"New Project"**
3. Fill in:
   - **Name:** `freeo-production`
   - **Database Password:** Generate strong password (**SAVE THIS!**)
   - **Region:** `ap-south-1` (Mumbai) or closest to your users
4. Click **"Create new project"** (wait 2-3 minutes)

### Step 4: Get Supabase Credentials

1. In Supabase, go to **Settings** (gear icon) → **API**
2. Copy these values (you'll need them for Vercel):

```
Project URL: https://xxxxxxxxxxxxx.supabase.co
anon/public key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**⚠️ SAVE THESE - You'll need them in Step 8**

### Step 5: Run Database Schema

1. In Supabase, click **SQL Editor** (left sidebar)
2. Click **"New query"**
3. Open your local file: `supabase/schema.sql`
4. Copy **ALL** content (Cmd+A / Ctrl+A, then Cmd+C / Ctrl+C)
5. Paste into Supabase SQL Editor
6. Click **"Run"** button (bottom right)
7. Wait for "Success. No rows returned"

**Verify:**
- Click **Table Editor** → Should see: `profiles`, `items`, `requests`, `reports`, `visits`, `search_logs`, `user_activity_days`

### Step 6: Create Storage Bucket

1. In Supabase, click **Storage** (left sidebar)
2. Click **"Create a new bucket"**
3. Settings:
   - **Name:** `item-images`
   - **Public bucket:** ✅ **CHECK THIS**
   - **File size limit:** 5 MB
4. Click **"Create bucket"**

**Setup Storage Policies:**
1. Click the `item-images` bucket → **Policies** tab
2. Click **"New Policy"** → **"For full customization"**
3. Add these 3 policies one by one:

**Policy 1: Public Read**
```sql
CREATE POLICY "Anyone can view images"
ON storage.objects FOR SELECT
USING (bucket_id = 'item-images');
```

**Policy 2: Authenticated Upload**
```sql
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'item-images' AND
  auth.role() = 'authenticated'
);
```

**Policy 3: Delete Own**
```sql
CREATE POLICY "Users can delete own images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'item-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);
```

---

## VERCEL DEPLOYMENT

### Step 7: Import Project to Vercel

1. Go to https://vercel.com
2. Sign in with GitHub
3. Click **"Add New..."** → **"Project"**
4. Find your `freeo-app` repository
5. Click **"Import"**

### Step 8: Configure Environment Variables

**CRITICAL: Add these EXACT environment variables**

Click **"Environment Variables"** section and add:

| Name | Value | Notes |
|------|-------|-------|
| `NEXT_PUBLIC_USE_MOCK` | `false` | MUST be false for production |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxxx.supabase.co` | From Step 4 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `eyJhbGci...` | From Step 4 |

**How to add:**
1. Type variable name in "Key" field
2. Paste value in "Value" field
3. Keep "Production" checked
4. Click **"Add"**
5. Repeat for all 3 variables

**⚠️ Double-check spelling - typos will break the app!**

### Step 9: Deploy Settings

**Framework Preset:** Next.js ✅ (auto-detected)

**Root Directory:** `./` (or leave default)

**Build Settings:**
- Build Command: `npm run build`
- Output Directory: `.next`
- Install Command: `npm install`

**Node.js Version:** 18.x or 20.x (default is fine)

### Step 10: Deploy!

1. Click **"Deploy"** button
2. Watch build logs (2-3 minutes)
3. Wait for "Congratulations!" 🎉

**If build succeeds:**
- Click **"Visit"** to see your live site
- Your app is now at: `https://your-project.vercel.app`

**If build fails:**
- Read error message carefully
- Usually environment variable typo or missing value
- Fix and click **"Redeploy"**

---

## POST-DEPLOYMENT SETUP

### Step 11: Create Admin User

Your app is live but you need an admin!

**Option A: Via Supabase Dashboard**
1. Supabase → **Table Editor** → **profiles**
2. Click **"Insert row"**
3. Fill in:
   - `id`: Generate UUID at https://www.uuidgenerator.net/
   - `name`: Your name
   - `phone`: Your phone
   - `locality`: Your city
   - `is_admin`: ✅ **true**
   - Leave other fields as default
4. Click **"Save"**

**Option B: Self-register on live site**
1. Visit your live Vercel URL
2. Click **"Sign In"** → **"Register"**
3. Fill registration form
4. After registering:
   - Go to Supabase → **Table Editor** → **profiles**
   - Find your profile
   - Edit → Set `is_admin = true`
   - Save

### Step 12: Test Core Features

Visit your live site and verify:

✅ **Homepage loads**
- Items display
- Categories work
- Location filter works

✅ **User Registration**
- Register new account
- Login works

✅ **Post Item**
- Login
- Click "Post Ad"
- Upload photo
- Fill form with city dropdown
- Submit successfully

✅ **Request Item**
- Login as different user
- Request an item
- Check if giver sees request

✅ **Admin Dashboard**
- Login with admin account
- Visit `/admin`
- All tabs load:
  - Overview
  - Transactions
  - Visits
  - **Retention** (new!)

---

## TROUBLESHOOTING

### Build Fails: "Cannot find module..."

**Fix:**
```bash
# Locally
npm install
npm run build

# If succeeds, push to GitHub
git add package-lock.json
git commit -m "Update dependencies"
git push origin main

# Vercel will auto-redeploy
```

### App loads but shows demo data

**Problem:** `NEXT_PUBLIC_USE_MOCK` is not set to `false`

**Fix:**
1. Vercel Dashboard → Your Project → **Settings**
2. Click **Environment Variables**
3. Find `NEXT_PUBLIC_USE_MOCK`
4. Click **Edit** → Change to `false`
5. Click **Save**
6. Go to **Deployments** → Click **...** on latest → **Redeploy**

### "Cannot connect to Supabase"

**Check:**
1. Vercel → Settings → Environment Variables
2. Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
3. Verify `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is correct (full key, not truncated)
4. No extra spaces before/after values

**Fix:** Edit variables, save, redeploy

### Images not uploading

**Check:**
1. Supabase → **Storage** → `item-images` bucket exists
2. Bucket is **public**
3. All 3 storage policies are created

**Fix:** Re-create bucket and policies from Step 6

### Users can't login

**Check:**
1. Supabase → **Authentication** → **Providers**
2. Email provider is enabled
3. Database schema ran successfully (has auth policies)

---

## DOMAIN SETUP (Optional)

### Custom Domain

**Default:** `https://your-project.vercel.app`

**Custom:** `https://freeo.com`

1. Vercel Dashboard → Your Project → **Settings** → **Domains**
2. Click **"Add Domain"**
3. Enter your domain
4. Follow DNS setup instructions
5. Wait 5-60 minutes for DNS propagation

---

## MONITORING

### Vercel Analytics

1. Project → **Analytics** tab
2. Click **"Enable Analytics"**
3. See page views, visitors, performance

### Supabase Monitoring

1. Supabase → **Reports**
2. Monitor:
   - Database health
   - API requests
   - Storage usage

---

## QUICK REFERENCE

### Environment Variables for Production
```bash
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Redeploy After Changes
```bash
# Make changes locally
# Test build
npm run build

# Push to GitHub
git add .
git commit -m "Your changes"
git push origin main

# Vercel auto-deploys on push!
```

### Manual Redeploy
1. Vercel Dashboard → **Deployments**
2. Click **...** on any deployment
3. Click **"Redeploy"**

---

## COSTS

**Free Tier:**
- Vercel: Free (includes analytics)
- Supabase: Free (500MB DB, 1GB storage, 50K users)
- **Total: $0/month**

**When to upgrade:**
- Database > 500MB → Supabase Pro ($25/mo)
- Need backups → Supabase Pro
- Advanced features → Vercel Pro ($20/mo)

---

## DEPLOYMENT CHECKLIST

Before going live:

- [ ] `npm run build` succeeds locally
- [ ] Code pushed to GitHub
- [ ] Supabase project created
- [ ] Database schema deployed
- [ ] Storage bucket created with policies
- [ ] Vercel project imported
- [ ] Environment variables set correctly
- [ ] First deployment succeeded
- [ ] Admin user created
- [ ] Tested: Register, Login, Post, Request
- [ ] Admin dashboard accessible
- [ ] No demo user switcher visible

---

## NEXT STEPS AFTER DEPLOYMENT

1. **Share with friends** - Get real users to test
2. **Monitor Supabase** - Check database usage
3. **Monitor Vercel** - Check traffic and errors
4. **Collect Feedback** - What features users want
5. **Check Retention** - Use new retention metrics tab!

---

## SUPPORT

**Documentation:**
- Full deployment guide: [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- Request debugging: [REQUEST_DEBUG_URGENT.md](REQUEST_DEBUG_URGENT.md)
- Retention metrics: [RETENTION_IMPLEMENTATION.md](RETENTION_IMPLEMENTATION.md)

**Resources:**
- Vercel Docs: https://vercel.com/docs
- Supabase Docs: https://supabase.com/docs
- Next.js Docs: https://nextjs.org/docs

---

**🚀 You're ready to deploy! Start with Step 1.**

**Estimated Time:** 60-90 minutes for first deployment
