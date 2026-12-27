# Freeo Configuration Guide

## Environment Variables

All configuration is done via `.env.local` file in the project root.

### Core Settings

#### `NEXT_PUBLIC_USE_MOCK`
- **Values**: `true` | `false`
- **Default**: `false`
- **Description**: Switch between mock data (localStorage) and Supabase backend
- **Example**: `NEXT_PUBLIC_USE_MOCK=false`

#### `NEXT_PUBLIC_SUPABASE_URL`
- **Value**: Your Supabase project URL
- **Example**: `NEXT_PUBLIC_SUPABASE_URL=https://wmbfeinuapbkkeehvcmf.supabase.co`
- **How to get**: Supabase Dashboard → Settings → API → Project URL

#### `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- **Value**: Your Supabase anon/public key (JWT format starting with `eyJ...`)
- **Example**: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJhbGci...`
- **How to get**: Supabase Dashboard → Settings → API → anon public key

---

## Feature Configuration

### Item Visibility After "Passed On"

#### `NEXT_PUBLIC_HIDE_PASSED_ON_ITEMS`
- **Values**: `immediate` | `24hours`
- **Default**: `immediate`
- **Description**: Controls when items marked as "Passed On" disappear from listings

**Options:**

1. **`immediate`** (Recommended)
   ```env
   NEXT_PUBLIC_HIDE_PASSED_ON_ITEMS=immediate
   ```
   - Items disappear from home page **immediately** after giver marks as "Passed On"
   - Keeps the listings fresh and relevant
   - Users only see available/reserved items
   - Database cleanup runs periodically to delete old items

2. **`24hours`** (Legacy)
   ```env
   NEXT_PUBLIC_HIDE_PASSED_ON_ITEMS=24hours
   ```
   - Items stay visible for 24 hours after marked as "Passed On"
   - Shows recent community activity
   - Items automatically deleted after 24 hours

**When to use each:**
- Use `immediate` for a clean, focused experience (default)
- Use `24hours` to showcase recent successful exchanges

---

## Changing Configuration

1. **Edit** `.env.local`
2. **Update** the value
3. **Restart** dev server: `npm run dev`
4. For production, update environment variables in Vercel/hosting platform

---

## Example Complete Configuration

```env
# Mode
NEXT_PUBLIC_USE_MOCK=false

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Features
NEXT_PUBLIC_HIDE_PASSED_ON_ITEMS=immediate
```

---

## Production Deployment

When deploying to Vercel:

1. Go to Project Settings → Environment Variables
2. Add all `NEXT_PUBLIC_*` variables
3. Set `NEXT_PUBLIC_HIDE_PASSED_ON_ITEMS=immediate` for production
4. Redeploy

---

## Troubleshooting

### Items not disappearing after "Passed On"
- Check `.env.local` has `NEXT_PUBLIC_HIDE_PASSED_ON_ITEMS=immediate`
- Restart dev server
- Hard refresh browser (Ctrl+Shift+R)

### Items disappearing too quickly
- Change to `NEXT_PUBLIC_HIDE_PASSED_ON_ITEMS=24hours`
- Restart dev server
