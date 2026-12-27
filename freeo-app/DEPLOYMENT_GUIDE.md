# Freeo Vercel Deployment Guide

Complete step-by-step guide to deploy Freeo to Vercel with Supabase backend.

---

## Prerequisites Checklist

Before deploying, ensure you have:
- [ ] GitHub account
- [ ] Vercel account (free tier works)
- [ ] Supabase account (free tier works)
- [ ] Code pushed to a GitHub repository

---

## Phase 1: Supabase Setup (30 minutes)

### Step 1.1: Create Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Click **"Start your project"** or **"New Project"**
3. Fill in project details:
   - **Name**: `freeo-production` (or your choice)
   - **Database Password**: Generate a strong password (save it securely!)
   - **Region**: Choose closest to your users (e.g., `ap-south-1` for India)
   - **Plan**: Free tier is fine to start
4. Click **"Create new project"**
5. Wait 2-3 minutes for provisioning

### Step 1.2: Get Supabase Credentials

Once your project is ready:

1. Go to **Project Settings** (gear icon in left sidebar)
2. Click **API** tab
3. Copy and save these values:
   - **Project URL** (looks like `https://xxxxx.supabase.co`)
   - **Project API Key** (`anon` `public` key - safe to expose in frontend)
4. Keep this tab open - you'll need these for Vercel

### Step 1.3: Run Database Schema

1. In Supabase dashboard, click **SQL Editor** (in left sidebar)
2. Click **"New query"**
3. Open your local file: `supabase/schema.sql`
4. Copy **ALL** the SQL content
5. Paste into Supabase SQL Editor
6. Click **"Run"** (bottom right)
7. You should see: "Success. No rows returned"

**Verify Schema:**
- Click **Table Editor** in left sidebar
- You should see these tables:
  - `profiles`
  - `items`
  - `requests`
  - `reports`
  - `visits`
  - `search_logs`
  - `user_activity_days`

### Step 1.4: Enable Authentication

1. Click **Authentication** > **Providers** in left sidebar
2. Enable **Email** provider (should be on by default)
3. Optional: Enable **Phone** provider if you want SMS login
   - Requires phone provider setup (Twilio, MessageBird, etc.)
4. For now, email is sufficient

### Step 1.5: Setup Storage (for item images)

1. Click **Storage** in left sidebar
2. Click **"Create a new bucket"**
3. Bucket settings:
   - **Name**: `item-images`
   - **Public bucket**: ✅ Check this (images need to be public)
   - **File size limit**: 5 MB (or your preference)
   - **Allowed MIME types**: `image/jpeg, image/png, image/webp`
4. Click **"Create bucket"**

**Setup Storage Policies:**
1. Click on the `item-images` bucket
2. Click **"Policies"** tab
3. Click **"New Policy"**
4. Add these policies:

**Policy 1: Anyone can view images**
```sql
CREATE POLICY "Public images are viewable by everyone"
ON storage.objects FOR SELECT
USING (bucket_id = 'item-images');
```

**Policy 2: Authenticated users can upload**
```sql
CREATE POLICY "Authenticated users can upload images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'item-images' AND
  auth.role() = 'authenticated'
);
```

**Policy 3: Users can delete their own images**
```sql
CREATE POLICY "Users can delete their own images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'item-images' AND
  auth.uid()::text = (storage.foldername(name))[1]
);
```

---

## Phase 2: Prepare Code for Production (15 minutes)

### Step 2.1: Create Production Environment File

1. In your project root, create `.env.production.local` (optional, for local testing):
```bash
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here
```

