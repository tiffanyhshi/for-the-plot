"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  X,
  Heart,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  User,
  Lock,
  Users,
  Globe,
  Loader2,
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  ProgressUpdate,
  ProgressUpdateComment,
  useToggleProgressUpdateReaction,
  useAddProgressUpdateComment,
  useProgressUpdateComments,
} from "@/lib/hooks/use-progress-updates";
import { toast } from "sonner";
import Link from "next/link";
import { parseMentionsForDisplay } from "@/lib/mentions";

interface ProgressUpdateExpandedProps {
  update: ProgressUpdate;
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void; // For inline mode (not dialog)
}

export function ProgressUpdateExpanded({
  update,
  isOpen,
  onClose,
  onBack,
}: ProgressUpdateExpandedProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showAllComments, setShowAllComments] = useState(false);
  const [allComments, setAllComments] = useState<ProgressUpdateComment[]>([]);
  const [commentBody, setCommentBody] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [localCongratsCount, setLocalCongratsCount] = useState(update.congratsCount);
  const [localHasCongratulated, setLocalHasCongratulated] = useState(update.viewerHasCongratulated);

  const toggleReaction = useToggleProgressUpdateReaction();
  const addComment = useAddProgressUpdateComment();
  const fetchComments = useProgressUpdateComments(update.id);

  const photos = update.photos;
  const photoCount = photos.length;

  const VisibilityIcon = {
    PRIVATE: Lock,
    FRIENDS: Users,
    EVERYONE: Globe,
  }[update.visibility];

  const visibilityLabel = {
    PRIVATE: "private",
    FRIENDS: "friends only",
    EVERYONE: "public",
  }[update.visibility];

  const handlePrevPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev === 0 ? photoCount - 1 : prev - 1));
  };

  const handleNextPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev === photoCount - 1 ? 0 : prev + 1));
  };

  const handleToggleCongrats = async () => {
    try {
      // Optimistic update
      setLocalHasCongratulated(!localHasCongratulated);
      setLocalCongratsCount((prev) => (localHasCongratulated ? prev - 1 : prev + 1));

      const result = await toggleReaction.mutateAsync(update.id);
      setLocalCongratsCount(result.reactionCount);
      setLocalHasCongratulated(result.added);
    } catch {
      // Revert on error
      setLocalHasCongratulated(update.viewerHasCongratulated);
      setLocalCongratsCount(update.congratsCount);
      toast.error("Failed to react");
    }
  };

  const handleLoadAllComments = async () => {
    try {
      const result = await fetchComments.mutateAsync();
      setAllComments(result.comments);
      setShowAllComments(true);
    } catch {
      toast.error("Failed to load comments");
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      await addComment.mutateAsync({
        progressUpdateId: update.id,
        body: commentBody.trim(),
      });
      setCommentBody("");
      // Refresh comments
      const result = await fetchComments.mutateAsync();
      setAllComments(result.comments);
      setShowAllComments(true);
      toast.success("Comment added!");
    } catch {
      toast.error("Failed to add comment");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const commentsToShow = showAllComments ? allComments : update.comments;
  const hasMoreComments = update.commentCount > 2 && !showAllComments;

  // If onBack is provided, render as inline panel instead of dialog
  if (onBack) {
    return (
      <div className="absolute inset-0 bg-paper z-50 flex flex-col max-h-full overflow-hidden">
        {/* Header */}
        <div className="flex items-start gap-2 sm:gap-3 px-2 sm:px-4 pt-4 pb-2 sm:pt-4 sm:pb-4 border-b-[3px] border-ink/10">
          {/* Back button */}
          <button onClick={onBack} className="p-1 sm:p-2 hover:bg-ink/5 rounded-full transition">
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-ink" strokeWidth={3} />
          </button>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Avatar inline with username - slightly larger */}
              <Link
                href={`/bingo/${update.actor.username}`}
                className="w-6 h-6 sm:w-7 sm:h-7 bg-[#BC94AF] border-[2px] border-ink rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 hover:opacity-80 transition"
              >
                {update.actor.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={update.actor.image}
                    alt={update.actor.username || "User"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-3 h-3 sm:w-4 sm:h-4 text-paper" strokeWidth={3} />
                )}
              </Link>
              <Link
                href={`/bingo/${update.actor.username}`}
                className="font-black text-sm sm:text-base lowercase text-ink hover:underline leading-none"
              >
                {update.actor.username || "user"}
              </Link>
            </div>
            <div className="mt-1">
              <span className="font-bold text-xs sm:text-sm lowercase text-ink/70 leading-none block">
                {update.summary}
              </span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-ink/50 mt-0.5">
              <span className="font-bold">
                {formatDistanceToNow(new Date(update.createdAt), { addSuffix: true })}
              </span>
              <span>·</span>
              <div className="flex items-center gap-0.5 sm:gap-1">
                <VisibilityIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                <span className="font-bold">{visibilityLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          {/* Caption */}
          {update.caption && (
            <div className="px-4 py-2 sm:py-3">
              <p className="text-sm sm:text-base font-bold text-ink lowercase whitespace-pre-line">
                {update.caption}
              </p>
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
                  onClick={handlePrevPhoto}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-paper/90 rounded-full p-2 border-[2px] border-ink hover:scale-110 transition"
                >
                  <ChevronLeft className="w-5 h-5 text-ink" strokeWidth={3} />
                </button>
                <button
                  onClick={handleNextPhoto}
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
                    onClick={() => setCurrentPhotoIndex(index)}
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
          <div className="flex items-center gap-1.5 sm:gap-3 px-4 py-2 sm:py-3 border-b-[2px] border-ink/10">
            <button
              onClick={handleToggleCongrats}
              disabled={toggleReaction.isPending}
              className={`inline-flex items-center justify-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm font-bold lowercase px-1.5 sm:px-3 py-0.5 sm:py-1.5 rounded-full border-[2px] border-ink transition-colors min-h-[44px] min-w-[44px] ${
                localHasCongratulated
                  ? "bg-[#E54B01] text-paper"
                  : "bg-white text-ink hover:bg-paper"
              }`}
            >
              {toggleReaction.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={3} aria-hidden />
              ) : (
                <>
                  <Heart
                    className="w-3 h-3 sm:w-4 sm:h-4"
                    strokeWidth={3}
                    fill={localHasCongratulated ? "currentColor" : "none"}
                  />
                  congrats
                  {localCongratsCount > 0 && ` (${localCongratsCount})`}
                </>
              )}
            </button>

            <button
              onClick={() => document.getElementById("comment-input")?.focus()}
              className="flex items-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm font-bold lowercase px-1.5 sm:px-3 py-0.5 sm:py-1.5 rounded-full border-[2px] border-ink bg-white text-ink hover:bg-paper transition-colors"
            >
              <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={3} />
              comment
              {update.commentCount > 0 && ` (${update.commentCount})`}
            </button>
          </div>

          {/* Comments */}
          {(commentsToShow.length > 0 || hasMoreComments) && (
            <div className="px-5 py-2 sm:py-3 space-y-2 sm:space-y-3">
              {commentsToShow.map((comment) => {
                const parsedBody = parseMentionsForDisplay(comment.body);

                return (
                  <div key={comment.id} className="text-xs sm:text-sm">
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
                    <span className="text-[10px] sm:text-xs font-bold text-ink/50 ml-2">
                      {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                );
              })}

              {hasMoreComments && (
                <button
                  onClick={handleLoadAllComments}
                  disabled={fetchComments.isPending}
                  className="inline-flex items-center gap-2 text-sm font-bold lowercase text-ink/60 hover:text-ink transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  {fetchComments.isPending ? (
                    <>
                      <Loader2
                        className="w-4 h-4 animate-spin shrink-0"
                        strokeWidth={3}
                        aria-hidden
                      />
                      loading comments...
                    </>
                  ) : (
                    `view all ${update.commentCount} comments`
                  )}
                </button>
              )}
            </div>
          )}

          {/* Comment input */}
          <form onSubmit={handleSubmitComment} className="px-4 py-3 border-t-[2px] border-ink/10">
            <div className="flex gap-2">
              <textarea
                id="comment-input"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="add a comment..."
                rows={1}
                maxLength={500}
                className="flex-1 rounded-[12px] border-[2px] border-[#BC94AF] px-3 py-2 text-sm font-bold lowercase text-ink placeholder:text-ink/40 focus:outline-none focus:border-[#F4B83F] resize-none"
                style={{ fontSize: "16px" }}
              />
              <button
                type="submit"
                disabled={!commentBody.trim() || isSubmittingComment}
                className="inline-flex items-center justify-center min-h-[44px] min-w-[4.5rem] px-4 py-2 rounded-full border-[2px] border-ink bg-[#E54B01] text-paper font-black text-sm uppercase disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmittingComment ? (
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={3} aria-hidden />
                ) : (
                  "post"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Otherwise render as dialog (legacy mode)
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal p-0 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-start gap-3 p-4 border-b-[3px] border-ink/10">
          {/* Avatar */}
          <Link
            href={`/bingo/${update.actor.username}`}
            className="w-10 h-10 bg-[#BC94AF] border-[2px] border-ink rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 hover:opacity-80 transition"
          >
            {update.actor.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={update.actor.image}
                alt={update.actor.username || "User"}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-5 h-5 text-paper" strokeWidth={3} />
            )}
          </Link>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <Link
                href={`/bingo/${update.actor.username}`}
                className="font-black text-base lowercase text-ink hover:underline"
              >
                @{update.actor.username || "user"}
              </Link>
              <span className="font-bold text-sm lowercase text-ink/70">{update.summary}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-ink/50 mt-0.5">
              <span className="font-bold">
                {formatDistanceToNow(new Date(update.createdAt), { addSuffix: true })}
              </span>
              <span>·</span>
              <div className="flex items-center gap-1">
                <VisibilityIcon className="w-3 h-3" />
                <span className="font-bold">{visibilityLabel}</span>
              </div>
            </div>
          </div>

          {/* Close button */}
          <button onClick={onClose} className="p-2 hover:bg-ink/5 rounded-full transition">
            <X className="w-5 h-5 text-ink" strokeWidth={3} />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          {/* Caption */}
          {update.caption && (
            <div className="px-4 py-2 sm:py-3">
              <p className="text-sm sm:text-base font-bold text-ink lowercase whitespace-pre-line">
                {update.caption}
              </p>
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
                  onClick={handlePrevPhoto}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-paper/90 rounded-full p-2 border-[2px] border-ink hover:scale-110 transition"
                >
                  <ChevronLeft className="w-5 h-5 text-ink" strokeWidth={3} />
                </button>
                <button
                  onClick={handleNextPhoto}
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
                    onClick={() => setCurrentPhotoIndex(index)}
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
          <div className="flex items-center gap-1.5 sm:gap-3 px-4 py-2 sm:py-3 border-b-[2px] border-ink/10">
            <button
              onClick={handleToggleCongrats}
              disabled={toggleReaction.isPending}
              className={`inline-flex items-center justify-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm font-bold lowercase px-1.5 sm:px-3 py-0.5 sm:py-1.5 rounded-full border-[2px] border-ink transition-colors min-h-[44px] min-w-[44px] ${
                localHasCongratulated
                  ? "bg-[#E54B01] text-paper"
                  : "bg-white text-ink hover:bg-paper"
              }`}
            >
              {toggleReaction.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={3} aria-hidden />
              ) : (
                <>
                  <Heart
                    className="w-3 h-3 sm:w-4 sm:h-4"
                    strokeWidth={3}
                    fill={localHasCongratulated ? "currentColor" : "none"}
                  />
                  congrats
                  {localCongratsCount > 0 && ` (${localCongratsCount})`}
                </>
              )}
            </button>

            <button
              onClick={() => document.getElementById("comment-input")?.focus()}
              className="flex items-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-sm font-bold lowercase px-1.5 sm:px-3 py-0.5 sm:py-1.5 rounded-full border-[2px] border-ink bg-white text-ink hover:bg-paper transition-colors"
            >
              <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={3} />
              comment
              {update.commentCount > 0 && ` (${update.commentCount})`}
            </button>
          </div>

          {/* Comments */}
          {(commentsToShow.length > 0 || hasMoreComments) && (
            <div className="px-5 py-2 sm:py-3 space-y-2 sm:space-y-3">
              {commentsToShow.map((comment) => {
                const parsedBody = parseMentionsForDisplay(comment.body);

                return (
                  <div key={comment.id} className="text-xs sm:text-sm">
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
                    <span className="text-[10px] sm:text-xs font-bold text-ink/50 ml-2">
                      {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                );
              })}

              {hasMoreComments && (
                <button
                  onClick={handleLoadAllComments}
                  disabled={fetchComments.isPending}
                  className="inline-flex items-center gap-2 text-sm font-bold lowercase text-ink/60 hover:text-ink transition-colors disabled:opacity-50 min-h-[44px]"
                >
                  {fetchComments.isPending ? (
                    <>
                      <Loader2
                        className="w-4 h-4 animate-spin shrink-0"
                        strokeWidth={3}
                        aria-hidden
                      />
                      loading comments...
                    </>
                  ) : (
                    `view all ${update.commentCount} comments`
                  )}
                </button>
              )}
            </div>
          )}

          {/* Comment input */}
          <form onSubmit={handleSubmitComment} className="px-4 py-3 border-t-[2px] border-ink/10">
            <div className="flex gap-2">
              <textarea
                id="comment-input"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="add a comment..."
                rows={1}
                maxLength={500}
                className="flex-1 rounded-[12px] border-[2px] border-[#BC94AF] px-3 py-2 text-sm font-bold lowercase text-ink placeholder:text-ink/40 focus:outline-none focus:border-[#F4B83F] resize-none"
                style={{ fontSize: "16px" }}
              />
              <button
                type="submit"
                disabled={!commentBody.trim() || isSubmittingComment}
                className="inline-flex items-center justify-center min-h-[44px] min-w-[4.5rem] px-4 py-2 rounded-full border-[2px] border-ink bg-[#E54B01] text-paper font-black text-sm uppercase disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmittingComment ? (
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={3} aria-hidden />
                ) : (
                  "post"
                )}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
