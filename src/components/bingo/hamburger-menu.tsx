"use client";

import { useState, useImperativeHandle, forwardRef } from "react";
import {
  Menu,
  X,
  LogOut,
  User,
  UserCircle,
  Users,
  Share2,
  UserPlus,
  Bell,
  Settings,
  History,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/use-auth";
import { useFriendRequests } from "@/lib/hooks/use-social";
import { useUnreadNotificationsCount } from "@/lib/hooks/use-notifications";
import { EditProfileModal } from "./edit-profile-modal";
import { FriendRequestsModal } from "./friend-requests-modal";
import { AddFriendModal } from "./add-friend-modal";
import { SetUsernameModal } from "./set-username-modal";
import { NotificationsModal } from "./notifications-modal";
import { NotificationSettingsModal } from "./notification-settings-modal";
import { usePrefetchBingoRoutes } from "@/components/bingo/use-prefetch-bingo-routes";
import { toast } from "sonner";

export interface HamburgerMenuRef {
  openAddFriend: () => void;
}

export const HamburgerMenu = forwardRef<HamburgerMenuRef>((props, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showFriendRequests, setShowFriendRequests] = useState(false);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showSetUsername, setShowSetUsername] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  const { user, signOut, updateProfile, platform } = useAuth();
  const { data: friendRequestsData } = useFriendRequests();
  const { data: unreadCountData } = useUnreadNotificationsCount();
  const pathname = usePathname();
  const { prefetchFeedRoute, prefetchYourCardRoute, prefetchPreviousBoardsRoute } =
    usePrefetchBingoRoutes();

  const handleSignOut = async () => {
    try {
      await signOut("/bingo");
      setIsOpen(false);
    } catch {
      // Sign out error handled by service
    }
  };

  const handleSaveProfile = async (
    username: string,
    name: string,
    imageUrl: string | null,
    isProfilePublic: boolean,
  ) => {
    try {
      await updateProfile({ username, name, image: imageUrl, isProfilePublic });
      toast.success("Profile updated!");
    } catch (error) {
      throw error;
    }
  };

  const handleShareApp = () => {
    const appStoreLink = "https://apps.apple.com/us/app/your-2026-bingo-card/id6749648868";
    window.open(appStoreLink, "_blank");
    setIsOpen(false);
  };

  const handleAddFriend = () => {
    if (!user.username) {
      toast.error("Set a username first!");
      setShowSetUsername(true);
      setIsOpen(false);
      return;
    }
    setShowAddFriend(true);
    setIsOpen(false);
  };

  // Expose method to parent components
  useImperativeHandle(ref, () => ({
    openAddFriend: handleAddFriend,
  }));

  if (!user) return null;

  const pendingCount = friendRequestsData?.pendingCount || 0;
  const unreadCount = unreadCountData?.count || 0;
  const totalCount = pendingCount + unreadCount;

  return (
    <>
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{ right: "1rem", left: "auto" }}
        className={`fixed ${platform === "capacitor" ? "top-12" : "top-4"} sm:right-6 z-50 bg-paper border-[3px] border-ink rounded-full p-3 shadow-folk-button hover:scale-110 transition-transform`}
      >
        {isOpen ? (
          <X className="w-6 h-6 text-ink" strokeWidth={3} />
        ) : (
          <Menu className="w-6 h-6 text-ink" strokeWidth={3} />
        )}
        {totalCount > 0 && !isOpen && (
          <span className="absolute -top-1 -right-1 bg-[#E54B01] text-paper font-black text-xs min-w-[20px] h-[20px] flex items-center justify-center rounded-full border-[2px] border-ink px-1">
            {totalCount}
          </span>
        )}
      </button>

      {/* Overlay */}
      {isOpen && <div className="fixed inset-0 bg-ink/70 z-40" onClick={() => setIsOpen(false)} />}

      {/* Side Menu */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-80 max-w-sm bg-paper border-l-[4px] border-ink z-40 transform transition-transform duration-300 ease-out overflow-y-auto ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-8 pt-24 pb-20 space-y-6">
          {/* User Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-[#BC94AF] border-[3px] border-ink rounded-full flex items-center justify-center shadow-folk-button">
                {user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt={user.username || "User"}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-paper" strokeWidth={3} />
                )}
              </div>
              <div className="flex-1">
                <p className="text-lg font-black text-ink lowercase truncate">
                  @{user.username || "user"}
                </p>
                <p className="text-sm font-bold text-ink/60 lowercase truncate">{user.email}</p>
              </div>
            </div>

            <div className="h-[2px] bg-ink/20" />
          </div>

          {/* Navigation Tabs */}
          <div className="flex space-x-2 mb-4">
            <Link
              href="/feed"
              prefetch
              onMouseEnter={prefetchFeedRoute}
              onFocus={prefetchFeedRoute}
              onClick={() => setIsOpen(false)}
              className={`flex-1 text-center font-black text-lg uppercase rounded-[18px] py-3 border-[3px] border-ink shadow-[4px_4px_0px_0px_rgba(18,19,19,1)] transition-all hover:scale-[1.02] ${
                pathname === "/feed" ? "bg-[#E54B01] text-paper" : "bg-paper text-ink"
              }`}
            >
              your feed
            </Link>
            <Link
              href="/your-bingo"
              prefetch
              onMouseEnter={prefetchYourCardRoute}
              onFocus={prefetchYourCardRoute}
              onClick={() => setIsOpen(false)}
              className={`flex-1 text-center font-black text-lg uppercase rounded-[18px] py-3 border-[3px] border-ink shadow-[4px_4px_0px_0px_rgba(18,19,19,1)] transition-all hover:scale-[1.02] ${
                pathname.startsWith("/your-bingo") && !pathname.endsWith("/previous")
                  ? "bg-[#E54B01] text-paper"
                  : "bg-paper text-ink"
              }`}
            >
              your card
            </Link>
          </div>

          <div className="h-[2px] bg-ink/20" />

          {/* Menu Items */}
          <div className="space-y-2">
            {/* Previous Boards */}
            <Link
              href="/your-bingo/previous"
              prefetch
              onMouseEnter={prefetchPreviousBoardsRoute}
              onFocus={prefetchPreviousBoardsRoute}
              onClick={() => setIsOpen(false)}
              className="w-full min-h-[48px] inline-flex items-center justify-start bg-[#F4B83F] hover:bg-[#F4B83F]/90 text-ink font-black text-lg uppercase rounded-[18px] px-4 py-3 border-[3px] border-ink shadow-folk-cell transition-colors"
            >
              <History className="w-5 h-5 mr-3" strokeWidth={3} />
              previous boards
            </Link>

            {/* Notifications with Badge */}
            <Button
              onClick={() => {
                setShowNotifications(true);
                setIsOpen(false);
              }}
              className="w-full justify-start bg-[#FBBC47] hover:bg-[#FBBC47]/90 text-ink font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell relative"
            >
              <Bell className="w-5 h-5 mr-3" strokeWidth={3} />
              notifications
              {unreadCount > 0 && (
                <span className="absolute -right-2 -top-2 bg-[#E54B01] text-paper font-black text-xs px-2 py-0.5 rounded-full border-[2px] border-ink z-10">
                  {unreadCount}
                </span>
              )}
            </Button>

            {/* Friend Requests with Badge */}
            <Button
              onClick={() => {
                setShowFriendRequests(true);
                setIsOpen(false);
              }}
              className="w-full justify-start bg-[#BC94AF] hover:bg-[#BC94AF]/90 text-paper font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell relative"
            >
              <Users className="w-5 h-5 mr-3" strokeWidth={3} />
              friend requests
              {pendingCount > 0 && (
                <span className="absolute -right-2 -top-2 bg-[#E54B01] text-paper font-black text-xs px-2 py-0.5 rounded-full border-[2px] border-ink">
                  {pendingCount}
                </span>
              )}
            </Button>

            {/* Add Friend */}
            <Button
              onClick={handleAddFriend}
              className="w-full justify-start bg-[#C0BFCD] hover:bg-[#C0BFCD]/90 text-ink font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
            >
              <UserPlus className="w-5 h-5 mr-3" strokeWidth={3} />
              add friend
            </Button>

            {/* Share with Friends */}
            <Button
              onClick={handleShareApp}
              className="w-full justify-start bg-[#FBADDD] hover:bg-[#FBADDD]/90 text-ink font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
            >
              <Share2 className="w-5 h-5 mr-3" strokeWidth={3} />
              share with friends
            </Button>

            {/* Edit Profile */}
            <Button
              onClick={() => {
                setShowEditProfile(true);
                setIsOpen(false);
              }}
              className="w-full justify-start bg-[#C46C46] hover:bg-[#C46C46]/90 text-paper font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
            >
              <UserCircle className="w-5 h-5 mr-3" strokeWidth={3} />
              edit profile
            </Button>

            {/* Notification Settings */}
            {platform === "capacitor" && (
              <Button
                onClick={() => {
                  setShowNotificationSettings(true);
                  setIsOpen(false);
                }}
                className="w-full justify-start bg-[#A8B18A] hover:bg-[#A8B18A]/90 text-ink font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
              >
                <Settings className="w-5 h-5 mr-3" strokeWidth={3} />
                notification settings
              </Button>
            )}

            {/* Log Out */}
            <Button
              onClick={handleSignOut}
              className="w-full justify-start bg-[#E54B01] hover:bg-[#E54B01]/90 text-paper font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
            >
              <LogOut className="w-5 h-5 mr-3" strokeWidth={3} />
              log out
            </Button>
          </div>

          {/* Footer Decoration - Whimsical Charm colors */}
          <div className="absolute bottom-8 left-8 right-8">
            <div className="flex justify-center items-center gap-3 opacity-30">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#F4B83F">
                <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
              </svg>
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#E54B01" }} />
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#BC94AF">
                <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        currentUsername={user.username || ""}
        currentName={user.name || null}
        currentImage={user.image || null}
        currentIsProfilePublic={user.isProfilePublic || false}
        onSave={handleSaveProfile}
      />

      {/* Friend Requests Modal */}
      <FriendRequestsModal
        isOpen={showFriendRequests}
        onClose={() => setShowFriendRequests(false)}
      />

      {/* Notifications Modal */}
      <NotificationsModal isOpen={showNotifications} onClose={() => setShowNotifications(false)} />

      {/* Add Friend Modal */}
      <AddFriendModal isOpen={showAddFriend} onClose={() => setShowAddFriend(false)} />

      {/* Set Username Modal */}
      <SetUsernameModal isOpen={showSetUsername} onClose={() => setShowSetUsername(false)} />

      {/* Notification Settings Modal */}
      <NotificationSettingsModal
        isOpen={showNotificationSettings}
        onClose={() => setShowNotificationSettings(false)}
      />
    </>
  );
});

HamburgerMenu.displayName = "HamburgerMenu";
