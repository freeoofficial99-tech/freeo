# Freeo — Project Rules & Conventions

**Freeo** is a community web platform where people give away unused household goods for free (*"Give what you don't need. Take what you do."*). It combines the simple, fast-scanning UI of **OLX.in** with the neighbor-to-neighbor spirit of **Pass It On**.

## Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS + Lucide React icons
- **Backend / Auth / Storage:** Cloudflare D1 (database), R2 (photos), Better Auth (sign-in)
- **Fallback Mode:** Support `NEXT_PUBLIC_USE_MOCK=true` with `localStorage`-persisted mock data so the app runs immediately out-of-the-box without a database.
- **Deployment Target:** Cloudflare Workers through vinext (must pass `npm run build` with zero TypeScript or ESLint errors).

## Design System & Color Tokens
Keep the aesthetic calm, trustworthy, eco-friendly, and free of any "charity" stigma.
- **Primary (Dusky Sage Green):** `#4F6D5E` — Logo, primary buttons (`Post Ad`, `Request Item`), active tabs
- **Primary Hover:** `#3F594C`
- **Accent (Warm Sand / Light Brown):** `#C9A98D` — Subtle borders, hover states, `Passed On` badges
- **Hero Banner Tint (Soft Mint-Sage):** `#EAF0EC` — Front `"Everything here is free"` banner background
- **Page Background (Cream / Off-White):** `#FAF9F6`
- **Card Surface (Pure White):** `#FFFFFF` with subtle `#EAE4DC` / `#E5E7EB` borders
- **Primary Text (Deep Charcoal):** `#2C302E`
- **Muted Text:** `#6B726E`
- **Typography:** `Inter` or `Plus Jakarta Sans`

## Role Model (Strict UX Rule)
**Who gives today can take tomorrow.**
- Do **NOT** create permanent "Giver" or "Requester" account types. Everyone is a single unified Member.
- Apply roles **contextually per listing**:
  - The member who posted an item is the **Giver** on that listing.
  - Anyone who clicks **Request Item** on it is a **Requester** on that listing.
- Always display balanced reciprocity stats on member profiles and request cards:
  - `Items Given: X`
  - `Items Received: Y`

## Privacy & Safety Guardrails (Non-Negotiable)
1. **No Public Contact Info:** Never expose a Giver's phone number, email, or exact street address publicly on `/` or `/item/[id]`. Only show general locality (e.g., neighborhood and city).
2. **Acceptance Gate:** Reveal phone numbers, WhatsApp links (`https://wa.me/...`), and exact pickup instructions **exclusively** between the Giver and the **single approved Requester** (`status === 'approved'`). Enforce this in both UI and the server API (`src/server/api.ts`; D1 has no row-level security).
3. **Safety Warning Banner:** Show a compact `"Stay safe during handover"` card right before revealing contact details (meet in a public spot/security gate during daylight, never pay UPI/delivery fees, bring someone along for large items, never share OTPs or ID copies).
4. **Revoke Option:** Always provide a **Cancel Acceptance** button for the Giver on `reserved` items to re-hide their phone number and reopen the item if needed.
5. **Anti-Hoarding & Reporting:**
   - Limit new members to a maximum of **5 active `pending` requests** at a time.
   - Include a 1-tap **Report** button on `/item/[id]` and inside the Giver's request panel (`Asked for money/scam`, `Reseller/hoarder`, `No-show`, `Inappropriate`). Auto-hide listings temporarily if flagged by multiple unique members.
6. **Status Language:** Use **Available**, **Reserved**, and **Given** (never "Sold"). Never display a price—use a clean **FREE** badge.
7. **Admin Protection:** Restrict `/admin` strictly to members with `is_admin = true`. `search_logs` and admin analytics must never expose private phone numbers on public routes.


## Coding Standards
- Mobile-first responsive layouts (4-column desktop / 2-column mobile grid for listings).
- Keep components modular under `src/components/`.
- Isolate data access inside `src/lib/data/` so switching between the real API and mock mode requires only changing `NEXT_PUBLIC_USE_MOCK`.
- Validate all form inputs on both client and server.
