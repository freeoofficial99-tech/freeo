# Freeo — Give what you don't need. Take what you do.

A community-driven web platform where people give away unused household goods for free. Built with Next.js, TypeScript and Tailwind CSS, and runs entirely on Cloudflare (Workers, D1 and R2).

![Freeo Banner](https://images.unsplash.com/photo-1556911220-bff31c812dba?w=1200&h=400&fit=crop)

## ✨ Features

- **Zero Fees, Zero Selling** — Everything on Freeo is completely free
- **Neighbor-to-Neighbor** — Connect with people in your local community
- **Dual-Role System** — Every member can both give and take items
- **Privacy-First** — Contact details only shared with approved requesters
- **Safety Features** — Built-in safety guidelines, reporting system, and anti-hoarding limits
- **Demo Mode** — Runs in the browser alone, with sample data in localStorage
- **Admin Dashboard** — Complete analytics and moderation tools for platform administrators
- **📱 Mobile Camera Capture** — Take photos of items directly from your phone camera with automatic compression

## 🚀 Quick Start

### Prerequisites

- Node.js 22+ and npm
- No Cloudflare account is needed for local development

### Installation

1. **Clone or navigate to the project:**

```bash
cd freeo-app
```

2. **Install dependencies:**

```bash
npm install
```

3. **Create your local settings:** copy `.env.example` to `.env.local` and set `BETTER_AUTH_SECRET` to the output of `openssl rand -base64 48`.

4. **Create the local database and add sample listings:**

```bash
npm run db:migrate:local
npm run db:seed:local
```

5. **Start the app** and open [http://localhost:3000](http://localhost:3000):

```bash
npm run dev
```

The database, photos and accounts are all kept on your computer in `.cloudflare/state`. Stop the app before deleting that folder.

To make a local member an admin, register in the app and then run:

```bash
npx cf d1 raw 00000000-0000-4000-8000-000000000001 --local --sql "UPDATE profiles SET is_admin = 1 WHERE id = (SELECT id FROM \"user\" WHERE email = 'you@example.com')"
```

## 🎭 Demo Mode

With `NEXT_PUBLIC_USE_MOCK=true` in `.env.local`, the app needs no database and uses `localStorage` with 3 demo users and 16 sample items. You can switch between users using the profile menu:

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

## ☁️ How it runs on Cloudflare

- **Workers** serve the app through [vinext](https://github.com/cloudflare/vinext), which runs Next.js code on Vite. Settings are in `cloudflare.config.ts`.
- **D1** stores the data. The schema is in `migrations/`.
- **R2** stores listing photos. The bucket is private; the app serves the files.
- **Better Auth** handles email and password sign-in, with accounts in D1.

D1 has no row-level security, so **every access rule lives in `src/server/api.ts`**. Private phone numbers and pickup instructions are removed there for everyone but the giver and the approved requester.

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
│       │   ├── apiData.ts     # Browser client for the API
│       │   └── mockData.ts    # localStorage demo implementation
│       ├── adminUtils.ts      # Admin utility functions
│       ├── imageUtils.ts      # Image compression utilities
│       ├── types.ts           # TypeScript types
│       └── utils.ts           # Utility functions
├── src/server/                # API rules (api.ts) and sign-in (auth.ts)
├── migrations/                # D1 database schema
├── seed/local.sql             # Sample data, local only
├── tests/api.e2e.mjs          # End-to-end checks
├── public/                    # Static assets
├── cloudflare.config.ts       # Worker, database and storage settings
└── vite.config.ts             # Build configuration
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

## 📦 Check & Deploy

```bash
npm run typecheck
npm run lint
npm test
npm run test:api   # with the app running
npm run build
```

`npm start` runs the production bundle against the local database.

To deploy, create a D1 database named `freeo-db` and an R2 bucket named `freeo-photos`, apply `migrations/` to the database, set the `BETTER_AUTH_SECRET` Worker secret, then run `npm run deploy`.

## 🧪 Testing the Full Flow

### As a Giver:
1. Click **Post Ad**
2. Fill in item details and add photos
3. Post the item
4. Wait for requests (or switch users to request your own item)
5. View requests on item detail page
6. Accept a request
7. View requester's contact info
8. Click **Mark as Given** after handover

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

- **Framework:** [Next.js](https://nextjs.org) App Router, on [vinext](https://github.com/cloudflare/vinext)
- **Language:** TypeScript
- **Styling:** [Tailwind CSS](https://tailwindcss.com)
- **Database:** Cloudflare D1
- **Photos:** Cloudflare R2
- **Sign-in:** [Better Auth](https://better-auth.com)
- **Icons:** [Lucide React](https://lucide.dev)
- **Deployment:** Cloudflare Workers

## 📝 Environment Variables

See `.env.example`.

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
