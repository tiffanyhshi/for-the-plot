# Progress Updates Feature

## Overview

This feature introduces **Progress Updates** as the primary entity for sharing progress on bingo cell goals. Progress updates replace/subsume `FeedItem` for photo-based updates. Instead of uploading photos one at a time, users can:

1. Select **multiple photos at once** (native iOS multi-select)
2. Add an **optional caption** to describe their progress
3. Choose **privacy level**: private / friends only / everyone
4. Have their update appear in the **social feed** with full engagement (comments, reactions)
5. View all progress updates on a cell in a **scrollable timeline** with "load more"

---

## Current State

### Existing Models

- `BingoCellImage` - Individual progress photos attached to a cell
- `FeedItem` - Aggregated activity events (including `PHOTOS_ADDED`)
- `FeedComment` / `FeedReaction` - Engagement on feed items
- `ActivityEvent` - Raw activity log

### Current Flow

1. User uploads ONE photo at a time
2. `BingoCellImage` record is created
3. `ActivityService.emitPhotosEvent()` creates/aggregates a `FeedItem`
4. Feed shows the update with image thumbnails

### Pain Points

- Single photo upload is tedious (no multi-select)
- No caption/description for photo uploads
- Progress photos displayed as flat list, not grouped updates
- Comments are on the feed item, but viewing a cell doesn't show the social context

---

## Proposed Solution

### Core Concept

**`ProgressUpdate` becomes the primary entity** for photo-based updates. It contains all the fields needed to be displayed in feeds, on cells, etc. We double-write to `FeedItem` during migration for backwards compatibility, but `ProgressUpdate` is the source of truth going forward.

### New Data Model

```prisma
enum ProgressUpdateVisibility {
  PRIVATE    // Only the owner can see
  FRIENDS    // Only friends can see
  EVERYONE   // Public to all users
}

model ProgressUpdate {
  id          String   @id @default(cuid())

  // Core fields
  cellId      String
  actorId     String   // Denormalized from cell->card->user for feed queries
  caption     String?  @db.VarChar(500)

  // Visibility
  visibility  ProgressUpdateVisibility @default(FRIENDS)

  // Feed-like fields (copied from FeedItem for self-sufficiency)
  summary     String   // Auto-generated: "added 3 photos to goal 'marathon'"
  cellLabel   String   // Denormalized for display without joins
  cardId      String   // Denormalized for filtering

  // Timestamps
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  // Relations
  cell        BingoCell @relation(fields: [cellId], references: [id], onDelete: Cascade)
  actor       User      @relation(fields: [actorId], references: [id], onDelete: Cascade)
  photos      ProgressUpdatePhoto[]
  comments    ProgressUpdateComment[]
  reactions   ProgressUpdateReaction[]

  // Legacy link (for migration, double-write)
  legacyFeedItemId String? @unique

  @@index([cellId, createdAt])
  @@index([actorId, createdAt])
  @@index([actorId, visibility, createdAt])
  @@index([cardId, createdAt])
}

model ProgressUpdatePhoto {
  id                String   @id @default(cuid())
  progressUpdateId  String
  url               String
  objectKey         String?  // R2 object key for deletion
  thumbnailUrl      String?
  alt               String?
  displayOrder      Int      @default(0)
  createdAt         DateTime @default(now())

  progressUpdate    ProgressUpdate @relation(fields: [progressUpdateId], references: [id], onDelete: Cascade)

  // Legacy link (for migration)
  legacyCellImageId String? @unique

  @@index([progressUpdateId, displayOrder])
}

model ProgressUpdateComment {
  id                String   @id @default(cuid())
  progressUpdateId  String
  authorId          String
  body              String   @db.VarChar(500)
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  progressUpdate    ProgressUpdate @relation(fields: [progressUpdateId], references: [id], onDelete: Cascade)
  author            User           @relation(fields: [authorId], references: [id], onDelete: Cascade)

  // Legacy link (for migration)
  legacyFeedCommentId String? @unique

  @@index([progressUpdateId, createdAt])
}

enum ProgressUpdateReactionType {
  CONGRATS
}

model ProgressUpdateReaction {
  id                String   @id @default(cuid())
  progressUpdateId  String
  userId            String
  type              ProgressUpdateReactionType @default(CONGRATS)
  createdAt         DateTime @default(now())

  progressUpdate    ProgressUpdate @relation(fields: [progressUpdateId], references: [id], onDelete: Cascade)
  user              User           @relation(fields: [userId], references: [id], onDelete: Cascade)

  // Legacy link (for migration)
  legacyFeedReactionId String? @unique

  @@unique([progressUpdateId, userId, type])
  @@index([progressUpdateId])
}
```

