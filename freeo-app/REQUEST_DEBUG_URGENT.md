# URGENT: Request Visibility Debug Guide

## Problem
Requests are not showing up for the giver (Priya) even after Rahul has submitted a request.

## Quick Debug Steps

### Step 1: Run Console Script (MOST IMPORTANT)

1. **Open your app in browser** (Chrome/Firefox/Edge)
2. **Press F12** to open Developer Tools
3. **Click "Console" tab**
4. **Copy ALL the code from `debug-console-script.js`**
5. **Paste into console and press Enter**

You will see output like:
```
🔍 FREEO REQUEST DEBUGGER

📋 CURRENT STATE:
Current User ID: priya-id
Current User Name: Priya Sharma
Total Profiles: 3
Total Items: 6
Total Requests: 1

👥 ALL USERS:
- Priya Sharma (ID: priya-id)
- Rahul Kumar (ID: rahul-id)
- Anjali Reddy (ID: anjali-id)

📦 ALL ITEMS:
...

📨 ALL REQUESTS:
...
```

**What to look for:**
- ✅ If "Total Requests: 0" → No requests have been created
- ✅ If "Total Requests: 1+" → Requests exist, check details

### Step 2: Verify Request Was Created

Look for this section in console output:
```
📨 ALL REQUESTS:
💬 Request #12345678...
   Requester: Rahul Kumar (rahul-id)
   Item: [Item Name] (item-123)
   Item Owner: Priya Sharma
   Note: "..."
   Status: pending
   Created: [timestamp]
```

**If NO requests shown:**
→ The request was never created. Proceed to Step 3.

**If request IS shown:**
→ The request exists in localStorage. Proceed to Step 4.

### Step 3: Create a Test Request (If No Requests Exist)

**Using the debug script:**
```javascript
// In console (after running the debug script)
freeoDebug.switchUser("rahul")  // Switch to Rahul
// Wait for page reload, then:
// 1. Navigate to Priya's item
// 2. Click "Request Item"
// 3. Fill form and submit
// 4. Check if alert says "Request sent successfully!"
```

**OR manually:**
1. User menu → Switch to Rahul Kumar
2. Go to home page
3. Find an item posted by Priya
4. Click on it
5. Click "Request Item" button
6. Fill in note: "I need this"
7. Click Submit
8. **CHECK**: Does alert say "Request sent successfully!"?
   - ✅ Yes → Request created, run debug script again
   - ❌ No → Check browser console for errors

### Step 4: Check Browser Console Logs

After running the app, check console for these logs:

**When Rahul requests an item:**
```
✅ [ItemDetail] Request created successfully: {
  id: "...",
  requester_id: "rahul-id",
  item_id: "...",
  ...
}
```

**When Priya views her item:**
```
🔍 [ItemDetail] Giver viewing their item: {
  itemId: "...",
  userId: "priya-id",
  requestsFound: 1,
  requests: [...]
}

🔍 [ItemDetail] Render state: {
  itemGiverId: "priya-id",
  currentUserId: "priya-id",
  isGiver: true,
  itemRequestsCount: 1,
  ...
}
```

**What to check:**
- `isGiver` should be `true`
- `itemRequestsCount` should be `1` (or more)
- If `itemRequestsCount: 0` even though request exists → BUG FOUND

### Step 5: Visual Verification

When logged in as Priya and viewing her item, you should see:

```
┌─────────────────────────────────┐
│ Manage Requests (1)             │  ← Should show count
├─────────────────────────────────┤
│ Rahul Kumar                     │
│ Given: 0                        │
│ [pending]                       │
│ "I need this"                   │
│                                 │
│ [Accept Request]                │
└─────────────────────────────────┘
```

**If you see:**
- "Manage Requests (0)" → Requests not loading
- Section not visible at all → `isGiver` might be false

## Common Issues & Solutions

### Issue 1: "No requests exist in localStorage"

**Cause:** Requests were never created OR localStorage was cleared

