/**
 * Bingo Cell Color Assignment Utility
 * 
 * Final palette comparison system - 3 options only
 */

// Shared color order pattern (tokens A-E, row-major)
// Same for ALL palettes - only the token→hex mapping differs
const SHARED_COLOR_ORDER = [
  // Row 1
  "A", "E", "B", "D", "C",
  // Row 2
  "B", "C", "E", "A", "D",
  // Row 3
  "D", "E", "A", "B", "C",
  // Row 4
  "C", "A", "D", "E", "B",
  // Row 5
  "E", "B", "C", "D", "A",
] as const;

// Define final three palette options
export const PALETTES = {
  option1: {
    name: "Editorial Warm Neutrals",
    colors: {
      A: "#A6452D", // brick
      B: "#6F4335", // cocoa (deepened)
      C: "#8A919B", // slate
      D: "#D6CFC2", // stone
      E: "#E2D7C4", // sand
    },
    darkBackgrounds: ["A", "B", "C"] as const, // brick, cocoa, slate
  },
  option3: {
    name: "Soft Monochrome + Accent",
    colors: {
      A: "#A6452D", // brick
      B: "#C58B7A", // blush
      C: "#E1CFC7", // paleRose
      D: "#A6A09A", // warmGray
      E: "#E0DBD3", // inkPaper (warmed)
    },
    darkBackgrounds: ["A"] as const, // brick only
  },
  option6: {
    name: "Whimsical Charm",
    colors: {
      A: "#E54B01", // poppy
      B: "#BC94AF", // mauve
      C: "#F4B83F", // butter (softened)
      D: "#C0BFCD", // lavenderGray
      E: "#C46C46", // terracotta
    },
    darkBackgrounds: ["A", "E"] as const, // poppy, terracotta
    accentColor: "#FBADDD", // pinkSparkle - for tiny doodles only, NOT cells
  },
} as const;

// Global colors
const INK = "#121313";
const PAPER = "#F4F0E6";

// Imperfect corner variants for cut-paper feel
export const CORNER_VARIANTS = [
  "rounded-[18px]",
  "rounded-[20px] rounded-tr-[10px]",
  "rounded-[16px] rounded-bl-[12px]",
  "rounded-[22px] rounded-tl-[10px]",
  "rounded-[18px] rounded-br-[14px]",
  "rounded-[20px] rounded-tl-[8px] rounded-br-[8px]",
] as const;

export type PaletteKey = keyof typeof PALETTES;
export type CellColor = {
  bg: string;
  border: string;
  text: string;
};
export type CornerVariant = typeof CORNER_VARIANTS[number];

/**
 * Simple seeded random number generator for corner variants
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
 * Get corner variant for a cell deterministically
 */
export function getCellCornerVariant(cardId: string, cellIndex: number): CornerVariant {
  const hash = seededRandom(cardId, cellIndex * 7);
  const variantIndex = Math.floor(hash * CORNER_VARIANTS.length);
  return CORNER_VARIANTS[variantIndex];
}

/**
 * Generate cell colors array for a given palette
 */
export function assignCellColors(_cardId: string, paletteKey: PaletteKey = 'option1'): CellColor[] {
  const palette = PALETTES[paletteKey];
  
  return SHARED_COLOR_ORDER.map((token) => {
    const colorKey = token as "A" | "B" | "C" | "D" | "E";
    const isDark = (palette.darkBackgrounds as readonly string[]).includes(token);
    return {
      bg: palette.colors[colorKey],
      border: INK,
      text: isDark ? PAPER : INK,
    };
  });
}

/**
 * Get color for a specific cell index
 */
export function getCellColor(_cardId: string, cellIndex: number, paletteKey: PaletteKey = 'option1'): CellColor {
  const colors = assignCellColors(_cardId, paletteKey);
  return colors[cellIndex];
}

/**
 * Get palette metadata (for doodles, accent colors, etc.)
 */
export function getPaletteMetadata(paletteKey: PaletteKey) {
  return PALETTES[paletteKey];
}

/**
 * Verify no adjacent cells have the same color (dev/testing only)
 */
export function verifyAdjacentConstraint(colors: CellColor[]): boolean {
  for (let index = 0; index < 25; index++) {
    const row = Math.floor(index / 5);
    const col = index % 5;
    const currentColor = colors[index];

    // Check adjacent cells
    const adjacent: number[] = [];
    if (col > 0) adjacent.push(index - 1); // left
    if (col < 4) adjacent.push(index + 1); // right
    if (row > 0) adjacent.push(index - 5); // up
    if (row < 4) adjacent.push(index + 5); // down

    for (const adjIndex of adjacent) {
      if (colors[adjIndex].bg === currentColor.bg) {
        console.error(`Adjacent color conflict at indices ${index} and ${adjIndex}`);
        return false;
      }
    }
  }
  return true;
}
