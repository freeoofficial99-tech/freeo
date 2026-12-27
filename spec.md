# Freeo — End-to-End Build Specification

Build a complete, production-ready, hostable web application for **Freeo** following all rules defined in `CLAUDE.md`.

## 1. Routes & Core Features

### A. Global Header (OLX-inspired Simplicity)
- **Freeo** logo (wordmark + subtle leaf/swap icon in Dusky Sage Green `#4F6D5E`).
- **Location selector** (city/locality filter: All Locations, Bengaluru, Coimbatore, Mumbai, etc.).
- **Search bar** (`"Find free furniture, books, electronics..."`).
- **Profile / Login** button.
- Prominent solid Dusky Sage Green **`+ Post Ad`** button on the right.

### B. Home Page (`/`)
1. **Hero Banner / Front Tab:**
   - Background: Soft Mint-Sage `#EAF0EC` with subtle Warm Sand `#C9A98D` border.
   - Prominent badge/tab: **Everything here is free**
   - Headline: *"Give what you don't need. Take what you do."*
   - Short subtext highlighting zero fees, zero selling, and neighbor-to-neighbor decluttering.
   - Quick CTAs: **Browse Free Items** and **Post a Free Item**.
2. **Product Categories Strip (Horizontal Pills / Icons):**
   - `All Items`
   - `Furniture`
   - `Electronics`
   - `Books & Study`
   - `Home & Kitchen`
   - `Kids & Toys`
   - `Clothes & Accessories`
   - `Sports & Bicycles`
   - `Other Household`
3. **Listings Grid:**
   - 4-column desktop / 2-column mobile grid of crisp white cards on `#FAF9F6`.
   - Each card displays: 4:3 photo (with placeholder fallback), status pill (**Available** / **Reserved** / **Passed On**), condition badge (*Like New*, *Gently Used*, *Needs Minor Fix*), 1-line truncated title, general locality + relative time (e.g., *"KR Puram, Bengaluru • 2h ago"*), and a clean **FREE** badge.

### C. Item Detail Page (`/item/[id]`)
- **Left:** Image gallery (up to 4 photos).
- **Right:** Title, Category, Condition, General Locality, Pickup Window, Description, Posted Date.
- **Giver Card:** First name, join date, and balanced stats (`Items Given: X | Items Received: Y`). **No phone number or exact address visible publicly.**
- **Report Action:** Compact **Report Listing** modal with reason selector.
- **Requester View (Non-owner):**
  - **Request Item** button (disabled/blocked with clear message if user already has 5 active `pending` requests).
  - Opens a modal for a short pickup note (e.g., *"I can pick this up Saturday morning"*) and optional phone/WhatsApp number.
  - After submitting, button updates to **Request Sent** (with option to cancel).
  - **If `status === 'approved'`:** Display the **Stay safe during handover** banner, then reveal the Giver's phone/WhatsApp number, exact pickup note, and one-tap **Call** / **Chat on WhatsApp** buttons.
  - **If item is reserved by someone else:** Show *"Reserved / Handover in progress"*.
