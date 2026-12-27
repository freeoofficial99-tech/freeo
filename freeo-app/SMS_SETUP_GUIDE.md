# SMS Service Setup for Production

## Overview

Currently, Freeo uses **mock SMS notifications** (console logs only). This guide shows how to integrate **real SMS** for production using multiple providers.

## Recommended Providers for India

### Option 1: MSG91 (Best for India) ⭐ **RECOMMENDED**

**Pros:**
- 🇮🇳 India-focused, excellent delivery rates
- 💰 Cheapest: ₹0.15-0.25 per SMS (~$0.002-0.003 USD)
- ✅ Support for DND/DNC numbers
- ✅ 10-digit sender IDs (e.g., FREEO)
- ✅ Transactional & promotional SMS
- ✅ OTP SMS support
- 📊 Good dashboard and analytics

**Cons:**
- Requires Indian business registration

**Cost:** ~₹150 for 1000 SMS ($1.80 USD)

---

### Option 2: Twilio (International, Easy Setup)

**Pros:**
- 🌍 Works worldwide
- 📚 Excellent documentation
- 🔧 Easy to set up
- ✅ No business registration needed initially

**Cons:**
- 💰 More expensive: $0.0079 per SMS to India
- ⚠️ Lower delivery rates to DND numbers in India
- May need additional verification for Indian numbers

**Cost:** ~$8 for 1000 SMS

---

### Option 3: AWS SNS (If using AWS)

**Pros:**
- ☁️ Integrates with AWS ecosystem
- 💰 Cost-effective at scale
- 🔒 Enterprise-grade reliability

**Cons:**
- More complex setup
- Requires AWS account management

**Cost:** $0.00645 per SMS to India

---

## Setup Guide: MSG91 (Recommended)

### Step 1: Create MSG91 Account

1. Go to https://msg91.com
2. Click **"Sign Up"**
3. Fill in:
   - Business name
   - Email
   - Phone number
4. Verify email and phone
5. Complete KYC (Indian business documents or Aadhaar)

### Step 2: Get API Credentials

1. Login to MSG91 dashboard
2. Go to **Developer** → **API Keys**
3. Copy your **Auth Key** (looks like: `123456AbCdEfGhIjKlMnOpQr`)
4. **SAVE THIS SECURELY**

### Step 3: Create SMS Template (Required in India)

1. Go to **Templates** → **Manage Templates**
2. Click **"Add Template"**
3. Fill in:
   - **Template Name:** `item_requested_notification`
   - **Template Type:** Transactional
   - **Template Content:**
     ```
     🔔 ##NAME## requested your item "##ITEM##" on Freeo. Check the app to review the request!
     ```
   - **Variables:** NAME, ITEM
4. Submit for approval (takes 1-2 hours)

**Repeat for other templates:**
- `item_posted_notification`
- `request_approved_notification`
- `request_cancelled_notification`

### Step 4: Configure Sender ID

1. Go to **Sender ID** → **Add Sender ID**
2. Enter: `FREEO` (6 characters, uppercase)
3. Submit for approval (may require business documents)

### Step 5: Add Environment Variables

Add to Vercel (or `.env.local` for testing):

```env
# MSG91 Configuration
MSG91_AUTH_KEY=your_auth_key_here
MSG91_SENDER_ID=FREEO
MSG91_ROUTE=4

# Template IDs (get these after templates are approved)
MSG91_TEMPLATE_ITEM_POSTED=1234567890
MSG91_TEMPLATE_ITEM_REQUESTED=1234567891
MSG91_TEMPLATE_REQUEST_APPROVED=1234567892
MSG91_TEMPLATE_REQUEST_CANCELLED=1234567893
```

### Step 6: Install MSG91 SDK

```bash
npm install msg91-node
```

### Step 7: Update SMS Service Code

Replace `src/lib/smsService.ts` with:

