# Bingo - Folk Illustration Design (Dec 2024)

## Overview
Complete redesign of the Bingo card UI to match a **flat, screen-printed poster vibe** inspired by folk illustration and cut-paper aesthetics. This is the third major design pass, moving from organic/illustrative to a bold, graphic, imperfect style.

## Design Principles

### Visual Language
- **Flat, screen-printed aesthetic** - no gradients, glass effects, or neon
- **Big negative space** with bold blocks of color
- **Imperfect geometry** - slightly wobbly corners, not perfect shapes
- **Thick strokes** for outlines and icons (2-4px)
- **Micro doodles** - sparkles, squiggles, dots, wavy lines (subtle and restrained)

### Color Palette (Folk Illustration)

#### Core Colors
```typescript
ink:      '#121313'  // charcoal/near-black background
paper:    '#F4F0E6'  // warm cream surface
olive:    '#6F7A3A'  // deep olive green
rust:     '#B24A34'  // burnt orange/muted
gold:     '#D6A63B'  // golden yellow
```

#### Supporting Colors
```typescript
clay:     '#C97B5A'  // warm clay
espresso: '#2A1E1B'  // deep brown
sageFlat: '#A9B07A'  // soft sage
```

#### Contrast Rules
- **On dark cells** (olive, rust, espresso): use `text-paper`
- **On light cells** (gold, clay, sageFlat): use `text-ink`
- **All cells**: `border-ink` (3px thick)

## Implementation Details

### Typography
- **Title**: Display-ish, chunky, friendly (700-900 weight)
- **Body/Cell text**: Rounded/hand-ish (500-700 weight), uppercase for headings
- **Slightly larger line height** in cells - no cramming
- **ALL CAPS or all lowercase** for text (no mixed case)

### Layout Structure

