"use client";

import { useState, useEffect, useCallback } from "react";
import { getActiveBingoYear, hasStartedBingoCard } from "@/lib/bingo-config";
import { useAuth } from "@/lib/hooks/use-auth";
import { useBoard, usePreviousCards } from "@/lib/hooks/use-bingo";

export function getBoardInviteStorageKey(year: number, userId: string): string {
  return `bingo_board_invite_dismissed_${year}_${userId}`;
}

export function shouldShowBoardInviteBanner(params: {
  isAuthenticated: boolean;
  userId?: string | null;
  card?: {
    year: number;
    cells: ReadonlyArray<{ index: number; label?: string | null }>;
  } | null;
  activeYear?: number;
  isDismissed: boolean;
}): boolean {
  const { isAuthenticated, userId, card, activeYear = getActiveBingoYear(), isDismissed } = params;

  // undefined: still loading. null: the user has no board for the new year yet.
  if (!isAuthenticated || !userId || card === undefined || isDismissed) {
    return false;
  }

  if (card === null) {
    return true;
  }

  if (card.year !== activeYear) {
    return false;
  }

  return !hasStartedBingoCard(card.cells);
}

/**
 * Manages visibility and Capacitor-friendly persistence of the 2027 board invite banner.
 * Automatically stops showing once the user starts filling out their board OR dismisses it.
 */
export function useBoardInviteBanner() {
  const { isAuthenticated, user } = useAuth();
  const activeYear = getActiveBingoYear();
  const { data: card } = useBoard(activeYear, {
    enabled: isAuthenticated,
  });
  const { data: previousData } = usePreviousCards({
    enabled: isAuthenticated,
  });

  // Start hidden until localStorage check completes to avoid banner flash for dismissed users
  const [hasCheckedStorage, setHasCheckedStorage] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  const userId = user?.id;

  useEffect(() => {
    if (!isAuthenticated || !userId || typeof window === "undefined") {
      setIsDismissed(false);
      setHasCheckedStorage(false);
      return;
    }

    try {
      const stored = window.localStorage.getItem(getBoardInviteStorageKey(activeYear, userId));
      setIsDismissed(stored === "true");
    } catch {
      setIsDismissed(false);
    } finally {
      setHasCheckedStorage(true);
    }
  }, [isAuthenticated, userId, activeYear]);

  const dismiss = useCallback(() => {
    setIsDismissed(true);
    if (!userId || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(getBoardInviteStorageKey(activeYear, userId), "true");
    } catch {
      // Ignore storage errors in restricted WebViews
    }
  }, [activeYear, userId]);

  const isVisible =
    hasCheckedStorage &&
    shouldShowBoardInviteBanner({
      isAuthenticated,
      userId,
      card,
      activeYear,
      isDismissed,
    });

  const hasLastYearBoard =
    previousData?.boards.some((board) => board.year === activeYear - 1) ?? false;

  return {
    hasLastYearBoard,
    isVisible,
    dismiss,
    activeYear,
    hasNewBoard: Boolean(card),
  };
}
