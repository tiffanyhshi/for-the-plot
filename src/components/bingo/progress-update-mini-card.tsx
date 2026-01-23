"use client";

import { formatDistanceToNow } from "date-fns";
import { MessageCircle, Heart, Lock, Users, Globe } from "lucide-react";
import { ProgressUpdate } from "@/lib/hooks/use-progress-updates";

interface ProgressUpdateMiniCardProps {
  update: ProgressUpdate;
  onClick: () => void;
}

export function ProgressUpdateMiniCard({ update, onClick }: ProgressUpdateMiniCardProps) {
  const photoCount = update.photos.length;
  const displayPhotos = update.photos.slice(0, 4);
  const extraCount = photoCount - 4;

  const VisibilityIcon = {
    PRIVATE: Lock,
    FRIENDS: Users,
    EVERYONE: Globe,
  }[update.visibility];

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-white border-[3px] border-ink rounded-[16px] p-3 hover:shadow-lg hover:scale-[1.01] transition-all"
    >
      <div className="flex gap-3">
        {/* Photo Grid */}
        <div className="flex-shrink-0 w-20 h-20">
          {photoCount === 1 ? (
            // Single photo
            <div className="w-full h-full rounded-[8px] overflow-hidden border-2 border-ink">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayPhotos[0].thumbnailUrl || displayPhotos[0].url}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            // Grid of photos
            <div className="grid grid-cols-2 gap-1 w-full h-full">
              {displayPhotos.map((photo, index) => (
                <div
                  key={photo.id}
                  className="relative rounded-[4px] overflow-hidden border border-ink"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.thumbnailUrl || photo.url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  {/* Show +N on last cell if more photos */}
                  {index === 3 && extraCount > 0 && (
                    <div className="absolute inset-0 bg-ink/60 flex items-center justify-center">
                      <span className="text-paper text-xs font-black">+{extraCount}</span>
                    </div>
                  )}
                </div>
              ))}
              {/* Fill empty slots if less than 4 photos */}
              {photoCount < 4 &&
                Array.from({ length: 4 - photoCount }).map((_, i) => (
                  <div key={`empty-${i}`} className="bg-ink/5 rounded-[4px]" />
                ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Caption or summary */}
          <p className="text-sm font-bold text-ink line-clamp-2 lowercase">
            {update.caption || update.summary}
          </p>

          {/* Meta row */}
          <div className="flex items-center gap-2 mt-2 text-xs text-ink/60">
            <span className="font-bold">
              {formatDistanceToNow(new Date(update.createdAt), { addSuffix: true })}
            </span>
            <span>·</span>
            <VisibilityIcon className="w-3 h-3" />
          </div>

          {/* Engagement */}
          <div className="flex items-center gap-3 mt-2">
            {update.congratsCount > 0 && (
              <div className="flex items-center gap-1 text-xs font-bold text-ink/60">
                <Heart
                  className="w-3 h-3"
                  fill={update.viewerHasCongratulated ? "#E54B01" : "none"}
                  stroke={update.viewerHasCongratulated ? "#E54B01" : "currentColor"}
                />
                <span>{update.congratsCount}</span>
              </div>
            )}
            {update.commentCount > 0 && (
              <div className="flex items-center gap-1 text-xs font-bold text-ink/60">
                <MessageCircle className="w-3 h-3" />
                <span>{update.commentCount}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
