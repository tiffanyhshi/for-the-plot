# @Mentions Feature

## Overview

Users can now tag friends in comments using @mentions, which will trigger notifications.

## How It Works

### 1. Writing Mentions

- Type `@` followed by a username (e.g., `@alice`)
- Valid usernames: 3-20 characters (letters, numbers, underscores)
- Case-insensitive matching

### 2. Validation

- ✅ Only **friends** can be mentioned
- ✅ Non-friends will be ignored (no notification)
- ✅ Self-mentions are ignored
- ✅ Duplicate mentions are deduplicated

### 3. Display

- @mentions appear in **orange (#E54B01)** and **bold**
- Username is automatically lowercased
- Works in all comment displays (inline and expanded)

### 4. Notifications

- **Type**: `MENTION`
- **Title**: "You were mentioned"
- **Message**: "@username mentioned you in a comment"
- **Includes**: Comment preview (first 100 chars)
- **Clicking**: Takes user to the feed item with the comment

## Examples

```typescript
// Valid mentions
"@alice great job!" → Alice gets notified
"hey @bob and @charlie!" → Bob and Charlie get notified
"@ALICE this is cool" → alice gets notified (case-insensitive)

// Invalid mentions
"@a" → Too short (min 3 chars)
"@unknownuser" → Not a friend (ignored)
"@myself" → Self-mention (ignored)
```

## Technical Details

### Files Changed

1. **`src/lib/mentions.ts`** - Mention parsing utilities
2. **`src/app/api/feed/[feedItemId]/comments/route.ts`** - Backend mention detection & notifications
3. **`src/components/feed/feed-item-card.tsx`** - Frontend mention styling
4. **`src/components/bingo/notifications-modal.tsx`** - Mention notification handling
5. **`prisma/schema.prisma`** - Added `MENTION` to `NotificationType` enum

### Key Functions

**`extractMentions(text: string): string[]`**

- Extracts all @mentions from text
- Returns array of usernames (without @)
- Deduplicates and lowercases

**`parseMentionsForDisplay(text: string)`**

- Splits text into segments
- Marks which segments are mentions
- Used for frontend rendering

### Database

```prisma
enum NotificationType {
  // ... other types
  MENTION // Added for @mentions
}
```

### API Flow

1. User submits comment with @mentions
2. API extracts mentions using `extractMentions()`
3. Validates mentions against friendship list
4. Creates notifications for valid mentioned users
5. Also creates standard comment notification for post author

### Notification Metadata

```typescript
{
  feedItemId: string;
  commentId: string;
  actorId: string;
  actorUsername: string;
  commentPreview: string; // First 100 chars
}
```

## Testing

1. **Create test friends**:
   - User A and User B must be friends
2. **Test scenarios**:

   ```
   ✓ A posts, B comments "@userA nice!" → A gets mention notification
   ✓ A posts, B comments "hello @nonFriend" → No notification sent
   ✓ A posts, A comments "@userA test" → No self-mention notification
   ✓ Multiple mentions: "@alice @bob cool!" → Both notified
   ```

3. **Check notification display**:
   - Orange/bold styling for @mentions
   - Clicking notification navigates to feed item
   - Comment preview shows in notification

## Future Enhancements

- [ ] Autocomplete dropdown while typing @mentions
- [ ] Mention search/filter
- [ ] Mention analytics (most mentioned users)
- [ ] @ mentions in other contexts (cell descriptions, etc.)