**DO NOT commit this file to Git!** (It's already in `.gitignore`)

### Step 2.2: Update Supabase Client (if needed)

Check if `src/lib/supabase.ts` exists. If not, create it:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### Step 2.3: Verify Build Locally

```bash
# Install dependencies
npm install

# Build for production
npm run build

# If build succeeds, you're ready!
# If it fails, fix errors before deploying
```

### Step 2.4: Push to GitHub

```bash
# Add all changes
git add .

# Commit
git commit -m "Prepare for Vercel deployment with Supabase"

# Push to main branch
git push origin main
```

---

## Phase 3: Vercel Deployment (15 minutes)

### Step 3.1: Import Project to Vercel

1. Go to [https://vercel.com](https://vercel.com)
2. Click **"Add New"** > **"Project"**
3. Click **"Import Git Repository"**
4. Find your GitHub repository and click **"Import"**

### Step 3.2: Configure Project Settings

**Framework Preset:** Next.js (should auto-detect)

**Root Directory:** `./` (or `freeo-app` if repo has parent folder)

**Build Settings:**
- **Build Command**: `npm run build` (default)
- **Output Directory**: `.next` (default)
- **Install Command**: `npm install` (default)

### Step 3.3: Add Environment Variables

Click **"Environment Variables"** section and add:

| Name | Value | Environment |
|------|-------|-------------|
| `NEXT_PUBLIC_USE_MOCK` | `false` | Production |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxxx.supabase.co` | Production |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `your-anon-key` | Production |

**Important:**
- Replace `xxxxx` with your actual Supabase project URL
- Replace `your-anon-key` with your actual Supabase anon key (from Step 1.2)
- Select **"Production"** for all variables

### Step 3.4: Deploy

1. Click **"Deploy"**
2. Wait 2-3 minutes for build and deployment
3. Watch the build logs (they'll show in real-time)

**If build succeeds:**
- 🎉 You'll see "Congratulations!" screen
- Click **"Visit"** to see your live site

**If build fails:**
- Check the error logs
- Common issues:
  - TypeScript errors → Fix and push to GitHub
  - Missing dependencies → Run `npm install` locally first
  - Environment variables → Check they're spelled correctly

---

## Phase 4: Post-Deployment Setup (20 minutes)

### Step 4.1: Configure Domain (Optional)

**Default Domain:**
Your app is live at: `https://your-project.vercel.app`

**Custom Domain:**
1. In Vercel project, go to **Settings** > **Domains**
2. Click **"Add Domain"**
3. Enter your domain (e.g., `freeo.com`)
4. Follow DNS configuration instructions
5. Wait for DNS propagation (5-60 minutes)

### Step 4.2: Create First Admin User

Your app is live, but you need an admin user!

**Option A: Create via Supabase Dashboard**

1. Go to Supabase dashboard
2. Click **Table Editor** > **profiles** table
3. Click **"Insert row"**
4. Fill in:
   - `id`: (generate a UUID - use https://www.uuidgenerator.net/)
   - `name`: Your name
   - `phone`: Your phone number
   - `locality`: Your city
   - `is_admin`: ✅ **true**
   - `items_passed_on`: 0
   - `items_received`: 0
   - `created_at`: (auto-filled)
5. Click **"Save"**

**Option B: Create via Supabase Auth**

1. In Supabase, click **Authentication** > **Users**
2. Click **"Add user"** > **"Create new user"**
3. Enter email and password
4. Click **"Create user"**
5. Copy the user's `id` (UUID)
6. Go to **Table Editor** > **profiles**
7. Create profile with that `id` and set `is_admin = true`

**Option C: Self-register on live site**

1. Visit your live site
2. Click **"Sign In"** > **"Register"**
3. Fill in registration form
4. After registering, go to Supabase
5. Find your profile in `profiles` table
6. Edit and set `is_admin = true`

### Step 4.3: Test Core Flows

Visit your live site and test:

✅ **User Registration**
- Register new account
- Receive confirmation (if email configured)
- Login successfully

✅ **Post an Item**
- Login
- Click "Post Ad"
- Fill form
- Upload image
- Submit

✅ **Browse Items**
- View home page
- Filter by category
- Search items
- View item details

✅ **Request Item**
- Login as different user
- Request an item
- Check if request appears in original poster's view

✅ **Admin Dashboard**
- Login with admin account
- Visit `/admin`
- Check all tabs load:
  - Overview
  - Transactions
  - Search
  - Moderation
  - Visits
  - **Retention** (new!)

### Step 4.4: Setup RLS (Row Level Security) Testing

Verify security policies are working:

1. Open browser DevTools > Console
2. Try to access another user's data
3. Should be blocked by RLS policies

---

## Phase 5: Monitoring & Optimization (Ongoing)

### Step 5.1: Setup Vercel Analytics (Optional)

1. In Vercel project, go to **Analytics** tab
2. Click **"Enable Analytics"**
3. Free tier gives you:
   - Page views
   - Unique visitors
   - Top pages
   - Devices & browsers

### Step 5.2: Setup Supabase Monitoring

1. In Supabase, go to **Reports** (left sidebar)
2. Monitor:
   - Database health
   - API requests
   - Storage usage
   - Active users

**Free Tier Limits (as of 2024):**
- Database: 500 MB
- Storage: 1 GB
- API requests: 50,000 monthly active users
- Bandwidth: 2 GB egress

### Step 5.3: Performance Optimization

**Images:**
- Use Next.js `<Image>` component (already in code)
- Consider image CDN for large scale

**Database:**
- Monitor slow queries in Supabase > **Database** > **Query Performance**
- Add indexes if needed (schema already has key indexes)

**Caching:**
- Next.js automatically caches static pages
- Consider adding Redis for session caching at scale

---

## Troubleshooting

### Issue: "Cannot connect to Supabase"

**Solution:**
1. Check environment variables in Vercel
2. Verify Supabase URL is correct
3. Verify Supabase anon key is correct
4. Check Supabase project is not paused (free tier pauses after 1 week inactivity)

### Issue: "Images not uploading"

**Solution:**
1. Check storage bucket exists: `item-images`
2. Verify bucket is public
3. Check storage policies are created
4. Verify user is authenticated before upload

### Issue: "Users can see other users' private data"

**Solution:**
1. Verify RLS policies are enabled on all tables
2. Run the schema.sql again - it includes all RLS policies
3. Test with different users in incognito mode

### Issue: "Build fails on Vercel"

**Solution:**
1. Run `npm run build` locally first
2. Fix all TypeScript errors
3. Fix all ESLint errors
4. Push fixes to GitHub
5. Vercel will auto-deploy

### Issue: "Demo users appear in production"

**Solution:**
1. Verify `NEXT_PUBLIC_USE_MOCK=false` in Vercel environment variables
2. Redeploy the project
3. Clear browser cache
4. The "Switch Demo User" section should be hidden

---

## Maintenance Checklist

### Daily
- [ ] Check error logs in Vercel > **Deployments** > **Functions**
- [ ] Check Supabase > **Reports** for unusual activity

### Weekly
- [ ] Review admin dashboard metrics
- [ ] Check retention metrics (new!)
- [ ] Review flagged/reported items

### Monthly
- [ ] Review Supabase usage (database, storage, bandwidth)
- [ ] Review Vercel usage (bandwidth, function invocations)
- [ ] Backup database (Supabase has daily backups on paid plans)

---

## Scaling Considerations

### When to Upgrade

**Supabase Pro ($25/mo):**
- Database > 500 MB
- Storage > 1 GB
- Need > 50K monthly active users
- Need daily backups
- Need point-in-time recovery

**Vercel Pro ($20/mo):**
- Need custom deployment protection
- Need advanced analytics
- Need password-protected deployments
- Need priority support

### Future Enhancements

1. **PWA (Progressive Web App)**
   - Add service worker
   - Add web app manifest
   - Enable offline mode
   - Add "Add to Home Screen" prompt

2. **SMS Notifications**
   - Integrate Twilio or MSG91
   - Send SMS when request approved
   - Send SMS when item picked up

3. **Email Notifications**
   - Configure SMTP in Supabase
   - Send email on new request
   - Send email on item given away

4. **Search Optimization**
   - Add full-text search with PostgreSQL
   - Add search suggestions
   - Add recent searches

5. **Mobile Apps**
   - If retention rate > 30%, consider React Native app
   - Share same Supabase backend
   - Add push notifications

---

## Support & Resources

**Documentation:**
- Vercel Docs: https://vercel.com/docs
- Supabase Docs: https://supabase.com/docs
- Next.js Docs: https://nextjs.org/docs

**Community:**
- Vercel Discord: https://vercel.com/discord
- Supabase Discord: https://discord.supabase.com
- Next.js Discord: https://nextjs.org/discord

**Your Project Files:**
- Database Schema: `supabase/schema.sql`
- Project Rules: `CLAUDE.md`
- Retention Implementation: `RETENTION_IMPLEMENTATION.md`
- This Guide: `DEPLOYMENT_GUIDE.md`

---

## Quick Reference: Environment Variables

```bash
# Production (Vercel)
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here

# Development (Local)
NEXT_PUBLIC_USE_MOCK=true
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here

# Optional (for SMS)
TWILIO_ACCOUNT_SID=xxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_PHONE_NUMBER=+1234567890
```

---

## Deployment Checklist

Before going live, verify:

- [ ] Supabase project created and schema deployed
- [ ] Storage bucket created with policies
- [ ] Environment variables set in Vercel
- [ ] Code builds successfully locally
- [ ] Code pushed to GitHub
- [ ] Vercel deployment successful
- [ ] Admin user created
- [ ] All core flows tested
- [ ] RLS policies verified
- [ ] Demo user switcher hidden in production
- [ ] Custom domain configured (optional)
- [ ] Analytics enabled (optional)

---

**🚀 You're ready to deploy!**

Good luck with your Freeo launch! 🎉
