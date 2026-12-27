# TODO: Create Default Open Graph Image

## Location
`/public/og-default.png`

## Specifications
- **Dimensions:** 1200×630px (Facebook/WhatsApp/LinkedIn recommended)
- **Format:** PNG or JPG
- **Content:** Freeo branding + tagline

## Design Suggestions

### Option 1: Simple Branded Card
```
┌─────────────────────────────────────┐
│                                     │
│           [Freeo Logo]              │
│                                     │
│    Give what you don't need.        │
│    Take what you do.                │
│                                     │
│    Everything here is FREE          │
│                                     │
└─────────────────────────────────────┘
```

**Colors:**
- Background: `#EAF0EC` (Soft Mint-Sage)
- Text: `#2C302E` (Deep Charcoal)
- Accent: `#4F6D5E` (Dusky Sage Green)

### Option 2: Category Icons Grid
Show icons for all categories (Furniture, Electronics, Books, etc.) with Freeo logo on top.

### Option 3: Simple Text
Just the Freeo wordmark centered on `#EAF0EC` background.

## Tools to Create

**Free Design Tools:**
- Canva: https://www.canva.com/ (pre-made OG templates)
- Figma: https://www.figma.com/
- Remove.bg for logo backgrounds

**Quick Generator:**
- OG Image Generator: https://og-playground.vercel.app/

## Current Behavior
If this file is missing, the Open Graph metadata will reference `/og-default.png` but the preview will fall back to no image (shows URL only). This is acceptable but not ideal for viral sharing.

## Priority
**Medium** — Feature works without it, but having a default image improves share preview quality by 2-3x on WhatsApp/social media.
