"use client";

import { useFriendSuggestions, useSendFriendRequest } from "@/lib/hooks/use-social";
import { User, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import Link from "next/link";

export function FriendSuggestionsList() {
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
    <div className="mt-20 mb-20">
      <div className="flex items-center justify-center gap-3 sm:gap-4 mb-6 md:mb-8">
        <UserPlus className="w-5 h-5 sm:w-6 sm:h-6 text-paper" strokeWidth={3} />
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase text-paper tracking-tight">
          people you may know
        </h2>
      </div>
      <div className="space-y-3">
        {suggestions.slice(0, 5).map((suggestion) => {
          const hasSentRequest = sentRequests.has(suggestion.id);

          return (
            <div
              key={suggestion.id}
              className="flex items-center justify-between p-3  bg-paper border-[0px] rounded-[16px] hover:brightness-95 transition-all"
              style={{ borderColor: "#BC94AF" }}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {/* Avatar - clickable link to their bingo */}
                <Link
                  href={`/bingo/${suggestion.username}`}
                  className="w-10 h-10 sm:w-12 sm:h-12 bg-paper border-[2px] sm:border-[3px] border-ink rounded-full flex items-center justify-center overflow-hidden shadow-folk-button flex-shrink-0 hover:opacity-80 transition-opacity"
                >
                  {suggestion.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={suggestion.image}
                      alt={suggestion.username || "User"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-5 h-5 sm:w-6 sm:h-6 text-ink" strokeWidth={3} />
                  )}
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-black text-sm sm:text-base lowercase text-ink truncate">
                    @{suggestion.username}
                  </p>
                  <p className="text-xs sm:text-sm font-bold lowercase text-ink/60">
                    {suggestion.mutualFriendsCount}{" "}
                    {suggestion.mutualFriendsCount === 1 ? "friend" : "friends"} in common
                  </p>
                </div>
              </div>

              {/* Add Button */}
              <button
                onClick={() => handleSendRequest(suggestion.username!, suggestion.id)}
                disabled={hasSentRequest || sendRequestMutation.isPending}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-black uppercase rounded-[10px] border-[2px] sm:border-[3px] border-ink transition-colors ${
                  hasSentRequest
                    ? "bg-ink/20 text-paper/50 cursor-not-allowed"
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
  );
}
