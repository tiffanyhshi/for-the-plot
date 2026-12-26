/**
 * Bingo year configuration & shared board helpers.
 *
 * Single source of truth for the active board year so switching from 2026 -> 2027
 * (and future years) flows from one place.
 */

export const MINIMUM_ACTIVE_BINGO_YEAR = 2027;
export const LEGACY_DEFAULT_BINGO_YEAR = 2026;

/**
 * Returns the active bingo board year.
 * Ensures 2027 is active immediately even when running in late 2026,
 * and naturally rolls forward to 2028+ in future years.
 */
export function getActiveBingoYear(now: Date = new Date()): number {
  return Math.max(MINIMUM_ACTIVE_BINGO_YEAR, now.getFullYear());
}

/**
 * Canonical title for a year's default bingo card.
 */
export function getDefaultBingoTitle(year: number = getActiveBingoYear()): string {
  return `${year} Bingo`;
}

/**
 * Infer a card's year cleanly when `year` isn't populated yet (e.g. pre-migration reads).
 */
export function inferBingoYearFromCard(card: {
  year?: number | null;
  title?: string | null;
  createdAt?: Date | string | null;
}): number {
  if (typeof card.year === "number" && Number.isFinite(card.year)) {
    return card.year;
  }

  if (card.title) {
    const match = card.title.match(/\b(20\d{2})\b/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  if (card.createdAt) {
    const createdDate = card.createdAt instanceof Date ? card.createdAt : new Date(card.createdAt);
    if (!Number.isNaN(createdDate.getTime())) {
      const createdYear = createdDate.getFullYear();
      return createdYear <= LEGACY_DEFAULT_BINGO_YEAR ? LEGACY_DEFAULT_BINGO_YEAR : createdYear;
    }
  }

  return LEGACY_DEFAULT_BINGO_YEAR;
}

/**
 * Returns true once a user has filled at least one non-FREE goal square.
 */
export function hasStartedBingoCard(
  cells: ReadonlyArray<{ index: number; label?: string | null }>,
): boolean {
  return cells.some((cell) => cell.index !== 12 && (cell.label?.trim().length ?? 0) > 0);
}
