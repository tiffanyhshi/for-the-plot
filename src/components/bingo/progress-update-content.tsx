"use client";

import { formatDistanceToNow } from "date-fns";
import { Heart, MessageCircle, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { ProgressUpdate, ProgressUpdateComment } from "@/lib/hooks/use-progress-updates";
import Link from "next/link";
import { parseMentionsForDisplay } from "@/lib/mentions";

interface ProgressUpdateContentProps {
  update: ProgressUpdate;
  currentPhotoIndex: number;
  onPrevPhoto: () => void;
  onNextPhoto: () => void;
  onSelectPhoto: (index: number) => void;
  localCongratsCount: number;
  localHasCongratulated: boolean;
  onToggleCongrats: () => void;
  isTogglingReaction: boolean;
  commentsToShow: ProgressUpdateComment[];
  hasMoreComments: boolean;
  onLoadAllComments: () => void;
  isLoadingComments: boolean;
  commentBody: string;
  onCommentBodyChange: (value: string) => void;
  onSubmitComment: (e: React.FormEvent) => void;
  isSubmittingComment: boolean;
}

export function ProgressUpdateContent({
  update,
  currentPhotoIndex,
  onPrevPhoto,
  onNextPhoto,
  onSelectPhoto,
  localCongratsCount,
  localHasCongratulated,
  onToggleCongrats,
  isTogglingReaction,
  commentsToShow,
  hasMoreComments,
  onLoadAllComments,
  isLoadingComments,
  commentBody,
  onCommentBodyChange,
  onSubmitComment,
  isSubmittingComment,
}: ProgressUpdateContentProps) {
  const photos = update.photos;
  const photoCount = photos.length;

  return (
    <>
      {/* Caption */}
      {update.caption && (
        <div className="px-4 py-3">
          <p className="text-base font-bold text-ink lowercase">{update.caption}</p>
        </div>
      )}

      {/* Photo Gallery */}
      <div className="relative bg-ink/5">
        <div className="aspect-square sm:aspect-[4/3] relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photos[currentPhotoIndex].url}
            alt={photos[currentPhotoIndex].alt || `Photo ${currentPhotoIndex + 1}`}
            className="w-full h-full object-contain"
          />
        </div>

        {/* Navigation arrows */}
        {photoCount > 1 && (
          <>
            <button
              onClick={onPrevPhoto}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-paper/90 rounded-full p-2 border-[2px] border-ink hover:scale-110 transition"
            >
              <ChevronLeft className="w-5 h-5 text-ink" strokeWidth={3} />
            </button>
            <button
              onClick={onNextPhoto}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-paper/90 rounded-full p-2 border-[2px] border-ink hover:scale-110 transition"
            >
              <ChevronRight className="w-5 h-5 text-ink" strokeWidth={3} />
            </button>

            {/* Photo counter */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-ink/80 px-3 py-1 rounded-full">
              <span className="text-xs font-black text-paper">
                {currentPhotoIndex + 1} / {photoCount}
              </span>
            </div>
          </>
        )}

        {/* Thumbnail strip */}
        {photoCount > 1 && (
          <div className="flex gap-1 p-2 overflow-x-auto">
            {photos.map((photo, index) => (
              <button
                key={photo.id}
                onClick={() => onSelectPhoto(index)}
                className={`flex-shrink-0 w-12 h-12 rounded-[6px] overflow-hidden border-2 transition ${
                  index === currentPhotoIndex ? "border-[#E54B01]" : "border-ink/20"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.thumbnailUrl || photo.url}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 px-4 py-3 border-b-[2px] border-ink/10">
        <button
          onClick={onToggleCongrats}
          disabled={isTogglingReaction}
          className={`flex items-center gap-1.5 text-sm font-bold lowercase px-3 py-1.5 rounded-full border-[2px] border-ink transition-colors ${
            localHasCongratulated ? "bg-[#E54B01] text-paper" : "bg-white text-ink hover:bg-paper"
          }`}
        >
          <Heart
            className="w-4 h-4"
            strokeWidth={3}
            fill={localHasCongratulated ? "currentColor" : "none"}
          />
          congrats
          {localCongratsCount > 0 && ` (${localCongratsCount})`}
        </button>

        <button
          onClick={() => document.getElementById("comment-input")?.focus()}
          className="flex items-center gap-1.5 text-sm font-bold lowercase px-3 py-1.5 rounded-full border-[2px] border-ink bg-white text-ink hover:bg-paper transition-colors"
        >
          <MessageCircle className="w-4 h-4" strokeWidth={3} />
          comment
          {update.commentCount > 0 && ` (${update.commentCount})`}
        </button>
      </div>

      {/* Comments */}
      {(commentsToShow.length > 0 || hasMoreComments) && (
        <div className="px-4 py-3 space-y-3">
          {commentsToShow.map((comment) => {
            const parsedBody = parseMentionsForDisplay(comment.body);

            return (
              <div key={comment.id} className="text-sm">
                <Link
                  href={`/bingo/${comment.author.username}`}
                  className="font-black lowercase text-ink hover:text-[#E54B01] transition-colors"
                >
                  @{comment.author.username || "user"}
                </Link>{" "}
                <span className="font-bold text-ink/80">
                  {parsedBody.map((part, i) =>
                    part.isMention ? (
                      <Link
                        key={i}
                        href={`/bingo/${part.text.slice(1)}`}
                        className="text-[#E54B01] font-black lowercase hover:underline"
                      >
                        {part.text}
                      </Link>
                    ) : (
                      <span key={i}>{part.text}</span>
                    ),
                  )}
                </span>
                <span className="text-xs font-bold text-ink/50 ml-2">
                  {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                </span>
              </div>
            );
          })}

          {hasMoreComments && (
            <button
              onClick={onLoadAllComments}
              disabled={isLoadingComments}
              className="text-sm font-bold lowercase text-ink/60 hover:text-ink transition-colors"
            >
              {isLoadingComments ? "loading..." : `view all ${update.commentCount} comments`}
            </button>
          )}
        </div>
      )}

      {/* Comment input */}
      <form onSubmit={onSubmitComment} className="px-4 py-3 border-t-[2px] border-ink/10">
        <div className="flex gap-2">
          <textarea
            id="comment-input"
            value={commentBody}
            onChange={(e) => onCommentBodyChange(e.target.value)}
            placeholder="add a comment..."
            rows={1}
            maxLength={500}
            className="flex-1 rounded-[12px] border-[2px] border-[#BC94AF] px-3 py-2 text-sm font-bold lowercase text-ink placeholder:text-ink/40 focus:outline-none focus:border-[#F4B83F] resize-none"
            style={{ fontSize: "16px" }}
          />
          <button
            type="submit"
            disabled={!commentBody.trim() || isSubmittingComment}
            className="px-4 py-2 rounded-full border-[2px] border-ink bg-[#E54B01] text-paper font-black text-sm uppercase disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmittingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : "post"}
          </button>
        </div>
      </form>
    </>
  );
}
