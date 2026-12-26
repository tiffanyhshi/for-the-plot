/**
 * Bingo year configuration & shared board helpers.
 *
 * Single source of truth for the active board year so switching from 2026 -> 2027
 * (and future years) flows from one place.
 */

export const MINIMUM_ACTIVE_BINGO_YEAR = 2027;
export const FIRST_BINGO_YEAR = 2026;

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
 * Returns true once a user has filled at least one non-FREE goal square.
 */
export function hasStartedBingoCard(
  cells: ReadonlyArray<{ index: number; label?: string | null }>,
): boolean {
  return cells.some((cell) => cell.index !== 12 && (cell.label?.trim().length ?? 0) > 0);
}

export function getBoardPath(year: number): string {
  return `/your-bingo/${year}`;
}

/** Years that have their own board route. */
export function isBoardYear(year: number, activeYear: number = getActiveBingoYear()): boolean {
  return Number.isInteger(year) && year >= FIRST_BINGO_YEAR && year <= activeYear;
}

/**
 * Where "your card" opens: last year's board (which carries the invite banner) until the
 * user starts the new board or dismisses the invite. Otherwise the new board.
 */
export function getLandingYear(params: {
  activeYear: number;
  hasLastYearBoard: boolean;
  hasStartedActiveBoard: boolean;
  isInviteDismissed: boolean;
}): number {
  const { activeYear, hasLastYearBoard, hasStartedActiveBoard, isInviteDismissed } = params;
  const stayOnLastYear = hasLastYearBoard && !hasStartedActiveBoard && !isInviteDismissed;
  return stayOnLastYear ? activeYear - 1 : activeYear;
}