### Schema Changes to Existing Models

```prisma
model User {
  // ... existing fields ...
  progressUpdates         ProgressUpdate[]
  progressUpdateComments  ProgressUpdateComment[]
  progressUpdateReactions ProgressUpdateReaction[]
}

model BingoCell {
  // ... existing fields ...
  progressUpdates  ProgressUpdate[]   // NEW
  progressImages   BingoCellImage[]   // KEEP for backwards compat
}
```

### Key Design Decisions

1. **ProgressUpdate is self-sufficient**: Contains all fields needed for display (actorId, cellLabel, cardId, summary) without needing to join through cell->card->user.

2. **Own comments/reactions**: `ProgressUpdateComment` and `ProgressUpdateReaction` are separate from `FeedComment`/`FeedReaction`. During migration, we double-write to both.

3. **Three-tier visibility**:
   - `PRIVATE` - Only owner sees it (like a draft or personal journal)
   - `FRIENDS` - Only friends can see (default)
   - `EVERYONE` - Public to all users

4. **Legacy links**: Each new model has optional `legacy*Id` fields to track which old records they correspond to. This enables safe migration and potential rollback.

5. **Immutability**: Progress updates are immutable after creation. Users can only delete the entire update, not edit caption or add/remove photos.

---

## iOS Multi-Select Implementation

### Current Problem

The current implementation uses a standard `<input type="file">` which on iOS only allows single photo selection.

### Solution: Capacitor Camera Plugin

```typescript
// Use @capacitor/camera for native multi-select on iOS
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";

// Check if running in Capacitor
const isCapacitor = typeof window !== "undefined" && window.Capacitor?.isNativePlatform();

async function selectMultiplePhotos(): Promise<File[]> {
  if (isCapacitor) {
    // Native iOS/Android: Use Camera plugin with multiple select
    const result = await Camera.pickImages({
      quality: 80,
      limit: 10, // Max 10 photos
    });

    // Convert to File objects for upload
    const files = await Promise.all(
      result.photos.map(async (photo) => {
        const response = await fetch(photo.webPath!);
        const blob = await response.blob();
        return new File([blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" });
      }),
    );

    return files;
  } else {
    // Web fallback: Use file input with multiple attribute
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.multiple = true; // Enable multi-select on web
      input.onchange = () => {
        resolve(Array.from(input.files || []));
      };
      input.click();
    });
  }
}
```

### Capacitor Setup Required

```bash
# Install if not already installed
npm install @capacitor/camera

# iOS: Add to Info.plist
# NSPhotoLibraryUsageDescription - "Select photos for your progress updates"
# NSCameraUsageDescription - "Take photos for your progress updates"

# Sync native project
npx cap sync ios
```

---

## API Design

### New Endpoints

#### `POST /api/v1/bingo/cells/:cellId/progress-updates`

Create a new progress update with multiple photos.

**Request Body:**

```json
{
  "caption": "finally ran my first 5k! 🏃‍♀️",
  "visibility": "FRIENDS",
  "photos": [
    { "url": "https://...", "objectKey": "...", "thumbnailUrl": "..." },
    { "url": "https://...", "objectKey": "...", "thumbnailUrl": "..." }
  ]
}
```

**Response:**

```json
{
  "progressUpdate": {
    "id": "...",
    "cellId": "...",
    "actorId": "...",
    "caption": "finally ran my first 5k! 🏃‍♀️",
    "visibility": "FRIENDS",
    "summary": "added 2 photos to goal 'run 5k'",
    "cellLabel": "run 5k",
    "createdAt": "...",
    "photos": [...],
    "commentCount": 0,
    "congratsCount": 0,
    "viewerHasCongratulated": false
  }
}
```

#### `GET /api/v1/bingo/cells/:cellId/progress-updates`

Get all progress updates for a cell (paginated, respects visibility).

**Query params:**

- `cursor` - Pagination cursor (createdAt of last item)
- `limit` - Default 10, max 50

#### `GET /api/v1/feed/progress-updates`

Get progress updates feed (replaces/supplements current feed).

**Query params:**

- `cursor` - Pagination cursor
- `limit` - Default 25

#### `POST /api/v1/progress-updates/:id/comments`

Add a comment to a progress update.

#### `POST /api/v1/progress-updates/:id/reactions`

Toggle reaction on a progress update.

#### `DELETE /api/v1/progress-updates/:id`

Delete a progress update (owner only, cascades to photos/comments/reactions).

### Double-Write Strategy