#### Page Background
- Solid `bg-ink` (#121313)
- No gradients, no blurs

#### Poster Container
- `bg-paper` with thick `border-ink` (4px)
- Big radius: `rounded-[28px]`
- Crisp shadow: `shadow-folk-card` (8px 8px 0 rgba(18, 19, 19, 0.3))

#### Decorative Elements
- 2-4 large flat shapes around corners (olive blobs, gold dots, rust squiggles)
- Positioned absolutely behind the grid
- SVG motifs: sparkles, dots, squiggles, wavy lines
- Flat fill only, thick ink strokes (2-4px)

### Bingo Grid (Cut-Paper Tiles)

#### Grid Container
- Inside poster frame
- `bg-paper` with `border-ink` (4px)
- `rounded-[28px]`
- Generous padding: `p-8` to `p-10`
- `shadow-folk-card`

#### Cell Styling
Each cell is a **cut-out tile**:
- Background: flat solid color from palette
- Border: `border-[3px] border-ink` (always)
- Radius: **imperfect rounded corners** (deterministic variants)
- Padding: generous (`p-5`)
- Hover: tiny lift + subtle rotate (`hover:scale-[1.02] hover:-translate-y-0.5`)
- Shadow: `shadow-folk-cell` (2px 3px 0 rgba(18, 19, 19, 0.3))

#### Imperfect Corners
Six variants assigned deterministically by `(cardId + cellIndex)`:
```typescript
"rounded-[18px]"
"rounded-[20px] rounded-tr-[10px]"
"rounded-[16px] rounded-bl-[12px]"
"rounded-[22px] rounded-tl-[10px]"
"rounded-[18px] rounded-br-[14px]"
"rounded-[20px] rounded-tl-[8px] rounded-br-[8px]"
```

#### Cell Color Assignment
**Deterministic + Adjacency Constraint**:
- 6-color palette: olive, rust, gold, clay, sageFlat, espresso
- No two adjacent cells (N/E/S/W) share the same background
- Seeded PRNG based on `cardId` for determinism
- Greedy fill algorithm (0..24) with shuffled palette

### Doodle Layer
**Position**: Absolute, `pointer-events-none`, inside poster container

**Motifs** (flat SVG, no gradients):
- 3-6 sparkles/stars (paper or gold fill)
- 2 squiggles (rust or olive stroke, 3px)
- 1-2 dots/circles (gold fill)
- Optional: wavy vertical ribbon behind title

**Rules**:
- Keep doodles away from cell text
- Thick strokes: `strokeWidth="3"` or `strokeWidth="4"`
- Subtle opacity: `opacity-20` to `opacity-60`

### Buttons

#### Share/Download Button
**Screen-printed label style**:
- `bg-gold` solid
- `text-ink` uppercase
- `border-[3px] border-ink`
- `rounded-full` (pill)
- `shadow-folk-button` (4px 4px 0 rgba(18, 19, 19, 0.8))
- Hover: `hover:scale-105`
- Active: `active:scale-95 active:translate-y-[2px]`
- Chunky icon: `strokeWidth={3}`

### Modal (Detail View)

#### Modal Overlay
- `bg-ink` at ~70% opacity

#### Modal Surface
- `bg-paper`
- `border-[4px] border-ink`
- Big radius: `rounded-[24px]`
- `shadow-folk-modal` (6px 6px 0 rgba(18, 19, 19, 0.5))

#### Modal Content
- Labels: `text-xs font-black uppercase tracking-widest`
- Inputs: `border-[3px]`, rounded corners, uppercase
- Buttons: thick bordered pills, no gradients
- Character counters: `uppercase`, bold, right-aligned

### PNG Export Constraints
**Export captures**:
- Ink page background (solid `#121313`)
- Paper poster container
- Grid + doodles
- Title

**Implementation**:
- Dedicated `ExportFrame` with fixed size (e.g., 1080×1080)
- Explicit solid backgrounds (no transparent defaults)
- Avoid heavy blur/drop-shadow (rasterizes poorly)
- Use `html-to-image` library with `pixelRatio: 2`

## Component Changes

### Updated Files
1. **`tailwind.config.ts`**
   - Added folk palette colors (ink, paper, olive, rust, gold, clay, espresso, sageFlat)
   - Added custom box shadows (folk-card, folk-modal, folk-cell, folk-button)

2. **`src/lib/bingoColors.ts`**
   - Updated `CELL_BG_PALETTE` with folk colors (6 colors)
   - Added `CORNER_VARIANTS` array (6 variants)
   - Added `getCellCornerVariant()` helper
   - Updated `assignCellColors()` for deterministic + adjacency-constrained assignment

3. **`src/components/bingo/doodle-layer.tsx`** (NEW)
   - Flat SVG decorations
   - Sparkles, squiggles, dots, circles, wavy lines
   - Positioned absolutely inside poster

4. **`src/components/bingo/bingo-cell.tsx`**
   - Added `cornerVariant` prop
   - Removed rotation, updated to flat style
   - Thick `border-[3px]`, imperfect corners
   - Uppercase text, chunky icon
   - `shadow-folk-cell`

5. **`src/components/bingo/bingo-grid.tsx`**
   - Added `getCellCornerVariant()` call
   - Updated grid container to poster style
   - `bg-paper`, `border-[4px] border-ink`, `rounded-[28px]`
   - `shadow-folk-card`

6. **`src/components/bingo/share-button.tsx`**
   - Updated to pill label style
   - `bg-gold`, `text-ink`, `border-[3px] border-ink`
   - `shadow-folk-button`
   - Uppercase text, chunky icon

7. **`src/components/bingo/cell-detail-modal.tsx`**
   - Updated to paper card style
   - `bg-paper`, `border-[4px] border-ink`, `rounded-[24px]`
   - `shadow-folk-modal`
   - Uppercase labels, flat inputs, thick borders

8. **`src/app/bingo/page.tsx`**
   - Removed organic blur shapes
   - Updated to ink background
   - Poster container with doodle layer
   - Flat decorative elements (SVG lines, dots, sparkles)
   - Uppercase title, lowercase instructions

## Custom Tailwind Classes

### Box Shadows
```typescript
'folk-card': '8px 8px 0 rgba(18, 19, 19, 0.3)'    // Main poster
'folk-modal': '6px 6px 0 rgba(18, 19, 19, 0.5)'   // Modal
'folk-cell': '2px 3px 0 rgba(18, 19, 19, 0.3)'    // Cells
'folk-button': '4px 4px 0 rgba(18, 19, 19, 0.8)'  // Buttons
```

## Key Differences from Previous Design

### From Illustrative/Organic (Previous)
- **Removed**: Dynamic rotation per cell, hand-drawn wavy feel, organic blur shapes
- **Removed**: Gradients, heavy shadows, illustrative box-shadows
- **Removed**: Mixed case text

### To Folk Illustration (Current)
- **Added**: Flat solid colors, thick strokes, imperfect corners
- **Added**: Deterministic corner variants
- **Added**: Doodle layer with flat SVG motifs
- **Added**: ALL CAPS/lowercase typography
- **Added**: Screen-printed aesthetic with crisp shadows

## Design Goals Achieved
✅ **No gradients** anywhere  
✅ **Flat, screen-printed** poster vibe  
✅ **Imperfect geometry** (corner variants)  
✅ **Bold blocks of color** with big negative space  
✅ **Thick strokes** (3-4px borders, icon strokeWidth=3)  
✅ **Micro doodles** (sparkles, squiggles, dots - subtle)  
✅ **Deterministic adjacency** constraint for cell colors  
✅ **Crisp, offset shadows** (no blur)  
✅ **PNG export** works with solid backgrounds  

## Accessibility
- High contrast maintained (ink vs paper)
- Text colors chosen for readability on each cell background
- Focus rings: visible (border changes)
- Keyboard navigation: preserved

## Performance
- No heavy effects (blur, complex gradients)
- SVG doodles are lightweight
- PNG export optimized with `pixelRatio: 2`

---

**Design Pass Date**: December 2024  
**Status**: ✅ Complete, build successful

