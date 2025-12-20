# 🎯 Resolution Bingo Feature

A fun, interactive bingo card builder for tracking New Year's resolutions and goals!

## ✨ Features

- **5×5 Bingo Grid**: Create custom goal cards with 25 editable squares
- **Inline Editing**: Quick text editing directly in cells (24 char limit)
- **Detailed Goals**: Click cells to add descriptions (280 chars) and images
- **Image Support**: Add images via URL to visualize your goals
- **PNG Export**: Download your completed card as a high-res PNG image
- **Auto-Save**: Changes are automatically saved with debouncing
- **Responsive Design**: Works beautifully on desktop and mobile
- **Partiful-Inspired UI**: Bold typography, playful gradients, clean aesthetic

## 🚀 Usage

1. Navigate to `/bingo`
2. If you're not logged in, sign in with Google or Apple (iOS only)
3. Your first card is automatically created with the title "{Current Year} Bingo"
4. **Quick editing**: Click in any cell and start typing (max 24 characters)
5. **Detailed editing**: Click anywhere in the cell background to open the detail modal
6. **Add images**: In the detail modal, paste an image URL and click the image icon
7. **Download**: Click "Download Card" to export as PNG

## 🎨 Design Philosophy

**Partiful-esque meets girlier vibes:**
- Bold, high-contrast typography
- Soft purple-to-pink gradients
- Rounded corners (2xl)
- Playful hover effects
- Clean, spacious layout
- Subtle visual feedback

## 📁 File Structure

```
src/
├── app/
│   ├── bingo/
│   │   └── page.tsx                    # Main bingo page
│   └── api/v1/bingo/
│       ├── cards/
│       │   ├── active/route.ts         # GET active card / create if missing
│       │   └── [cardId]/route.ts       # PATCH update card title/theme
│       ├── cells/
│       │   └── [cellId]/route.ts       # PATCH update cell
│       └── images/
│           └── route.ts                # POST create image record
├── components/bingo/
│   ├── bingo-grid.tsx                  # 5×5 grid container
│   ├── bingo-cell.tsx                  # Individual cell with inline edit
│   ├── cell-detail-modal.tsx           # Modal for description & image
│   └── share-button.tsx                # PNG export functionality
├── lib/
│   ├── hooks/
│   │   └── use-bingo.ts                # React Query hooks
│   ├── repositories/
│   │   └── bingo.repository.ts         # Prisma database layer
│   └── validations/
│       └── bingo.ts                    # Zod schemas
└── prisma/
    └── schema.prisma                   # BingoCard, BingoCell, BingoImage models
```

## 📦 Repository Pattern

All Prisma calls are abstracted into `BingoRepository` for clean separation of concerns:

```typescript
import { BingoRepository } from "@/lib/repositories";

// Get or create active card
const card = await BingoRepository.getOrCreateActiveCard(userId);

// Update card
await BingoRepository.update(cardId, { title: "New Title" });

// Update cell
await BingoRepository.updateCell(cellId, { label: "New goal" });

// Create image
const image = await BingoRepository.createImage({ url: "https://..." });

// Check ownership
const isOwner = await BingoRepository.isCardOwner(cardId, userId);

// Get statistics
const stats = await BingoRepository.getCardStats(cardId);
```

### Available Repository Methods

**Card Operations:**
- `findById(cardId)` - Get card by ID
- `findByIdWithCells(cardId)` - Get card with all cells and images
- `findMostRecentByUserId(userId)` - Get user's latest card
- `findAllByUserId(userId)` - Get all user's cards
- `findBySlug(slug)` - Get card by slug (for future public sharing)
- `create(data)` - Create new card
- `createWithCells(data)` - Create card with 25 empty cells
- `update(cardId, data)` - Update card
- `delete(cardId)` - Delete card
- `getOrCreateActiveCard(userId)` - Get latest or create new card

**Cell Operations:**
- `findCellById(cellId)` - Get cell with image
- `findCellByIdWithCard(cellId)` - Get cell with card and image
- `updateCell(cellId, data)` - Update cell
- `updateManyCells(updates)` - Bulk update cells

**Image Operations:**
- `createImage(data)` - Create image record
- `findImageById(imageId)` - Get image
- `deleteImage(imageId)` - Delete image
- `findUnusedImages()` - Find orphaned images
- `deleteUnusedImages()` - Clean up unused images

**Utility Methods:**
- `isCardOwner(cardId, userId)` - Check ownership
- `isCellOwner(cellId, userId)` - Check cell ownership
- `countByUserId(userId)` - Count user's cards
- `getCardStats(cardId)` - Get card statistics

## 🗄️ Database Schema

### BingoCard
- Belongs to User
- Has title (default: "{year} Bingo")
- Has 25 BingoCells
- Optional theme settings (JSON)
- Optional slug for future public sharing

### BingoCell
- Belongs to BingoCard
- Position index (0-24)
- Label (24 char max)
- Description (280 char max, optional)
- Optional image reference

### BingoImage
- Stores image URL
- Metadata (alt text, dimensions)
- Can be attached to multiple cells

## 🔐 Authentication

- All API endpoints require authentication
- Ownership is verified on all write operations
- Card access is automatically scoped to logged-in user

## 🎯 Future Enhancements

- [ ] Public share links (via slug)
- [ ] Multiple cards per user (archive/switch)
- [ ] Actual file upload (currently URL-only)
- [ ] Mark cells as "completed"
- [ ] Card templates & themes
- [ ] Export to PDF
- [ ] Social sharing integrations
- [ ] iOS app integration (already backend-ready with v1 API)

## 🛠️ API Endpoints

All endpoints are under `/api/v1/bingo/` for future versioning:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/cards/active` | Get or create user's active card |
| PATCH | `/cards/:cardId` | Update card title/theme |
| PATCH | `/cells/:cellId` | Update cell label/description/image |
| POST | `/images` | Create new image record |

## 💡 Technical Notes

- **Debounced saves**: Cell edits auto-save after 600ms of inactivity
- **Optimistic updates**: UI updates immediately, rolls back on error
- **PNG export**: Uses `html-to-image` with 2x pixel ratio for crisp images
- **Validation**: All inputs validated with Zod schemas
- **Type-safe**: Full TypeScript coverage from DB to UI

## 🎨 Character Limits

- **Cell label**: 24 characters (inline editing)
- **Cell description**: 280 characters (detail modal)
- **Card title**: 100 characters

Visual warnings appear when approaching limits!