When creating a progress update, also write to legacy models:

```typescript
async function createProgressUpdate(data: CreateProgressUpdateInput) {
  return prisma.$transaction(async (tx) => {
    // 1. Create ProgressUpdate
    const progressUpdate = await tx.progressUpdate.create({
      data: {
        cellId: data.cellId,
        actorId: data.actorId,
        caption: data.caption,
        visibility: data.visibility,
        summary: generateSummary(data),
        cellLabel: data.cellLabel,
        cardId: data.cardId,
      },
    });

    // 2. Create ProgressUpdatePhotos
    const photos = await Promise.all(
      data.photos.map((photo, index) =>
        tx.progressUpdatePhoto.create({
          data: {
            progressUpdateId: progressUpdate.id,
            url: photo.url,
            objectKey: photo.objectKey,
            thumbnailUrl: photo.thumbnailUrl,
            displayOrder: index,
          },
        }),
      ),
    );

    // 3. DOUBLE-WRITE: Create legacy BingoCellImage records
    const legacyCellImages = await Promise.all(
      photos.map((photo) =>
        tx.bingoCellImage.create({
          data: {
            cellId: data.cellId,
            url: photo.url,
            objectKey: photo.objectKey,
            thumbnailUrl: photo.thumbnailUrl,
            kind: "PROGRESS",
          },
        }),
      ),
    );

    // 4. Link photos to legacy images
    await Promise.all(
      photos.map((photo, index) =>
        tx.progressUpdatePhoto.update({
          where: { id: photo.id },
          data: { legacyCellImageId: legacyCellImages[index].id },
        }),
      ),
    );

    // 5. DOUBLE-WRITE: Create legacy FeedItem
    const feedItem = await tx.feedItem.create({
      data: {
        actorId: data.actorId,
        entityType: "CELL",
        entityId: data.cellId,
        cardId: data.cardId,
        cellId: data.cellId,
        type: "PHOTOS_ADDED",
        summary: progressUpdate.summary,
        metadata: {
          count: photos.length,
          cellLabel: data.cellLabel,
          imageUrls: photos.map((p) => p.thumbnailUrl || p.url),
          progressUpdateId: progressUpdate.id, // Link back!
        },
        isPublic: data.visibility === "EVERYONE",
        windowStart: new Date(),
        windowEnd: new Date(),
      },
    });

    // 6. Link ProgressUpdate to FeedItem
    await tx.progressUpdate.update({
      where: { id: progressUpdate.id },
      data: { legacyFeedItemId: feedItem.id },
    });

    return progressUpdate;
  });
}
```

---

## UI Changes

### Multi-Photo Upload Flow

```
┌─────────────────────────────────────┐
│  [add progress update]              │  ← Button in cell detail modal
└─────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────┐
│  Native Photo Picker (multi-select) │  ← iOS: Camera.pickImages()
│  Select up to 10 photos             │     Web: <input multiple>
└─────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────┐
│  Preview & Compose Screen           │
│  ┌─────┬─────┬─────┐                │
│  │ 📷1 │ 📷2 │ 📷3 │  ← Reorderable │
│  └─────┴─────┴─────┘                │
│                                     │
│  [caption input..................]  │
│                                     │
│  Visibility: ○ private              │
│              ● friends only         │
│              ○ everyone             │
│                                     │
│  [cancel]          [post update]    │
└─────────────────────────────────────┘
```

### Cell Detail Modal - Progress Updates Section

```
┌─────────────────────────────────────┐
│  progress updates                   │
│  ─────────────────                  │
│                                     │
│  ┌─────────────────────────────┐    │
│  │ ┌───┬───┐  "finally ran my  │    │  ← Mini-card
│  │ │📷1│📷2│   first 5k! 🏃‍♀️"   │    │
│  │ ├───┼───┤                   │    │
│  │ │📷3│+2 │  2 days ago       │    │
│  │ └───┴───┘  💬 3  ❤️ 12      │    │
│  └─────────────────────────────┘    │
│                                     │
│  ┌─────────────────────────────┐    │
│  │ ┌───┐     "training day 1"  │    │
│  │ │📷1│                       │    │
│  │ └───┘     5 days ago        │    │
│  │           💬 1  ❤️ 5        │    │
│  └─────────────────────────────┘    │
│                                     │
│  [load more]                        │
└─────────────────────────────────────┘
```

### Expanded Progress Update View

When user taps a mini-card, show full view (reuse feed item card styling):