- **Giver View (Owner):**
  - Show **`Manage Requests (X)`** panel listing all Requesters with their pickup note, `Items Passed On` count, **Report** button, and **Accept Request** button.
  - When the Giver accepts a request:
    - That request becomes `approved`, the item becomes `reserved`, and all other pending requests become `waitlisted`.
    - Show the **Stay safe during handover** banner and reveal the approved Requester's phone number / WhatsApp link to the Giver.
    - Provide **Cancel Acceptance** (re-hides contact info and sets item back to `available`) and **Mark as Given** (sets item to `passed_on` and increments both members' stats).

### D. Post Ad Page (`/post`)
- Single-page form to give away an item for free:
  - **📱 Mobile Camera Capture:** Two action buttons:
    - **Take Photo** (Camera icon, Dusky Sage Green) - Opens phone's rear camera with `capture="environment"`
    - **Upload from Gallery** (ImagePlus icon, outline style) - File picker for existing photos
  - **Client-side compression:** Auto-resize to max 1200px, JPEG quality 0.8, reduces 4-10 MB to ~400 KB
  - **Photo preview grid:** 2x2/4-column layout, first photo marked as "Cover", remove button on each
  - **Up to 4 photo uploads** with live counter and disabled state at max
  - Title & Description.
  - Category dropdown & Condition selector (*Like New*, *Good*, *Fair / Needs Minor Repair*).
  - General Locality / City (public).
  - Preferred Pickup Window (e.g., *Weekends*, *Evenings after 6 PM*, *Flexible*).
  - Private Phone / WhatsApp number & Optional exact pickup instructions (stored privately; revealed only to the approved Requester).
  - Submit button: **Post Free Item** (goes live as `available`).

### E. Profile / My Activity Dashboard (`/profile`)
- Member summary with balanced reciprocity stats: `Items Given` and `Items Received`.
- Editable profile info (display name, default locality, private phone/WhatsApp number).
- Two main tabs mirroring the two core activities:
  1. **My Posts (Giving):** Items posted by the member, request counts, quick access to **Manage Requests**, **Cancel Acceptance**, **Mark as Given**, and **Delete**.
  2. **My Requests (Taking):** Items requested by the member with status pills (`Pending`, `Approved`, `Waitlisted`, `Given`), plus unlocked **Call / WhatsApp** details and safety banner for approved items.

### F. Authentication (`/auth`)
- Simple email/password or magic-link sign-in via Supabase Auth.
- In mock mode (`NEXT_PUBLIC_USE_MOCK=true`), allow instant demo sign-in / switching between 2–3 pre-seeded demo members so both Giver and Requester flows can be tested end-to-end.

### G. Admin Analytics & Moderation Dashboard (`/admin`)
- **Access Control:** Protected route accessible **only** when `is_admin === true`. Redirect non-admins cleanly.
- **Global Date-Range Filter Bar:** `Today | Last 7 Days | Last 30 Days | All Time`.
- **Tab 1 — Overview & Trends:**
  - **5 KPI Cards:** Total Users (with delta for selected period), Active Listings (`available`), Pending Requests, Completed Handovers (`passed_on`), and Open Reports.
  - **Date-Wise Activity Chart:** Bar/line chart (using `recharts` or lightweight SVG) showing daily new users, new listings, and completed `passed_on` transactions over the selected date range.
  - **Category Breakdown:** Table/chart showing each category's total listings, total requests, completed handovers, and completion rate %.
- **Tab 2 — Date-Wise Transactions Table:**
  - Filterable by Date Range, Status (`available`, `reserved`, `passed_on`, `hidden`), Category, and Location.
  - Columns: `Date`, `Item Title`, `Category`, `Location`, `Giver`, `Requester`, `Status`, `Requests Count`.
  - Working **Export CSV** button.
- **Tab 3 — Search & Location Insights:**
  - **Top Search Keywords** (ranked table with search count and average results).
  - **Zero-Result Searches** (highlighted separately to show unmet demand).
  - **Top Searched Locations / Localities** (ranked bar chart/table showing where demand is concentrated).
- **Tab 4 — Moderation & Trust Queue:**
  - **Reported Listings / Users:** List of open reports showing reason, reporter note, target listing/user, and one-tap actions: **Hide Listing**, **Restore Listing**, **Dismiss Report**.
  - **Reciprocity Watchlist:** Flag members where `items_received >= 5` and `items_passed_on === 0` so admin can spot potential resellers/hoarders.

## 2. Database Schema (`supabase/schema.sql`)
Provide complete SQL with Row Level Security (RLS) policies:
- `profiles`: `id`, `name`, `locality`, `phone_private`, `items_passed_on`, `items_received`, `created_at`
- `items`: `id`, `giver_id`, `title`, `description`, `category`, `condition`, `locality`, `pickup_window`, `pickup_instructions_private`, `images` (text[]), `status` (`available` | `reserved` | `passed_on` | `hidden`), `approved_request_id`, `created_at`
- `requests`: `id`, `item_id`, `requester_id`, `note`, `requester_phone_private`, `status` (`pending` | `approved` | `waitlisted` | `cancelled`), `created_at`
- `reports`: `id`, `item_id`, `reported_user_id`, `reporter_id`, `reason`, `details`, `created_at`

**RLS Requirement:** `phone_private` and `pickup_instructions_private` must never be selectable by unauthenticated users or non-approved requesters.

## 3. Pre-Seeded Sample Data
Include 10–12 realistic household listings across categories (e.g., study desk, mixer grinder, NCERT/engineering books, kids bicycle, wooden bookshelf, table lamp, ceiling fan, board games, dinnerware set, office chair) with clean placeholder/Unsplash images.

## 4. Execution Plan
1. Inspect workspace and scaffold Next.js + TypeScript + Tailwind CSS if empty.
2. Configure Freeo color tokens and typography in Tailwind / `globals.css`.
3. Create `.env.example`, Supabase client, `supabase/schema.sql`, `supabase/seed.sql`, and the `src/lib/data/` layer supporting both Supabase and `localStorage` mock mode.
4. Build reusable UI components (`Header`, `FreeBanner`, `CategoryBar`, `ListingCard`, `RequestModal`, `SafetyBanner`, `ReportModal`, `StatusBadge`).
5. Build all routes (`/`, `/item/[id]`, `/post`, `/profile`, `/auth`).
6. Run `npm run build` to confirm zero errors.
7. Write a concise `README.md` with local run instructions, Supabase setup steps, and Vercel/Render deployment steps.