```typescript
// SMS Notification Service - MSG91 Integration
import MSG91 from 'msg91-node';

const USE_PRODUCTION_SMS = process.env.NODE_ENV === 'production';
const MSG91_AUTH_KEY = process.env.MSG91_AUTH_KEY;
const MSG91_SENDER_ID = process.env.MSG91_SENDER_ID || 'FREEO';

// Initialize MSG91 client (only in production)
let msg91Client: any = null;
if (USE_PRODUCTION_SMS && MSG91_AUTH_KEY) {
  msg91Client = new MSG91(MSG91_AUTH_KEY);
}

export interface SMSNotification {
  to: string;
  message: string;
  type: 'item_posted' | 'item_requested' | 'request_approved' | 'request_cancelled';
}

/**
 * Send SMS notification via MSG91
 */
export async function sendSMSNotification(
  phone: string | null,
  message: string,
  type: SMSNotification['type']
): Promise<boolean> {
  if (!phone) {
    console.log('No phone number provided for SMS notification');
    return false;
  }

  // Format phone number (remove +91 if present, MSG91 adds it)
  const formattedPhone = phone.replace(/^\+91/, '').replace(/\s/g, '');

  // Validate phone number (10 digits for India)
  if (!/^[6-9]\d{9}$/.test(formattedPhone)) {
    console.error('Invalid phone number format:', phone);
    return false;
  }

  // Development/Mock mode
  if (!USE_PRODUCTION_SMS || !msg91Client) {
    console.log('📱 SMS Notification (Mock Mode):');
    console.log('To:', formattedPhone);
    console.log('Type:', type);
    console.log('Message:', message);
    return true;
  }

  // Production mode - send real SMS via MSG91
  try {
    const response = await msg91Client.sendSMS({
      sender: MSG91_SENDER_ID,
      route: '4', // Transactional route
      country: '91',
      sms: [
        {
          message: message,
          to: [formattedPhone],
        },
      ],
    });

    console.log('✅ SMS sent successfully via MSG91:', response);
    return true;
  } catch (error) {
    console.error('❌ Failed to send SMS via MSG91:', error);
    return false;
  }
}

/**
 * Generate SMS message for item posted
 */
export function generateItemPostedMessage(itemTitle: string): string {
  return `✅ Your item "${itemTitle}" has been posted on Freeo! You'll receive notifications when someone requests it.`;
}

/**
 * Generate SMS message for item requested (notify giver)
 */
export function generateItemRequestedMessage(
  itemTitle: string,
  requesterName: string
): string {
  return `🔔 ${requesterName} requested your item "${itemTitle}" on Freeo. Check the app to review the request!`;
}

/**
 * Generate SMS message for request approved (notify requester)
 */
export function generateRequestApprovedMessage(
  itemTitle: string,
  giverName: string
): string {
  return `🎉 Great news! ${giverName} approved your request for "${itemTitle}". Open Freeo to see pickup details.`;
}

/**
 * Generate SMS message for request cancelled
 */
export function generateRequestCancelledMessage(itemTitle: string): string {
  return `ℹ️ The request for "${itemTitle}" has been cancelled. The item is available again on Freeo.`;
}
```

### Step 8: Deploy to Vercel

```bash
# Install new dependency
npm install msg91-node

# Test build
npm run build

# Push to GitHub
git add .
git commit -m "Add MSG91 SMS integration"
git push origin main

# Add environment variables in Vercel:
# Settings → Environment Variables → Add:
# MSG91_AUTH_KEY = your_auth_key
# MSG91_SENDER_ID = FREEO
```

Vercel will auto-redeploy. SMS will now work in production!

---

## Setup Guide: Twilio (Alternative)

### Step 1: Create Twilio Account

1. Go to https://www.twilio.com
2. Sign up (email + phone verification)
3. Complete onboarding wizard

### Step 2: Get Credentials

1. Go to **Console** → **Account Info**
2. Copy:
   - **Account SID**
   - **Auth Token**
3. Go to **Phone Numbers** → Buy a number (or use trial number)
4. Copy **Phone Number** (format: +1234567890)

### Step 3: Environment Variables

```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890
```

### Step 4: Install Twilio SDK

```bash
npm install twilio
```

### Step 5: Update SMS Service

```typescript
import twilio from 'twilio';