```
┌─────────────────────────────────────┐
│  [×]                                │
│                                     │
│  @username  added 3 photos to       │
│             goal 'run 5k'           │
│             2 days ago              │
│                                     │
│  "finally ran my first 5k! 🏃‍♀️"     │  ← Caption prominently displayed
│                                     │
│  ┌─────────────────────────────┐    │
│  │                             │    │
│  │      [Photo Gallery]        │    │  ← Swipeable gallery
│  │                             │    │
│  └─────────────────────────────┘    │
│                                     │
│  [❤️ congrats (12)]  [💬 comment]   │
│                                     │
│  @friend1 omg yay!!                 │
│  @friend2 so proud of you           │
│  @friend3 let's gooo                │
│                                     │
│  [add comment...]                   │
└─────────────────────────────────────┘
```

---

## Migration Strategy

### Phase 1: Schema Addition (Safe, Additive)

**Task: Add new models to Prisma schema**

1. Add `ProgressUpdateVisibility` enum
2. Add `ProgressUpdate` model
3. Add `ProgressUpdatePhoto` model
4. Add `ProgressUpdateComment` model
5. Add `ProgressUpdateReactionType` enum
6. Add `ProgressUpdateReaction` model
7. Add relations to `User` and `BingoCell`
8. Run `prisma migrate dev`

### Phase 2: Backfill Script

**Task: Create progress updates from existing data**

```typescript
// scripts/backfill-progress-updates.ts

// Strategy:
// 1. Get all BingoCellImage records grouped by cellId
// 2. Within each cell, group images by 10-minute windows
// 3. For each group, create a ProgressUpdate
// 4. Find corresponding FeedItem (PHOTOS_ADDED, same cell, overlapping time)
// 5. Copy comments and reactions from FeedItem
// 6. Store legacy links for traceability

// IMPORTANT:
// - DO NOT delete any existing records
// - DO NOT modify any existing records
// - Only CREATE new ProgressUpdate records
// - Store legacyCellImageId, legacyFeedItemId, etc.
```

### Phase 3: Double-Write Implementation

**Task: New uploads write to both old and new models**

1. Update `POST /api/v1/bingo/cells/:cellId/images` to also create ProgressUpdate
2. Create new `POST /api/v1/bingo/cells/:cellId/progress-updates` endpoint
3. Ensure comments/reactions write to both systems

### Phase 4: UI Migration

**Task: Update UI to use ProgressUpdate**

1. Add multi-photo picker component (Capacitor + web fallback)
2. Add progress update compose screen
3. Update cell detail modal to show progress updates
4. Keep feed working with both old and new data

### Phase 5: Cleanup (Future)

Once confident everything works:

1. Stop double-writing to legacy models
2. Update feed to read only from ProgressUpdate
3. (Eventually) Remove legacy BingoCellImage reads

---

## "Ralph Wiggam" Breakdown

> Small, atomic tasks that can be done one at a time. Each task should be completable in one session.

### Database Tasks (Do First)

1. **DB-1**: Add `ProgressUpdateVisibility` enum to schema.prisma
2. **DB-2**: Add `ProgressUpdate` model to schema.prisma
3. **DB-3**: Add `ProgressUpdatePhoto` model to schema.prisma
4. **DB-4**: Add `ProgressUpdateComment` model to schema.prisma
5. **DB-5**: Add `ProgressUpdateReaction` model and enum to schema.prisma
6. **DB-6**: Add relations to `User` model
7. **DB-7**: Add `progressUpdates` relation to `BingoCell` model
8. **DB-8**: Run `prisma migrate dev` and verify migration

### Repository Tasks

9. **REPO-1**: Create `src/lib/repositories/progress-update.repository.ts` with basic CRUD
10. **REPO-2**: Add `findByCellId` with pagination to repository
11. **REPO-3**: Add `findForFeed` with visibility filtering to repository
12. **REPO-4**: Add comment methods to repository
13. **REPO-5**: Add reaction methods to repository

### Service Tasks

14. **SVC-1**: Create `src/lib/services/progress-update.service.ts` skeleton
15. **SVC-2**: Implement `createProgressUpdate` with double-write logic
16. **SVC-3**: Implement `deleteProgressUpdate` with cascade
17. **SVC-4**: Implement `addComment` with double-write
18. **SVC-5**: Implement `toggleReaction` with double-write

### Validation Tasks

19. **VAL-1**: Create `src/lib/validations/progress-update.ts` with Zod schemas
20. **VAL-2**: Add `createProgressUpdateSchema`
21. **VAL-3**: Add `addCommentSchema`

### API Tasks

