"use client";

import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/hooks/use-auth";
import { BingoGrid } from "@/components/bingo/bingo-grid";
import { DoodleLayer } from "@/components/bingo/doodle-layer";
import { HamburgerMenu } from "@/components/bingo/hamburger-menu";
import { SignInModal } from "@/components/auth/sign-in-modal";
import { BingoPageHeader } from "@/components/bingo/bingo-page-header";
import { ProfileFriendsSection } from "@/components/bingo/profile-friends-section";
import { UserActivitySection } from "@/components/feed/user-activity-section";
import { CellViewModal } from "@/components/bingo/cell-view-modal";
import { BingoCell } from "@/lib/hooks/use-bingo";
import { Button } from "@/components/ui/button";
import { Lock, Sparkles, ArrowRight, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { authFetch } from "@/lib/auth-fetch";

interface PublicBingoCard {
  id: string;
  year: number;
  title: string;
  cells: Array<{
    id: string;
    index: number;
    label: string;
    completedAt: string | null;
    image: {
      id: string;
      url: string;
    } | null;
  }>;
}

interface PublicUserProfile {
  id: string;
  username: string;
  name: string | null;
  image: string | null;
  isProfilePublic: boolean;
  bingoCard: PublicBingoCard | null;
  availableYears?: number[];
}

export default function PublicBingoPage() {
  const params = useParams();
  const username = params.username as string;
  const { isAuthenticated, platform } = useAuth();

  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const sharedYear = Number(useSearchParams().get("year"));
  const [selectedYear, setSelectedYear] = useState<number | undefined>(sharedYear || undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [canView, setCanView] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);
  const [selectedCell, setSelectedCell] = useState<BingoCell | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        const query = selectedYear ? `?year=${selectedYear}` : "";
        // Need auth to check friendship status for private profiles
        const response = await authFetch(`/api/bingo/public/${username}${query}`);

        if (!response.ok) {
          if (response.status === 404) {
            setError("User not found");
          } else {
            setError("Failed to load profile");
          }
          return;
        }

        const data = await response.json();
        setProfile(data);
        setCanView(data.canView);
      } catch {
        setError("Failed to load profile");
      } finally {
        setIsLoading(false);
      }
    };

    if (username) {
      fetchProfile();
    }
  }, [username, selectedYear]);

  const handleSendFriendRequest = async () => {
    if (!isAuthenticated) {
      setShowSignInModal(true);
      return;
    }

    try {
      const response = await authFetch("/api/social/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });

      if (!response.ok) {
        const error = await response.json();
        toast.error(error.error || "Failed to send friend request");
        return;
      }

      toast.success("Friend request sent!");
    } catch {
      toast.error("Failed to send friend request");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div
            className="w-20 h-20 rounded-[18px] flex items-center justify-center mx-auto mb-6 border-[3px] border-ink animate-pulse shadow-folk-cell"
            style={{ backgroundColor: "#E54B01" }}
          >
            <Sparkles className="w-10 h-10 animate-pulse text-paper" strokeWidth={1} />
          </div>
          <p className="text-2xl font-black uppercase tracking-wide text-paper">
            loading bingo card...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center p-6">
        <div
          className="bg-paper rounded-[24px] p-10 max-w-md text-center border-[4px] shadow-folk-card"
          style={{ borderColor: "#E54B01" }}
        >
          <p className="font-black text-3xl mb-4 uppercase" style={{ color: "#E54B01" }}>
            {error === "User not found" ? "user not found" : "oops!"}
          </p>
          <p className="text-lg font-bold text-ink lowercase mb-6">
            {error === "User not found"
              ? "this user doesn't exist. check the username?"
              : "something went wrong loading this profile."}
          </p>
        </div>
      </div>
    );
  }

  if (!profile || !canView) {
    return (
      <>
        <div className="min-h-screen bg-ink relative overflow-hidden">
          {platform === "capacitor" && (
            <div className="fixed top-0 left-0 right-0 h-12 bg-ink z-50" />
          )}
          <HamburgerMenu />
          <DoodleLayer />

          <div
            className={`container mx-auto px-4 md:py-12 max-w-6xl relative z-10 ${
              platform === "capacitor" ? "pt-16 pb-8" : "py-8"
            }`}
          >
            <div className="bg-paper rounded-[28px] p-8 md:p-12 lg:p-16 relative border-[4px] border-ink shadow-folk-card">
              <div className="text-center space-y-6">
                <div className="flex justify-center mb-8">
                  <div className="w-24 h-24 bg-[#BC94AF] border-[4px] border-ink rounded-full flex items-center justify-center shadow-folk-button">
                    <Lock className="w-12 h-12 text-paper" strokeWidth={3} />
                  </div>
                </div>

                <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tight text-ink mb-4">
                  @{username}&apos;s bingo is private
                </h1>

                <p className="text-xl md:text-2xl font-bold lowercase text-ink/70 max-w-md mx-auto">
                  want to see their goals? send them a friend request!
                </p>

                <div className="pt-6">
                  <Button
                    onClick={handleSendFriendRequest}
                    className="text-paper font-black text-lg uppercase px-8 py-6 rounded-full border-[3px] border-ink shadow-folk-cell"
                    style={{ backgroundColor: "#E54B01" }}
                  >
                    send friend request
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <SignInModal isOpen={showSignInModal} onClose={() => setShowSignInModal(false)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-ink relative overflow-hidden">
      {platform === "capacitor" && <div className="fixed top-0 left-0 right-0 h-12 bg-ink z-50" />}
      <HamburgerMenu />

      <div
        className={`container mx-auto px-3 sm:px-4 pb-6 md:py-12 max-w-6xl relative z-10 ${
          platform === "capacitor" ? "pt-16" : "pt-12"
        }`}
      >
        {/* Back button - outside the card */}
        <Link
          href="/feed"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold lowercase text-[#BC94AF] hover:text-[#A87E9F] transition-colors mb-3 sm:mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={2.5} />
          back to feed
        </Link>

        <div className="bg-paper rounded-[20px] sm:rounded-[28px] p-4 sm:p-8 md:p-12 lg:p-16 relative border-[3px] sm:border-[4px] border-ink shadow-folk-card">
          <DoodleLayer />

          {/* Header with title */}
          <BingoPageHeader
            year={profile.bingoCard?.year}
            username={username}
            userImage={profile.image}
          />

          {/* Year switcher when user has boards from multiple years */}
          {profile.availableYears && profile.availableYears.length > 1 && (
            <div className="flex justify-center gap-2 flex-wrap mb-6 relative z-10">
              {profile.availableYears.map((yr) => {
                const isSelected = profile.bingoCard?.year === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYear(yr)}
                    className={`min-h-[44px] px-4 py-2 rounded-full border-[2px] border-ink font-black text-xs sm:text-sm lowercase transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#E54B01] text-paper shadow-folk-cell"
                        : "bg-white text-ink hover:bg-[#F4B83F]/20"
                    }`}
                  >
                    {yr} board
                  </button>
                );
              })}
            </div>
          )}

          {/* Bingo Grid - Read Only */}
          {profile.bingoCard && (
            <div>
              <BingoGrid
                cardId={profile.bingoCard.id}
                cells={profile.bingoCard.cells.map((cell) => ({
                  ...cell,
                  description: null,
                  imageId: cell.image?.id || null,
                  image: cell.image
                    ? {
                        id: cell.image.id,
                        url: cell.image.url,
                        alt: null,
                        width: null,
                        height: null,
                      }
                    : null,
                  completionNote: null,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  cardId: profile.bingoCard!.id,
                  progressImages: [],
                }))}
                onCellClick={setSelectedCell}
                paletteKey="option6"
                showEditIcon={false}
              />
            </div>
          )}

          {/* Link to feed */}
          <div className="mt-12 text-center">
            <Link
              href="/feed"
              className="inline-flex items-center gap-2 text-base sm:text-lg font-black lowercase text-[#BC94AF] hover:text-[#A87E9F] transition-colors"
            >
              see their latest updates in the feed
              <ArrowRight className="w-5 h-5" strokeWidth={3} />
            </Link>
          </div>

          {/* Footer decoration */}
          <div className="flex justify-center items-center gap-5 mt-16">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#FBADDD">
              <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
            </svg>
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "#E54B01" }} />
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#F4B83F">
              <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
            </svg>
          </div>
        </div>

        {/* Friends Section - Below the card */}
        <ProfileFriendsSection username={username} />

        {/* Recent Activity Section */}
        {profile.bingoCard && (
          <div className="mt-8">
            <UserActivitySection username={username} />
          </div>
        )}
      </div>

      {/* Cell View Modal (Read-only) */}
      <CellViewModal
        cell={selectedCell}
        isOpen={!!selectedCell}
        onClose={() => setSelectedCell(null)}
      />

      <SignInModal isOpen={showSignInModal} onClose={() => setShowSignInModal(false)} />
    </div>
  );
}
