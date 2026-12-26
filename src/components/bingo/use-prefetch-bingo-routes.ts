"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { prefetchFeed } from "@/lib/hooks/use-feed";
import { prefetchActiveCard, prefetchPreviousCards } from "@/lib/hooks/use-bingo";

/**
 * Prefetch React Query data for main bingo nav routes so tab switches feel instant
 * when the user has already hovered the destination.
 */
export function usePrefetchBingoRoutes() {
  const queryClient = useQueryClient();

  const prefetchFeedRoute = useCallback(() => {
    void prefetchFeed(queryClient).catch(() => {});
  }, [queryClient]);

  const prefetchYourCardRoute = useCallback(() => {
    void prefetchActiveCard(queryClient).catch(() => {});
  }, [queryClient]);

  const prefetchPreviousBoardsRoute = useCallback(() => {
    void prefetchPreviousCards(queryClient).catch(() => {});
  }, [queryClient]);

  return { prefetchFeedRoute, prefetchYourCardRoute, prefetchPreviousBoardsRoute };
}