const USE_PRODUCTION_SMS = process.env.NODE_ENV === 'production';
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER;

// Initialize Twilio client
let twilioClient: any = null;
if (USE_PRODUCTION_SMS && TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN) {
  twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
}

export async function sendSMSNotification(
  phone: string | null,
  message: string,
  type: SMSNotification['type']
): Promise<boolean> {
  if (!phone) return false;

  // Ensure phone has country code
  const formattedPhone = phone.startsWith('+') ? phone : `+91${phone}`;

  if (!USE_PRODUCTION_SMS || !twilioClient) {
    console.log('📱 SMS Notification (Mock Mode):', formattedPhone, message);
    return true;
  }

  try {
    const result = await twilioClient.messages.create({
      body: message,
      from: TWILIO_PHONE_NUMBER,
      to: formattedPhone,
    });

    console.log('✅ SMS sent via Twilio:', result.sid);
    return true;
  } catch (error) {
    console.error('❌ Twilio SMS failed:', error);
    return false;
  }
}
```

---

## User Settings: Enable/Disable SMS

Users should be able to opt in/out of SMS notifications.

### Update Profile Schema

In `supabase/schema.sql`, add:

```sql
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS sms_notifications BOOLEAN DEFAULT true;
```

### Update Profile Settings Page

Create toggle in user settings:

```tsx
<label>
  <input
    type="checkbox"
    checked={smsNotifications}
    onChange={(e) => updateProfile({ sms_notifications: e.target.checked })}
  />
  Receive SMS notifications
