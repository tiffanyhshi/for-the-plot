"use client";

import { X } from "lucide-react";
import {
  useNotifications,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
} from "@/lib/hooks/use-notifications";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationsModal({ isOpen, onClose }: NotificationsModalProps) {
  const router = useRouter();
  const { data: notifications, isLoading } = useNotifications();
  const markAsRead = useMarkNotificationAsRead();
  const markAllAsRead = useMarkAllNotificationsAsRead();

  if (!isOpen) return null;

  const handleNotificationClick = (notification: (typeof notifications)[0]) => {
    // Mark as read
    if (!notification.read) {
      markAsRead.mutate(notification.id);
    }

    // Navigate based on notification type
    if (
      notification.type === "COMMENT_RECEIVED" ||
      notification.type === "REACTION_RECEIVED" ||
      notification.type === "MENTION"
    ) {
      // Prefer progressUpdateId over feedItemId for newer notifications
      if (notification.metadata?.progressUpdateId) {
        onClose();
        router.push(`/feed#progress-${notification.metadata.progressUpdateId}`);
      } else if (notification.metadata?.feedItemId) {
        // Legacy fallback
        onClose();
        router.push(`/feed#${notification.metadata.feedItemId}`);
      }
    } else if (notification.type === "FRIEND_ACCEPTED" && notification.metadata?.friendUsername) {
      onClose();
      router.push(`/bingo/${notification.metadata.friendUsername}`);
    }
  };

  const handleMarkAllRead = () => {
    markAllAsRead.mutate();
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-ink/60 z-[100]" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-[101] flex items-center justify-center p-4">
        <div
          className="bg-paper rounded-[24px] border-[3px] border-ink shadow-folk-button w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b-[3px] border-ink flex items-center justify-between">
            <h2 className="text-2xl font-black lowercase tracking-wide text-ink">notifications</h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-ink/5 rounded-full transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" strokeWidth={3} style={{ color: "#121313" }} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {isLoading && <p className="text-center text-ink/60 text-sm">loading...</p>}

            {!isLoading && notifications && notifications.length === 0 && (
              <div className="text-center py-12">
                <p className="text-ink/60 text-sm lowercase">no notifications yet</p>
              </div>
            )}

            {!isLoading && notifications && notifications.length > 0 && (
              <div className="space-y-3">
                {/* Mark all as read button */}
                {notifications.some((n) => !n.read) && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs font-bold lowercase mb-4"
                    style={{ color: "#BC94AF" }}
                  >
                    mark all as read
                  </button>
                )}

                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`p-4 rounded-[18px] border-[3px] border-ink cursor-pointer transition-all ${
                      notification.read
                        ? "bg-paper hover:bg-[#C0BFCD]/20"
                        : "bg-[#FBBC47]/30 hover:bg-[#FBBC47]/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <p className="font-black text-sm lowercase text-ink mb-1">
                          {notification.title}
                        </p>
                        <p className="text-xs text-ink/80 mb-2">{notification.message}</p>
                        {notification.metadata?.commentPreview && (
                          <p className="text-xs italic text-ink/60 mb-2">
                            &ldquo;{notification.metadata.commentPreview}
                            {notification.metadata.commentPreview.length >= 100 ? "..." : ""}&rdquo;
                          </p>
                        )}
                        <p className="text-xs font-bold lowercase" style={{ color: "#BC94AF" }}>
                          {formatDistanceToNow(new Date(notification.createdAt), {
                            addSuffix: true,
                          })}
                        </p>
                      </div>
                      {!notification.read && (
                        <div
                          className="w-2 h-2 rounded-full mt-1"
                          style={{ backgroundColor: "#E54B01" }}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