**Solution:**
1. Switch to Rahul
2. Create a new request
3. Verify alert says "success"
4. Run debug script again

### Issue 2: "Request exists but count is 0"

**Cause:** `getByItemId()` is not returning the request

**Check:**
- Item ID in request matches item ID being viewed
- Run debug script and compare:
  - Request's `item_id` field
  - Item's `id` field
- They must match exactly

**Solution:**
```javascript
// In console
const requests = JSON.parse(localStorage.getItem('freeo_requests'));
const items = JSON.parse(localStorage.getItem('freeo_items'));

// Find mismatch
requests.forEach(req => {
    const item = items.find(i => i.id === req.item_id);
    if (!item) {
        console.log('ORPHANED REQUEST:', req);
    }
});
```

### Issue 3: "isGiver is false"

**Cause:** User ID doesn't match giver ID

**Check:**
```javascript
// In console (after running debug script)
const item = freeoDebug.items[0]; // Or find specific item
console.log('Item giver:', item.giver_id);
console.log('Current user:', freeoDebug.currentUserId);
console.log('Match?', item.giver_id === freeoDebug.currentUserId);
```

**Solution:**
- Make sure you're logged in as the user who posted the item
- Check user IDs are consistent
- Try switching users using debug script

### Issue 4: "Users getting mixed up"

**Cause:** Browser caching or multiple tabs

**Solution:**
1. Close ALL tabs of your app
2. Clear browser cache (Cmd+Shift+Delete / Ctrl+Shift+Delete)
3. Open ONE new tab
4. Navigate to app
5. Try flow again

### Issue 5: "React not re-rendering"

**Cause:** State not updating after data changes

**Solution:**
1. Hard refresh page (Cmd+Shift+R / Ctrl+Shift+R)
2. Check React DevTools if installed
3. Look for state updates in Components tab

## Testing Protocol

Follow this EXACT sequence:

### Test 1: Fresh Flow
```
1. Run debug script → Note current state
2. Switch to Priya
3. Post a NEW item → Note item ID from URL
4. Run debug script → Verify item exists
5. Switch to Rahul
6. Navigate to Priya's NEW item (use the ID)
7. Request item → Check alert
8. Run debug script → Verify request exists
9. Switch back to Priya
10. Navigate to same item
11. Run debug script → Check isGiver and requestsFound
12. Check UI → Should see "Manage Requests (1)"
```

### Test 2: Using Debug Helper
```javascript
// In console after running debug script

// 1. Switch to Priya
freeoDebug.switchUser("priya")

// After page reload, in console:
// 2. Find your item ID
freeoDebug.items.filter(i => i.giver_id === freeoDebug.currentUserId)
// Copy one item ID, e.g., "item-123"

// 3. Switch to Rahul
freeoDebug.switchUser("rahul")

// After page reload, in console:
// 4. Create request manually
freeoDebug.createTestRequest("item-123", "Test request from console")

// After page reload:
// 5. Switch back to Priya
freeoDebug.switchUser("priya")

// After page reload:
// 6. Navigate to /item/item-123 in browser
// 7. Check if request appears
```

## What to Share if Still Broken

If still not working after all steps, share:

1. **Console output** from debug script (copy entire output)
2. **Browser console** errors (screenshot)
3. **Network tab** (check if any failed requests)
4. **This info:**
   - Browser: Chrome/Firefox/Safari?
   - Version: ?
   - Mode: localhost or production?
   - `NEXT_PUBLIC_USE_MOCK`: true or false?

## Emergency Reset

If completely stuck, do a fresh start:

```javascript
// In console
localStorage.clear();
sessionStorage.clear();
window.location.reload();

// App will reseed with fresh demo data
// Try the flow again
```

## Next Steps

After running the debug script, reply with:

1. The "Total Requests" count
2. Whether request shows in "ALL REQUESTS" section
3. The "ANALYSIS FOR CURRENT USER" output
4. Any errors in browser console

This will help identify exactly where the issue is!
