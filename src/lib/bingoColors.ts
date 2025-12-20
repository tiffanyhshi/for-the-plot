/**
 * Bingo Cell Color Assignment Utility
 * 
 * Folk illustration poster vibe - flat, screen-printed colors
 * with imperfect corners and deterministic assignment.
 */

// Folk illustration cell palette - NO gradients, flat solid colors
export const CELL_BG_PALETTE = [
  { bg: "bg-olive", border: "border-ink", text: "text-paper" },       // Deep olive
  { bg: "bg-rust", border: "border-ink", text: "text-paper" },        // Burnt orange
  { bg: "bg-gold", border: "border-ink", text: "text-ink" },          // Golden yellow
  { bg: "bg-clay", border: "border-ink", text: "text-ink" },          // Warm clay
  { bg: "bg-sageFlat", border: "border-ink", text: "text-ink" },      // Soft sage
  { bg: "bg-espresso", border: "border-ink", text: "text-paper" },    // Deep brown
] as const;

// Imperfect corner variants for cut-paper feel
export const CORNER_VARIANTS = [
  "rounded-[18px]",
  "rounded-[20px] rounded-tr-[10px]",
  "rounded-[16px] rounded-bl-[12px]",
  "rounded-[22px] rounded-tl-[10px]",
  "rounded-[18px] rounded-br-[14px]",
  "rounded-[20px] rounded-tl-[8px] rounded-br-[8px]",
] as const;

export type CellColor = typeof CELL_BG_PALETTE[number];
export type CornerVariant = typeof CORNER_VARIANTS[number];

/**
 * Get corner variant for a cell deterministically
 */
export function getCellCornerVariant(cardId: string, cellIndex: number): CornerVariant {
  const hash = seededRandom(cardId, cellIndex * 7); // Different multiplier for variation
  const variantIndex = Math.floor(hash * CORNER_VARIANTS.length);
  return CORNER_VARIANTS[variantIndex];
}

/**
 * Simple seeded random number generator
 * Uses a string seed to generate deterministic pseudo-random numbers
 */
function seededRandom(seed: string, index: number): number {
  let hash = 0;
  const combined = seed + index.toString();
  
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  
  // Convert to 0-1 range
  return Math.abs(hash) / 2147483647;
}

/**
 * Get adjacent cell indices in a 5x5 grid
 */
function getAdjacentIndices(index: number): number[] {
  const row = Math.floor(index / 5);
  const col = index % 5;
  const adjacent: number[] = [];

  // Up
  if (row > 0) adjacent.push(index - 5);
  // Down
  if (row < 4) adjacent.push(index + 5);
  // Left
  if (col > 0) adjacent.push(index - 1);
  // Right
  if (col < 4) adjacent.push(index + 1);

  return adjacent;
}

/**
 * Assign colors to all 25 cells ensuring no adjacent cells have the same color
 * Uses deterministic seeding based on cardId
 */
export function assignCellColors(cardId: string): CellColor[] {
  const colors: CellColor[] = new Array(25);
  const usedColors: Map<number, number> = new Map(); // index -> palette index

  // Shuffle palette order based on seed for variation
  const paletteOrder = CELL_BG_PALETTE.map((_, i) => i);
  
  // Fisher-Yates shuffle with seeded random
  for (let i = paletteOrder.length - 1; i > 0; i--) {
    const j = Math.floor(seededRandom(cardId, i) * (i + 1));
    [paletteOrder[i], paletteOrder[j]] = [paletteOrder[j], paletteOrder[i]];
  }

  // Assign colors to each cell
  for (let index = 0; index < 25; index++) {
    const adjacentIndices = getAdjacentIndices(index);
    const usedAdjacentColors = new Set(
      adjacentIndices
        .filter(i => usedColors.has(i))
        .map(i => usedColors.get(i)!)
    );

    // Find first available color that's not used by adjacent cells
    let chosenColorIndex = -1;
    
    // Try colors in shuffled order
    for (const paletteIdx of paletteOrder) {
      if (!usedAdjacentColors.has(paletteIdx)) {
        chosenColorIndex = paletteIdx;
        break;
      }
    }

    // Fallback: if somehow all are used (shouldn't happen with 8 colors), use seed-based selection
    if (chosenColorIndex === -1) {
      chosenColorIndex = Math.floor(seededRandom(cardId, index * 100) * CELL_BG_PALETTE.length);
    }

    usedColors.set(index, chosenColorIndex);
    colors[index] = CELL_BG_PALETTE[chosenColorIndex];
  }

  return colors;
}

/**
 * Verify no adjacent cells have the same color (dev/testing only)
 */
export function verifyAdjacentConstraint(colors: CellColor[]): boolean {
  for (let index = 0; index < 25; index++) {
    const adjacentIndices = getAdjacentIndices(index);
    const currentColor = colors[index];

    for (const adjIndex of adjacentIndices) {
      if (colors[adjIndex].bg === currentColor.bg) {
        console.error(`Adjacent color conflict at indices ${index} and ${adjIndex}`);
        return false;
      }
    }
  }
  return true;
}

/**
 * Get color for a specific cell index
 */
export function getCellColor(cardId: string, cellIndex: number): CellColor {
  const colors = assignCellColors(cardId);
  return colors[cellIndex];
}

