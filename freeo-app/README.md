# Freeo — Give what you don't need. Take what you do.

A community-driven web platform where people give away unused household goods for free. Built with Next.js, TypeScript, Tailwind CSS, and Supabase.

![Freeo Banner](https://images.unsplash.com/photo-1556911220-bff31c812dba?w=1200&h=400&fit=crop)

## ✨ Features

- **Zero Fees, Zero Selling** — Everything on Freeo is completely free
- **Neighbor-to-Neighbor** — Connect with people in your local community
- **Dual-Role System** — Every member can both give and take items
- **Privacy-First** — Contact details only shared with approved requesters
- **Safety Features** — Built-in safety guidelines, reporting system, and anti-hoarding limits
- **Mock Mode** — Works out-of-the-box with localStorage before Supabase setup
- **Admin Dashboard** — Complete analytics and moderation tools for platform administrators
- **📱 Mobile Camera Capture** — Take photos of items directly from your phone camera with automatic compression

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- npm or yarn

### Installation

1. **Clone or navigate to the project:**

```bash
cd freeo-app
```

2. **Install dependencies:**

```bash
npm install
```

3. **Run in development mode:**

```bash
npm run dev
```

4. **Open your browser:**

Navigate to [http://localhost:3000](http://localhost:3000)

The app runs in **Mock Mode** by default with pre-seeded demo data!

## 🎭 Demo Mode

By default, the app uses `localStorage` with 3 demo users and 16 sample items. You can switch between users using the profile menu:

- **Priya Sharma** (KR Puram, Bengaluru) — ⭐ **Admin User**
- **Rahul Kumar** (Coimbatore)
- **Anjali Reddy** (Whitefield, Bengaluru)

Try the complete flow:
1. Browse items on the home page
2. Click on an item to view details
3. Request an item (as a taker)
4. Post a new item (as a giver)
5. Manage requests on your posted items
6. View your profile and activity
7. Access admin dashboard (sign in as Priya Sharma)

## 🗄️ Supabase Setup (Production)

To use real database instead of mock data:

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Wait for the database to be provisioned

### 2. Run Database Schema

1. In your Supabase project, go to the **SQL Editor**
2. Copy the contents of `supabase/schema.sql`
3. Run the SQL to create tables and RLS policies

### 3. Seed Sample Data (Optional)

1. Copy the contents of `supabase/seed.sql`
2. Run in the SQL Editor to populate with demo items

### 4. Configure Environment Variables

1. Create `.env.local` file in the project root:

```bash
cp .env.example .env.local
```

2. Update with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
NEXT_PUBLIC_USE_MOCK=false
```

You can find these values in: Supabase Dashboard → Settings → API

### 5. Enable Supabase Auth (Optional)

For production authentication:

1. Go to Authentication → Providers in Supabase Dashboard
2. Enable Email provider
3. Configure email templates
4. Implement auth in `src/lib/data/index.ts` (marked with TODO comments)

## 📁 Project Structure

```
freeo-app/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── admin/             # Admin dashboard (requires is_admin = true)
│   │   ├── auth/              # Authentication page
│   │   ├── item/[id]/         # Item detail page
│   │   ├── post/              # Post new item page (with camera capture)
│   │   ├── profile/           # User profile page
│   │   ├── layout.tsx         # Root layout with header/footer
│   │   └── page.tsx           # Home page with listings
│   ├── components/            # Reusable UI components
│   │   ├── Header.tsx         # Main navigation header
│   │   ├── FreeBanner.tsx     # Hero banner
│   │   ├── CategoryBar.tsx    # Category filter
│   │   ├── ListingCard.tsx    # Item card component
│   │   ├── StatusBadge.tsx    # Status indicator
│   │   └── SafetyBanner.tsx   # Safety guidelines
│   └── lib/
│       ├── data/              # Data layer
│       │   ├── index.ts       # Main data service (abstraction)
│       │   └── mockData.ts    # localStorage mock implementation
│       ├── supabase/
│       │   └── client.ts      # Supabase client
│       ├── adminUtils.ts      # Admin utility functions
│       ├── imageUtils.ts      # Image compression utilities
│       ├── types.ts           # TypeScript types
│       └── utils.ts           # Utility functions
├── supabase/
│   ├── schema.sql             # Database schema with RLS
│   └── seed.sql               # Sample data
├── public/                    # Static assets
├── tailwind.config.ts         # Tailwind CSS config (Freeo colors)
└── next.config.ts             # Next.js configuration
```

## 🎨 Design System

Freeo uses a calm, eco-friendly color palette:

- **Primary (Dusky Sage Green):** `#4F6D5E`
- **Accent (Warm Sand):** `#C9A98D`
- **Hero Banner (Soft Mint-Sage):** `#EAF0EC`
- **Background (Cream):** `#FAF9F6`
- **Card Surface:** `#FFFFFF`

## 🔐 Key Features & Rules

### Privacy & Safety

1. **No Public Contact Info** — Phone numbers and exact addresses never shown publicly
2. **Acceptance Gate** — Contact details only revealed to approved requester
3. **Safety Warning** — Displayed before sharing contact info
4. **Revoke Option** — Givers can cancel acceptance anytime
5. **Report System** — Flag suspicious listings or behavior

### Role Model

- **No permanent roles** — Everyone is a unified Member
- **Context-based roles** — You're a Giver on items you post, Requester on items you want
- **Balanced stats** — Display both "Items Passed On" and "Items Received"

### Anti-Hoarding

- **5 pending requests limit** — Prevents hoarding behavior
- Clear messaging when limit reached

## 🛡️ Admin Dashboard

Access at `/admin` (requires `is_admin = true` in user profile). Priya Sharma is the default admin user in demo mode.

### Features:

#### 1. Overview & Trends Tab
- **KPI Cards:** Total Users, Active Listings, Pending Requests, Completed Handovers, Open Reports
- **Daily Activity Chart:** Line chart showing new users, new listings, and completed handovers over the last 7 days
- **Category Breakdown:** Table with listings, requests, completed items, and completion rate per category
- **Date Range Filter:** Today / Last 7 Days / Last 30 Days / All Time

#### 2. Transactions Tab
- **Date-wise transaction table** with item details, giver, status, and request count
- **Export CSV** button to download transaction data
- Filterable by date range (uses global filter)

#### 3. Search Insights Tab
- **Top Search Keywords:** Ranked list with search count and average results
- **Zero-Result Searches:** Highlighted separately to identify unmet demand
- **Top Searched Locations:** Shows where demand is concentrated
- Helps identify what items users are looking for but can't find

#### 4. Moderation & Trust Queue Tab
- **Reported Listings:** View all open reports with reason, details, and quick actions:
  - Hide Listing (removes from public view)
  - Dismiss Report (marks as reviewed)
- **Reciprocity Watchlist:** Flags users with high received/low given ratio
  - Identifies potential resellers or hoarders
  - Shows risk score (items received - items passed on)
  - Only flags users with 5+ items received and 0 passed on

### Admin-Only Features:
- Search logging and analytics
- Report moderation
- Item hiding/restoration
- Reciprocity monitoring
- CSV export of transactions

**Security:** Admin dashboard is protected. Non-admin users are redirected with an access denied message.

## 📦 Build & Deploy

### Build for Production

```bash
npm run build
```

Verify zero TypeScript/ESLint errors.

### Deploy to Vercel

1. Push your code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy!

### Deploy to Render

1. Create a new Web Service
2. Connect your repository
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Add environment variables
6. Deploy!

## 🧪 Testing the Full Flow

### As a Giver:
1. Click **Post Ad**
2. Fill in item details (use Unsplash URLs for images)
3. Post the item
4. Wait for requests (or switch users to request your own item)
5. View requests on item detail page
6. Accept a request
7. View requester's contact info
8. Mark as "Passed On" after handover

### As a Requester:
1. Browse items on home page
2. Filter by category
3. Click an item to view details
4. Click **Request Item**
5. Add a pickup note
6. Wait for approval (switch to giver user to approve)
7. View contact details when approved
8. Complete handover

## 🛠️ Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org) (App Router)
- **Language:** TypeScript
- **Styling:** [Tailwind CSS](https://tailwindcss.com)
- **Database:** [Supabase](https://supabase.com) (PostgreSQL + Auth + Storage)
- **Icons:** [Lucide React](https://lucide.dev)
- **Deployment:** Vercel / Render

## 📝 Environment Variables

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key_here

# Mock Mode (set to true to use localStorage)
NEXT_PUBLIC_USE_MOCK=true
```

## 🤝 Contributing

This is a community platform! Feel free to:

- Report bugs
- Suggest features
- Improve documentation
- Submit pull requests

## 📄 License

MIT License — Free to use and modify

## 🌱 Philosophy

> "Give what you don't need. Take what you do."

Freeo promotes:
- ♻️ **Sustainability** — Extend the life of household items
- 🤝 **Community** — Connect neighbors helping neighbors
- 💚 **Generosity** — Everything is free, no money involved
- 🔒 **Safety** — Privacy-first design with safety guidelines

---

Built with ❤️ for the community. Zero fees. Zero selling. Just neighbors helping neighbors.
