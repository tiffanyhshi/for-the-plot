"use client";

import { useState } from "react";
import { Menu, X, LogOut, User, UserCircle, Users, Link2, Globe, UserPlus, Activity } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/hooks/use-auth";
import { useFriendRequests } from "@/lib/hooks/use-social";
import { EditProfileModal } from "./edit-profile-modal";
import { FriendRequestsModal } from "./friend-requests-modal";
import { AddFriendModal } from "./add-friend-modal";
import { SetUsernameModal } from "./set-username-modal";
import { toast } from "sonner";

export function HamburgerMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showFriendRequests, setShowFriendRequests] = useState(false);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showSetUsername, setShowSetUsername] = useState(false);
  const { user, signOut, updateProfile } = useAuth();
  const { data: friendRequestsData } = useFriendRequests();

  const handleSignOut = async () => {
    try {
      await signOut("/bingo");
      setIsOpen(false);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const handleSaveProfile = async (username: string, imageUrl: string | null) => {
    try {
      await updateProfile({ username, image: imageUrl });
      toast.success("Profile updated!");
    } catch (error) {
      console.error("Error updating profile:", error);
      throw error;
    }
  };

  const handleTogglePublicProfile = async () => {
    if (!user.username) {
      toast.error("Set a username first!");
      setShowSetUsername(true);
      setIsOpen(false);
      return;
    }

    try {
      await updateProfile({ isProfilePublic: !user.isProfilePublic });
      toast.success(user.isProfilePublic ? "Profile is now private" : "Profile is now public");
    } catch (error) {
      console.error("Error toggling profile visibility:", error);
      toast.error("Failed to update profile visibility");
    }
  };

  const handleCopyBingoLink = () => {
    if (!user.username) {
      toast.error("Set a username first!");
      setShowSetUsername(true);
      setIsOpen(false);
      return;
    }

    const link = `${window.location.origin}/bingo/${user.username}`;
    navigator.clipboard.writeText(link);
    toast.success("Link copied!");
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

  if (!user) return null;

  const pendingCount = friendRequestsData?.pendingCount || 0;

  return (
    <>
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-50 bg-paper border-[3px] border-ink rounded-full p-3 shadow-folk-button hover:scale-110 transition-transform"
      >
        {isOpen ? (
          <X className="w-6 h-6 text-ink" strokeWidth={3} />
        ) : (
          <Menu className="w-6 h-6 text-ink" strokeWidth={3} />
        )}
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-ink/70 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Side Menu */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-80 max-w-sm bg-paper border-l-[4px] border-ink z-40 transform transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-8 pt-24 space-y-6">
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
                <p className="text-sm font-bold text-ink/60 lowercase truncate">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="h-[2px] bg-ink/20" />
          </div>

          {/* Menu Items */}
          <div className="space-y-2">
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

            {/* Feed */}
            <Link href="/feed" className="block">
              <Button
                onClick={() => setIsOpen(false)}
                className="w-full justify-start bg-[#F4B83F] hover:bg-[#F4B83F]/90 text-ink font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
              >
                <Activity className="w-5 h-5 mr-3" strokeWidth={3} />
                feed
              </Button>
            </Link>

            {/* Add Friend */}
            <Button
              onClick={handleAddFriend}
              className="w-full justify-start bg-[#C0BFCD] hover:bg-[#C0BFCD]/90 text-ink font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
            >
              <UserPlus className="w-5 h-5 mr-3" strokeWidth={3} />
              add friend
            </Button>

            {/* Public Profile Toggle */}
            <Button
              onClick={handleTogglePublicProfile}
              className="w-full justify-start bg-white hover:bg-white/90 text-ink font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
            >
              <Globe className="w-5 h-5 mr-3" strokeWidth={3} />
              {user.isProfilePublic ? "make private" : "make public"}
            </Button>

            {/* Copy Bingo Link */}
            <Button
              onClick={handleCopyBingoLink}
              className="w-full justify-start bg-[#FBADDD] hover:bg-[#FBADDD]/90 text-ink font-black text-lg uppercase rounded-[18px] py-6 border-[3px] border-ink shadow-folk-cell"
            >
              <Link2 className="w-5 h-5 mr-3" strokeWidth={3} />
              copy my link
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
        currentImage={user.image || null}
        onSave={handleSaveProfile}
      />

      {/* Friend Requests Modal */}
      <FriendRequestsModal
        isOpen={showFriendRequests}
        onClose={() => setShowFriendRequests(false)}
      />

      {/* Add Friend Modal */}
      <AddFriendModal
        isOpen={showAddFriend}
        onClose={() => setShowAddFriend(false)}
      />

      {/* Set Username Modal */}
      <SetUsernameModal
        isOpen={showSetUsername}
        onClose={() => setShowSetUsername(false)}
      />
    </>
  );
}

