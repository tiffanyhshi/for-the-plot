"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/use-auth";
import { useBoardInviteBanner } from "@/lib/hooks/use-board-invite-banner";
import { getBoardPath } from "@/lib/bingo-config";
import { BoardScreen } from "@/components/bingo/board-screen";
import BoardLoading from "./loading";

/** Sends "your card" to the right year's board, keeping any query string. */
export default function YourBingoPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { landingYear, activeYear } = useBoardInviteBanner();

  useEffect(() => {
    if (landingYear !== null) {
      router.replace(`${getBoardPath(landingYear)}${window.location.search}`);
    }
  }, [landingYear, router]);

  // signed out: show the sign-in prompt without changing the url
  if (!authLoading && !isAuthenticated) {
    return <BoardScreen year={activeYear} />;
  }

  return <BoardLoading />;
}
