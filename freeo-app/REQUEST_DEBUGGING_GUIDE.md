# Request Flow Debugging Guide

## Problem Report
User posted an ad from Priya demo user, sent request from Rahul demo user, but when logging back in as Priya, the request doesn't appear.

## How Request Flow Should Work

### 1. **Creating a Request (Rahul's perspective)**
- Rahul views an item posted by Priya
- Clicks "Request Item" button
- Fills in note and optional phone number
- Submits request

**What happens in code:**
```
requests.create({ item_id, note, phone }, rahul_id)
→ mockRequests.create() in mockData.ts
→ Creates Request object with status: 'pending'
→ Saves to localStorage: freeo_requests
```

### 2. **Viewing Requests (Priya's perspective)**
- Priya views her own item
- Code checks: `if (currentUser.id === item.giver_id)`
- If true, loads: `requests.getByItemId(item_id)`
- Displays "Manage Requests (X)" section

**What happens in code:**
```
loadData() in ItemDetailPage
→ Check if user is giver
→ If yes: requests.getByItemId(itemId)
→ mockRequests.getByItemId() in mockData.ts
→ Filter requests where item_id matches
→ Attach requester profile to each request
→ Set itemRequests state
→ Render "Manage Requests" section
```

## Debugging Steps

### Step 1: Use the Debug Tool

1. Open `debug-requests.html` in your browser
2. Navigate to your app URL in another tab
3. Keep debug tool open while testing

**The debug tool shows:**
- Current logged-in user
- All profiles in localStorage
- All items in localStorage  
- All requests in localStorage (real-time, refreshes every 2 seconds)

### Step 2: Test the Flow

**In your main app:**

1. **Login as Priya**
   - User menu → Switch to Priya Sharma
   - Debug tool should show: Current User = priya-id

2. **Post an Item**
   - Click "Post Ad"
   - Fill form and submit
   - Copy the Item ID from URL (e.g., `/item/abc123`)
   - Debug tool should show new item with Giver ID = priya-id

3. **Switch to Rahul**
   - User menu → Switch to Rahul Kumar
   - Debug tool should show: Current User = rahul-id

4. **Request the Item**
   - Navigate to Priya's item
   - Click "Request Item"
   - Fill in note: "I need this for my new apartment"
   - Submit request
   - **CHECK DEBUG TOOL**: Should show new request with:
     - requester_id = rahul-id
     - item_id = (Priya's item ID)
     - status = pending

5. **Switch Back to Priya**
   - User menu → Switch to Priya Sharma
   - Debug tool should show: Current User = priya-id

6. **View the Item**
   - Navigate to the same item
   - **Should see**: "Manage Requests (1)" section
   - **Should show**: Rahul's request with "Accept Request" button

### Step 3: Check Console Logs

Add temporary logging to debug the issue. Open browser DevTools → Console.

**Expected console output when Priya views the item:**
```
Current User ID: priya-id
Item Giver ID: priya-id
Is Giver: true
Requests found: 1
```

### Step 4: Manual localStorage Inspection

Open browser DevTools → Application (Chrome) / Storage (Firefox) → Local Storage → Your App URL

**Check these keys:**
1. `freeo_current_user` - Should be "priya-id"
2. `freeo_requests` - Should be an array with at least one request
3. Look for request with:
   ```json
   {
     "id": "...",
     "requester_id": "rahul-id",
     "item_id": "(your item id)",
     "note": "I need this...",
     "status": "pending",
     "created_at": "..."
   }
   ```

## Common Issues & Solutions

### Issue 1: Requests array is empty
**Symptom**: `freeo_requests` localStorage key is `[]` or doesn't exist

**Causes:**
- Request creation failed
- localStorage was cleared
- Different browser/incognito mode

**Solution:**
- Use debug tool to verify request was created
- Check browser console for errors during request submission
- Make sure not using incognito mode (each tab has separate localStorage)

### Issue 2: Request has wrong item_id
**Symptom**: Request exists but doesn't show up for Priya's item

**Cause:** Request was created with wrong item_id

**Solution:**
1. In debug tool, check request's item_id matches Priya's item id
2. If not matching, delete the request using debug tool
3. Try creating request again, ensuring correct item is loaded

### Issue 3: User IDs don't match
**Symptom**: `currentUser.id !== item.giver_id` even though Priya is logged in

**Causes:**
- Demo user IDs are inconsistent
- User switched but localStorage didn't update

**Solution:**
1. Check debug tool for actual user IDs being used
2. Verify `freeo_current_user` matches the profile ID
3. Hard refresh (Cmd+Shift+R / Ctrl+Shift+R)

### Issue 4: React state not updating
**Symptom**: localStorage has the request, but UI doesn't show it

**Cause:** Page didn't reload after user switch

**Solution:**
- Current code has `window.location.reload()` after user switch
- If not working, manually refresh page after switching users
- Check React DevTools to see if `itemRequests` state is populated

## Testing with Debug Tool

### Test 1: Create Request Manually

1. In debug tool, note Priya's item ID
2. Switch to Rahul in debug tool
3. Enter Priya's item ID in "Test Request Flow" section
4. Enter a note
5. Click "Create Test Request"
6. Verify request appears in "All Requests" table
7. Switch to Priya in debug tool
8. Refresh main app
9. Navigate to that item
10. Should see request

### Test 2: Verify Request Filtering

Look at "All Requests" table in debug tool:
- **Requester column**: Should show "Rahul Kumar"
- **Item ID column**: Should show Priya's item title
- **Status**: Should be "pending"

## Expected vs Actual Behavior

### Expected Behavior ✅
1. Rahul creates request → Request saved to localStorage
2. Priya views item → Loads requests where `item_id` matches
3. UI shows "Manage Requests (1)"
4. Priya sees Rahul's request with "Accept Request" button

### If Not Working ❌

**Checkpoint 1: After Rahul creates request**
- Open debug tool → "All Requests" section
- **If empty**: Request creation failed
  - Check console for errors
  - Check if Rahul was logged in
  - Verify alert showed "Request sent successfully!"

**Checkpoint 2: After Priya switches back**
- Debug tool → "Current User" should show Priya
- If not, user switch failed
  - Try using debug tool's user switch buttons
  - Hard refresh browser

**Checkpoint 3: When Priya views item**
- Open React DevTools (if installed)
- Find ItemDetailPage component
- Check state:
  - `item.giver_id` should equal `currentUser.id`
  - `itemRequests` should be array with length > 0
- If `itemRequests` is empty:
  - Issue is in `requests.getByItemId()` call
  - Check item ID is correct
  - Verify request's item_id matches

## Code Verification

The request flow logic is in these files:

**Request Creation:**
- File: `src/lib/data/mockData.ts`
- Function: `mockRequests.create()`
- Line: ~833

**Request Retrieval:**
- File: `src/lib/data/mockData.ts`
- Function: `mockRequests.getByItemId()`
- Line: ~794

**UI Display:**
- File: `src/app/item/[id]/page.tsx`
- Section: "Manage Requests"
- Line: ~417

## Next Steps

1. Use debug tool to verify data is being saved
2. Check browser console for any errors
3. Verify user IDs are consistent
4. Test with fresh data (clear all mock data in debug tool, refresh app to reseed)
5. If still not working, share:
   - Screenshot of debug tool showing all requests
   - Screenshot of browser localStorage
   - Screenshot of item page when logged in as Priya
   - Browser console output

## Quick Fix: Reseed Data

If all else fails:
1. Open debug tool
2. Click "⚠️ Clear All Mock Data"
3. Refresh main app (will reseed with demo data)
4. Try flow again from scratch
