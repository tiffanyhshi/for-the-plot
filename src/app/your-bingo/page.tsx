"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/use-auth";
import { useActiveCard } from "@/lib/hooks/use-bingo";
import { getActiveBingoYear, getBoardPath } from "@/lib/bingo-config";
import { BoardScreen } from "@/components/bingo/board-screen";
import BoardLoading from "./loading";

/** Sends "your card" to the newest board the user has, keeping any query string. */
export default function YourBingoPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: card, isFetching, isError } = useActiveCard({ enabled: isAuthenticated });

  useEffect(() => {
    // wait for a fresh answer so a just-started board wins over a cached one
    if (card && !isFetching) {
      router.replace(`${getBoardPath(card.year)}${window.location.search}`);
    }
  }, [card, isFetching, router]);

  // signed out: show the sign-in prompt without changing the url
  if (!authLoading && !isAuthenticated) {
    return <BoardScreen year={getActiveBingoYear()} />;
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center p-6">
        <p className="text-paper text-lg font-bold lowercase">
          something went wrong. please refresh.
        </p>
      </div>
    );
  }

  return <BoardLoading />;
}