</label>
```

### Check Before Sending

Already implemented in code:

```typescript
// Only send if user has SMS enabled
if (user.sms_notifications && user.phone_private) {
  await sendSMSNotification(user.phone_private, message, type);
}
```

---

## Cost Estimation

### MSG91 Costs (India)

**Free Tier:** ₹20 credits (~133 SMS)

**Paid:**
- Transactional SMS: ₹0.15-0.25 per SMS
- 1000 SMS = ₹150-250 ($1.80-3 USD)
- 10,000 SMS = ₹1,500-2,500 ($18-30 USD)

### Twilio Costs

**Free Trial:** $15 credits (~1,900 SMS to India)

**Paid:**
- SMS to India: $0.0079 per message
- 1000 SMS = $7.90 USD
- 10,000 SMS = $79 USD

### Expected Usage

Assuming 1000 active users:
- 10 items posted per day = 10 SMS
- 20 requests per day = 20 SMS (giver notification)
- 10 approvals per day = 10 SMS (requester notification)

**Total: ~40 SMS/day = 1,200 SMS/month**

**Monthly Cost:**
- MSG91: ₹180-300 (~$2.16-3.60)
- Twilio: ~$9.50

---

## Testing in Development

### Test Mode (without spending credits)

Set environment to development:

```env
NODE_ENV=development
# SMS will only log to console, not actually send
```

### Test with Real Phone

For testing, temporarily set:

```env
NODE_ENV=production
MSG91_AUTH_KEY=your_test_key
```

Send test SMS to your own number.

---

## Monitoring & Logs

### MSG91 Dashboard

1. **SMS Logs:** See all sent messages, delivery status
2. **Failed Messages:** Investigate why SMS failed
3. **Credits:** Monitor remaining balance
4. **Analytics:** Delivery rates, timing stats

### Vercel Logs

Check function logs for SMS errors:

```bash
vercel logs --follow
```

Look for:
- `✅ SMS sent successfully`
- `❌ Failed to send SMS`

---

## Best Practices

### 1. Rate Limiting

Prevent spam:

```typescript
// Check if user sent SMS recently (in last 5 minutes)
const recentlySent = await checkRecentSMS(userId);
if (recentlySent) {
  console.log('SMS rate limit: User sent SMS recently');
  return false;
}
```

### 2. Retry Logic

Retry failed SMS once:

```typescript
let attempts = 0;
while (attempts < 2) {
  try {
    await sendSMS(...);
    break;
  } catch (error) {
    attempts++;
    if (attempts === 2) throw error;
    await sleep(1000); // Wait 1 second
  }
}
```

### 3. Error Handling

Don't block user flow if SMS fails:

```typescript
try {
  await sendSMSNotification(...);
} catch (error) {
  // Log error but don't throw - SMS is optional
  console.error('SMS failed but continuing:', error);
}
```

### 4. Phone Validation

Validate before sending:

```typescript
function isValidIndianPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(cleaned);
}
```

### 5. Opt-Out Mechanism

Always provide opt-out:

- Settings page toggle
- "Reply STOP to unsubscribe" in SMS
- Honor DND lists

---

## Security

### Never Expose API Keys

❌ **DON'T:**
```typescript
const apiKey = "1234567890abcdef"; // Hard-coded
```

✅ **DO:**
```typescript
const apiKey = process.env.MSG91_AUTH_KEY;
```

### Server-Side Only

SMS should ONLY be sent from:
- Server-side Next.js API routes
- Supabase Edge Functions
- Server actions

**NEVER** send SMS from client-side JavaScript.

### Sanitize User Input

```typescript
// Remove any potential command injection
const cleanMessage = message.replace(/[<>]/g, '');
```

---

## Troubleshooting

### "SMS not sending in production"

**Check:**
1. Environment variables set in Vercel
2. `NODE_ENV` is "production"
3. MSG91/Twilio credentials are correct
4. Check Vercel function logs for errors

### "Invalid phone number"

**Fix:**
- Ensure format: +91XXXXXXXXXX or 10 digits
- Remove spaces and special characters
- Validate before sending

### "Template not approved" (MSG91)

**Solution:**
- Check MSG91 dashboard → Templates
- Wait for approval (1-2 hours)
- Use DLT-approved templates only

### "High costs"

**Optimize:**
- Only send critical notifications
- Batch notifications (daily digest instead of instant)
- Use in-app notifications for non-urgent
- Monitor usage in provider dashboard

---

## Comparison Table

| Feature | MSG91 | Twilio | AWS SNS |
|---------|-------|--------|---------|
| **Cost per SMS (India)** | ₹0.15-0.25 | $0.0079 | $0.00645 |
| **1000 SMS cost** | ₹150-250 ($2-3) | $7.90 | $6.45 |
| **Delivery in India** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ |
| **Setup complexity** | Medium | Easy | Hard |
| **DND support** | ✅ Yes | ⚠️ Limited | ✅ Yes |
| **Business registration** | Required | Not required | Not required |
| **Dashboard** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |
| **Support** | Good | Excellent | Good |
| **Free tier** | ₹20 credits | $15 credits | None |

---

## Recommendation

**For India-focused Freeo:**

1. **Start:** MSG91 (best delivery + cheapest)
2. **Alternative:** Twilio (if no business registration)
3. **Scale:** AWS SNS (if already using AWS)

**Monthly Budget:** ₹200-500 ($2.40-6 USD) for ~1000-2000 SMS

---

## Quick Start Command

```bash
# Install MSG91
npm install msg91-node

# Or Twilio
npm install twilio

# Add to .env.local for testing
echo "MSG91_AUTH_KEY=your_key" >> .env.local
echo "MSG91_SENDER_ID=FREEO" >> .env.local

# Test build
npm run build

# Deploy
git add .
git commit -m "Add SMS integration"
git push origin main
```

Then add environment variables in Vercel dashboard!

---

**Need help?** MSG91 Support: https://msg91.com/help