22. **API-1**: Create `POST /api/v1/bingo/cells/[cellId]/progress-updates/route.ts`
23. **API-2**: Create `GET /api/v1/bingo/cells/[cellId]/progress-updates/route.ts`
24. **API-3**: Create `DELETE /api/v1/progress-updates/[id]/route.ts`
25. **API-4**: Create `POST /api/v1/progress-updates/[id]/comments/route.ts`
26. **API-5**: Create `POST /api/v1/progress-updates/[id]/reactions/route.ts`
27. **API-6**: Update existing cell image upload to double-write

### Hook Tasks

28. **HOOK-1**: Create `src/lib/hooks/use-progress-updates.ts` skeleton
29. **HOOK-2**: Add `useProgressUpdates(cellId)` query hook
30. **HOOK-3**: Add `useCreateProgressUpdate` mutation hook
31. **HOOK-4**: Add `useDeleteProgressUpdate` mutation hook
32. **HOOK-5**: Add `useAddProgressUpdateComment` mutation hook
33. **HOOK-6**: Add `useToggleProgressUpdateReaction` mutation hook

### UI Tasks - Multi-Photo Picker

34. **UI-1**: Install `@capacitor/camera` if not present
35. **UI-2**: Create `src/components/bingo/multi-photo-picker.tsx` component
36. **UI-3**: Implement Capacitor `Camera.pickImages()` path
37. **UI-4**: Implement web fallback with `<input multiple>`
38. **UI-5**: Add photo preview grid with reorder capability

### UI Tasks - Compose Screen

39. **UI-6**: Create `src/components/bingo/progress-update-composer.tsx`
40. **UI-7**: Add caption input field
41. **UI-8**: Add visibility selector (private/friends/everyone)
42. **UI-9**: Add submit handler that uploads photos then calls API

### UI Tasks - Display Components

43. **UI-10**: Create `src/components/bingo/progress-update-mini-card.tsx`
44. **UI-11**: Create `src/components/bingo/progress-update-expanded.tsx`
45. **UI-12**: Add photo gallery component (swipeable)
46. **UI-13**: Update cell detail modal to show progress updates section
47. **UI-14**: Add "load more" pagination to progress updates list

### Backfill Tasks

48. **BF-1**: Create `scripts/backfill-progress-updates.ts` skeleton
49. **BF-2**: Implement grouping logic (10-minute windows)
50. **BF-3**: Implement ProgressUpdate creation
51. **BF-4**: Implement FeedItem linking
52. **BF-5**: Implement comment/reaction copying
53. **BF-6**: Test on dev database
54. **BF-7**: Run on production (dry-run first)

### Testing Tasks

55. **TEST-1**: Test multi-photo upload on iOS simulator
56. **TEST-2**: Test multi-photo upload on web
57. **TEST-3**: Test visibility filtering (private/friends/everyone)
58. **TEST-4**: Test comments on progress updates
59. **TEST-5**: Test reactions on progress updates
60. **TEST-6**: Test "load more" pagination
61. **TEST-7**: Test backfilled data displays correctly

---

## Appendix: Files to Create/Modify

### New Files

```
prisma/migrations/XXXXXX_add_progress_updates/migration.sql
src/lib/repositories/progress-update.repository.ts
src/lib/services/progress-update.service.ts
src/lib/validations/progress-update.ts
src/lib/hooks/use-progress-updates.ts
src/app/api/v1/bingo/cells/[cellId]/progress-updates/route.ts
src/app/api/v1/progress-updates/[id]/route.ts
src/app/api/v1/progress-updates/[id]/comments/route.ts
src/app/api/v1/progress-updates/[id]/reactions/route.ts
src/components/bingo/multi-photo-picker.tsx
src/components/bingo/progress-update-composer.tsx
src/components/bingo/progress-update-mini-card.tsx
src/components/bingo/progress-update-expanded.tsx
scripts/backfill-progress-updates.ts
```

### Modified Files

```
prisma/schema.prisma
src/lib/repositories/index.ts (add export)
src/app/api/v1/bingo/cells/[cellId]/images/route.ts (double-write)
src/components/bingo/cell-detail-modal.tsx (add progress updates section)
ios/App/App/Info.plist (photo library permissions if not present)
```

---

## Summary

This feature transforms how users share progress on their bingo goals:

- **Multi-select photos** natively on iOS, with web fallback
- **Captions** to tell the story behind the photos
- **Three-tier privacy** (private/friends/everyone)
- **Comments & reactions** directly on progress updates
- **Timeline view** on each cell with "load more"
- **Safe migration** with double-write and no data deletion

The "ralph wiggam" breakdown provides 61 atomic tasks that can be tackled one at a time, making this a manageable project despite its scope.
