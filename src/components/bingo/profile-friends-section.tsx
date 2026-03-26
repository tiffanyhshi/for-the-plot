"use client";

import { useState } from "react";
import { useUserFriends } from "@/lib/hooks/use-social";
import { User, X, ChevronRight } from "lucide-react";
import Link from "next/link";

interface ProfileFriendsSectionProps {
  username: string;
}

export function ProfileFriendsSection({ username }: ProfileFriendsSectionProps) {
  const { data, isLoading } = useUserFriends(username);
  const [showModal, setShowModal] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-3 mt-8 animate-pulse">
        <div className="flex -space-x-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="w-9 h-9 bg-paper/30 rounded-full border-2 border-paper/50" />
          ))}
        </div>
        <div className="h-4 w-24 bg-paper/30 rounded" />
      </div>
    );
  }

  if (!data || data.friendsCount === 0) {
    return null;
  }

  return (
    <>
      {/* Clickable friends preview */}
      <button
        onClick={() => setShowModal(true)}
        className="flex items-center justify-center gap-3 mt-8 group cursor-pointer hover:opacity-80 transition-opacity"
      >
        {/* Stacked avatars */}
        <div className="flex -space-x-2">
          {data.friends.slice(0, 4).map((friend, index) => (
            <div
              key={friend.id}
              className="relative"
              style={{ zIndex: data.friends.length - index }}
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#BC94AF] border-2 border-paper rounded-full flex items-center justify-center overflow-hidden shadow-sm">
                {friend.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={friend.image}
                    alt={friend.username || "Friend"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-paper" strokeWidth={3} />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Friends count text */}
        <span className="text-sm font-bold lowercase text-paper flex items-center gap-1">
          <span className="font-black text-[#F4B83F]">{data.friendsCount}</span>{" "}
          {data.friendsCount === 1 ? "friend" : "friends"}
          {data.mutualFriendsCount > 0 && (
            <>
              {" · "}
              <span className="font-black text-[#BC94AF]">{data.mutualFriendsCount}</span> mutual
            </>
          )}
          <ChevronRight className="w-4 h-4 text-paper/60 group-hover:translate-x-0.5 transition-transform" />
        </span>
      </button>

      {/* Friends Modal */}
      <FriendsModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        username={username}
        data={data}
      />
    </>
  );
}

interface FriendsModalProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  data: {
    friendsCount: number;
    friends: Array<{
      id: string;
      username: string | null;
      name: string | null;
      image: string | null;
      isMutual: boolean;
    }>;
    mutualFriendsCount: number;
  };
}

function FriendsModal({ isOpen, onClose, username, data }: FriendsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-ink/80 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-paper w-full sm:w-[420px] max-h-[85vh] sm:max-h-[600px] rounded-t-[24px] sm:rounded-[24px] border-[3px] border-ink shadow-folk-card overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b-[3px] border-ink/10">
          <div>
            <h2 className="text-lg sm:text-xl font-black lowercase text-ink">
              @{username}&apos;s friends
            </h2>
            <p className="text-sm font-bold text-ink/60 lowercase">
              {data.friendsCount} {data.friendsCount === 1 ? "friend" : "friends"}
              {data.mutualFriendsCount > 0 && (
                <span className="text-[#BC94AF]"> · {data.mutualFriendsCount} mutual</span>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-ink/10 hover:bg-ink/20 transition-colors"
          >
            <X className="w-5 h-5 text-ink" strokeWidth={2.5} />
          </button>
        </div>

        {/* Scrollable friends list */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2">
          {data.friends.map((friend) => (
            <Link
              key={friend.id}
              href={`/bingo/${friend.username}`}
              onClick={onClose}
              className="flex items-center gap-3 p-3 rounded-[14px] hover:bg-ink/5 transition-colors group"
            >
              {/* Avatar */}
              <div className="w-12 h-12 bg-[#BC94AF] border-[2px] border-ink rounded-full flex items-center justify-center overflow-hidden shadow-folk-button flex-shrink-0">
                {friend.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={friend.image}
                    alt={friend.username || "Friend"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-paper" strokeWidth={3} />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-black text-base lowercase text-ink truncate group-hover:text-[#E54B01] transition-colors">
                  @{friend.username}
                </p>
                {friend.isMutual && (
                  <p className="text-xs font-bold text-[#BC94AF] lowercase">mutual friend</p>
                )}
              </div>

              {/* Arrow */}
              <ChevronRight className="w-5 h-5 text-ink/30 group-hover:text-ink/60 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

