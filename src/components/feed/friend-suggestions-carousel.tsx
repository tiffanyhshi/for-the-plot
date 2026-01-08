"use client";

import { useFriendSuggestions, useSendFriendRequest } from "@/lib/hooks/use-social";
import { User, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import Link from "next/link";

export function FriendSuggestionsCarousel() {
  const { data: suggestions, isLoading } = useFriendSuggestions();
  const sendRequestMutation = useSendFriendRequest();
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());

  const handleSendRequest = async (username: string, userId: string) => {
    try {
      await sendRequestMutation.mutateAsync(username);
      setSentRequests((prev) => new Set(prev).add(userId));
      toast.success(`Friend request sent to @${username}`);
    } catch (error) {
      console.error("Error sending friend request:", error);
      toast.error("Failed to send friend request");
    }
  };

  if (isLoading) {
    return null;
  }

  if (!suggestions || suggestions.length === 0) {
    return null;
  }

  return (
    <div className="mb-6 md:mb-8">
      <h3 className="text-lg sm:text-xl font-black uppercase text-paper tracking-tight mb-3">
        people you may know
      </h3>

      {/* Horizontal scrollable carousel */}
      <div className="overflow-x-auto pb-2 -mx-3 sm:-mx-4 px-3 sm:px-4">
        <div className="flex gap-3 min-w-min">
          {suggestions.map((suggestion) => {
            const hasSentRequest = sentRequests.has(suggestion.id);

            return (
              <div
                key={suggestion.id}
                className="flex-shrink-0 w-[160px] sm:w-[180px] bg-paper border-[3px] border-ink rounded-[16px] p-4 shadow-folk-button"
              >
                {/* Avatar - clickable link to their bingo */}
                <Link
                  href={`/bingo/${suggestion.username}`}
                  className="block w-16 h-16 sm:w-20 sm:h-20 bg-[#BC94AF] border-[3px] border-ink rounded-full flex items-center justify-center overflow-hidden shadow-folk-button mx-auto mb-3 hover:opacity-80 transition-opacity"
                >
                  {suggestion.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={suggestion.image}
                      alt={suggestion.username || "User"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-8 h-8 sm:w-10 sm:h-10 text-paper" strokeWidth={3} />
                  )}
                </Link>

                {/* Info */}
                <div className="text-center mb-3">
                  <p className="font-black text-sm sm:text-base lowercase text-ink truncate">
                    @{suggestion.username}
                  </p>
                  <p className="text-xs font-bold lowercase text-ink/60 mt-1">
                    {suggestion.mutualFriendsCount} mutual
                  </p>
                </div>

                {/* Add Button */}
                <button
                  onClick={() => handleSendRequest(suggestion.username!, suggestion.id)}
                  disabled={hasSentRequest || sendRequestMutation.isPending}
                  className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-black uppercase rounded-[12px] border-[2px] sm:border-[3px] border-ink transition-colors ${
                    hasSentRequest
                      ? "bg-ink/10 text-ink/40 cursor-not-allowed"
                      : "bg-[#F4B83F] text-ink hover:brightness-110"
                  }`}
                >
                  <UserPlus className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={3} />
                  {hasSentRequest ? "sent" : "add"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
