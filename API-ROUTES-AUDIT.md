# API Routes Audit - Rate Limiting & Friend Requests

## ✅ All Routes Checked & Working

### Rate Limited Routes (All Updated)

All rate-limited routes now show friendly messages like:

- `"whoa there! slow down a bit. try again in 45 seconds."`
- `"whoa there! slow down a bit. try again in 3 minutes."`

#### 1. Friend Requests

**Route**: `POST /api/social/request`

- **Limit**: 20 requests per hour
- **Purpose**: Send friend request by username
- **Rate Limit Key**: `FRIEND_REQUEST`
- **Features**:
  - ✅ Case-insensitive username lookup
  - ✅ Prevents self-friending
  - ✅ Checks for existing friendship
  - ✅ Checks for duplicate requests

#### 2. Profile Updates

**Route**: `PATCH /api/v1/auth/profile`

- **Limit**: 10 updates per 5 minutes
- **Purpose**: Update username, image, profile visibility
- **Rate Limit Key**: `PROFILE_UPDATE`
- **Features**:
  - ✅ Username uniqueness check
  - ✅ Includes credentials for auth
  - ✅ User-friendly error messages

#### 3. Image Uploads

**Route**: `POST /api/v1/bingo/cells/[cellId]/images`

- **Limit**: 30 uploads per 5 minutes
- **Purpose**: Upload progress photos
- **Rate Limit Key**: `IMAGE_UPLOAD`
- **Features**:
  - ✅ Handles large files
  - ✅ Client-side compression
  - ✅ Ownership validation

#### 4. Comments

**Route**: `POST /api/feed/[feedItemId]/comments`

- **Limit**: 50 comments per 5 minutes
- **Purpose**: Add comments to feed items
- **Rate Limit Key**: `COMMENT`
- **Features**:
  - ✅ Friendship verification
  - ✅ Notification creation
  - ✅ Feed invalidation

#### 5. Reactions (Congrats)

**Route**: `POST /api/feed/[feedItemId]/reactions/toggle`

- **Limit**: 100 reactions per 5 minutes
- **Purpose**: Toggle congrats on feed items
- **Rate Limit Key**: `REACTION`
- **Features**:
  - ✅ Allows rage clicking!
  - ✅ Toggle on/off
  - ✅ Notification creation

---

### Friend Request Flow (No Rate Limiting)

These routes are **NOT rate limited** to ensure smooth UX:

#### 1. View Friend Requests

**Route**: `GET /api/social/requests`

- **No Rate Limit** ✅
- Returns pending requests sent TO current user
- Includes sender profile info
- Returns `pendingCount`

#### 2. Approve Friend Request

**Route**: `POST /api/social/requests/[id]/approve`

- **No Rate Limit** ✅
- Creates friendship (sorted IDs for uniqueness)
- Handles duplicate approvals gracefully
- Deletes the request
- Returns updated `pendingCount`
- **Fixed**: Now checks for existing friendship before creating

#### 3. Deny Friend Request

**Route**: `POST /api/social/requests/[id]/deny`

- **No Rate Limit** ✅
- Deletes the request
- Returns updated `pendingCount`

#### 4. View Friends List

**Route**: `GET /api/social/friends`

- **No Rate Limit** ✅
- Returns all friendships
- Includes bingo card stats (filled/completed cells)

#### 5. View Friend Suggestions

**Route**: `GET /api/social/suggestions`

- **No Rate Limit** ✅
- Returns friends-of-friends
- Shows mutual connections count

---

## Rate Limit Configuration Summary

| Action          | Old Limit | New Limit | Window | Rage Click Safe? |
| --------------- | --------- | --------- | ------ | ---------------- |
| Friend Requests | 10/hour   | 20/hour   | 1 hour | ✅ Yes           |
| Profile Updates | 5/15min   | 10/5min   | 5 min  | ✅ Yes           |
| Image Uploads   | 20/hour   | 30/5min   | 5 min  | ✅ Yes           |
| Comments        | 30/15min  | 50/5min   | 5 min  | ✅ Yes           |
| Reactions       | 60/15min  | 100/5min  | 5 min  | ✅✅ VERY Yes    |

---

## Error Handling

### Rate Limit Errors (429)

```json
{
  "error": "whoa there! slow down a bit. try again in 2 minutes.",
  "retryAfter": 120
}
```

### Friend Request Errors

- **User not found (404)**: `"User not found"`
- **Already friends (400)**: `"Already friends"`
- **Request already sent (400)**: `"Friend request already sent"`
- **Self-friend (400)**: `"Cannot send friend request to yourself"`
- **Unauthorized (403)**: `"Unauthorized"`

### Approval/Deny Errors

- **Request not found (404)**: `"Friend request not found"`
- **Not your request (403)**: `"Unauthorized"`
- **Already friends** (on approve): Gracefully handled, just deletes request

---

## Security Features

✅ **All authenticated routes** use `requireAuth()`
✅ **Credentials included** in all fetch calls
✅ **Ownership checks** before mutations
✅ **Friendship verification** for feed/comments
✅ **Rate limiting** on all write-heavy operations
✅ **No PII in logs** (removed email/username logging)
✅ **Unique constraints** prevent duplicate friendships
✅ **Race condition handling** for double-clicks

---

## What's NOT Rate Limited (Intentionally)

These are read-only or infrequent operations:

- ✅ Viewing friend requests (GET)
- ✅ Approving/denying requests (POST - but infrequent)
- ✅ Viewing friends list (GET)
- ✅ Viewing friend suggestions (GET)
- ✅ Viewing feed (GET)
- ✅ Viewing bingo cards (GET)
- ✅ Viewing notifications (GET)

---

## Testing Checklist

- [x] Friend requests work with any username casing
- [x] Can't create duplicate friendships
- [x] Can't approve request twice
- [x] Can't send request to yourself
- [x] Can't send duplicate requests
- [x] Rate limits show friendly messages
- [x] Rate limits reset in 5 minutes max
- [x] Can rage click reactions (100 allowed!)
- [x] All routes include credentials
- [x] No auth spam in logs

---

## Performance Notes

**In-Memory Rate Limiter**:

- ✅ Fast (no network calls)
- ✅ Auto-cleanup every 5 minutes
- ⚠️ Resets on server restart (acceptable for now)
- ⚠️ Won't work across multiple instances (use Redis for scale)

**For Production Scale (10k+ users)**:

- Move to Redis-based rate limiting
- Add rate limit monitoring/alerts
- Consider CDN caching for GET routes
