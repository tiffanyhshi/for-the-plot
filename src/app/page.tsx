"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/hooks/use-auth";

import { Button } from "@/components/ui/button";
import { DashboardHeader } from "@/components/dashboard-header";
import { UserProfileSection } from "@/components/user-profile-section";
import { AlignmentSubmissionSection } from "@/components/alignment-submission-section";
import { GroupsSection } from "@/components/groups-section";
import { Footer } from "@/components/footer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { SignInModal } from "@/components/auth/sign-in-modal";
import { RefreshCw, Copy } from "lucide-react";
import {
  useTodaysSubmission,
  useSubmitAlignment,
  useDailyAxes,
} from "@/lib/hooks/use-alignment";
import {
  useAllGroups,
  useCreateGroup,
  useJoinGroup,
} from "@/lib/hooks/use-group";
import {
  useUserProfile,
  useUpdateUserProfile,
} from "@/lib/hooks/use-user-profile";
import { usePushNotifications } from "@/lib/hooks/use-push-notifications";
import { toast } from "sonner";

const COLORS = [
  "#3B82F6", // blue
  "#10B981", // green
  "#8B5CF6", // purple
  "#EC4899", // pink
  "#F59E0B", // amber
  "#EF4444", // red
  "#6366F1", // indigo
  "#14B8A6", // teal
];

export default function HomePage() {
  const { user: session, isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: userProfile, isLoading: profileLoading } = useUserProfile();

  console.log("isAuthenticated🦋", isAuthenticated);
  // Initialize push notifications
  const { initializeNotifications } = usePushNotifications();
  const updateProfileMutation = useUpdateUserProfile();

  // Show sign-in modal if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setShowSignInModal(true);
    } else {
      setShowSignInModal(false);
    }
  }, [isAuthenticated]);

  // Alignment state
  const [selectedPoint, setSelectedPoint] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const { data: todaysSubmission, refetch: refetchToday } =
    useTodaysSubmission();
  const { data: dailyAxes } = useDailyAxes();
  const submitMutation = useSubmitAlignment();

  // Group state
  const { data: allGroups } = useAllGroups();
  const { mutate: joinGroup, isPending: isJoining } = useJoinGroup();
  const { mutate: createGroup, isPending: isCreating } = useCreateGroup();

  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("#3B82F6");

  // Initialize edit form when opening
  useEffect(() => {
    if (isEditingProfile && userProfile) {
      setEditName(userProfile.name || "");
      setEditColor(userProfile.color || "#3B82F6");
    }
  }, [isEditingProfile, userProfile]);

  // Get user color from profile
  const selectedColor = userProfile?.color || "#3B82F6";

  // Initialize push notifications on app load
  useEffect(() => {
    initializeNotifications();
  }, [initializeNotifications]);

  // Handle URL parameters for auto-join success/error
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const joinedGroup = urlParams.get("joined");
    const joinError = urlParams.get("error");

    if (joinedGroup) {
      toast.success(`Successfully joined "${joinedGroup}"! 🎉`);
      // Clean up URL
      window.history.replaceState({}, "", "/");
    } else if (joinError) {
      const errorMessages = {
        "invalid-code": "Invalid group code. Please check the link.",
        "join-failed": "Failed to join group. Please try again.",
      };
      const message =
        errorMessages[joinError as keyof typeof errorMessages] ||
        "Something went wrong.";
      toast.error(message);
      // Clean up URL
      window.history.replaceState({}, "", "/");
    }
  }, []);

  const [groupCode, setGroupCode] = useState("");
  const [groupName, setGroupName] = useState("");

  // Success modal state
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdGroup, setCreatedGroup] = useState<{
    id: string;
    name: string;
    code: string;
  } | null>(null);

  // Sign-in modal state
  const [showSignInModal, setShowSignInModal] = useState(false);

  const hasSubmittedToday = todaysSubmission?.hasSubmitted;
  const isSubmitting = submitMutation.isPending;

  // Handle profile save
  const handleSaveProfile = () => {
    const updateData: { name?: string; color?: string } = {};

    // Only include name if it has changed
    const trimmedName = editName.trim();
    if (trimmedName !== (userProfile?.name || "")) {
      updateData.name = trimmedName || null;
    }

    // Only include color if it has changed
    if (editColor !== (userProfile?.color || "#3B82F6")) {
      updateData.color = editColor;
    }

    // Only submit if something has changed
    if (Object.keys(updateData).length > 0) {
      updateProfileMutation.mutate(updateData, {
        onSuccess: () => {
          setIsEditingProfile(false);
        },
      });
    } else {
      // Nothing changed, just close the form
      setIsEditingProfile(false);
    }
  };

  // Handle alignment submission
  const handleSubmit = () => {
    if (!selectedPoint) return;

    // Check if user is authenticated before submitting
    if (!isAuthenticated) {
      setShowSignInModal(true);
      return;
    }

    submitMutation.mutate(
      { x: selectedPoint.x, y: selectedPoint.y },
      {
        onSuccess: () => {
          setSelectedPoint(null);
          refetchToday();
        },
      },
    );
  };

  const handleJoinGroup = async () => {
    if (!groupCode.trim()) return;

    // Check if user is authenticated before joining
    if (!isAuthenticated) {
      setShowSignInModal(true);
      return;
    }

    joinGroup(groupCode.trim().toUpperCase());
    setGroupCode("");
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) return;

    // Check if user is authenticated before creating
    if (!isAuthenticated) {
      setShowSignInModal(true);
      return;
    }

    createGroup(groupName.trim(), {
      onSuccess: (data) => {
        setCreatedGroup(data.group);
        setShowSuccessModal(true);
        setGroupName("");
      },
    });
  };

  const copyShareableLink = async (code: string) => {
    try {
      const shareableLink = `${window.location.origin}/join/${code}`;
      await navigator.clipboard.writeText(shareableLink);
      toast.success("Shareable link copied!");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  // Show loading while checking authentication or loading profile
  if (authLoading || (isAuthenticated && profileLoading)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-950/30 rounded-xl flex items-center justify-center mx-auto mb-4">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-slate-600 dark:text-slate-400 font-medium">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen min-h-dvh bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex flex-col">
      <DashboardHeader userName={session?.name} />

      <main className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-32 md:pb-8 max-w-6xl space-y-8 sm:space-y-12 flex-1">
        <UserProfileSection
          userProfile={userProfile}
          sessionUserName={session?.name}
          sessionUserEmail={session?.email}
          selectedColor={selectedColor}
          todaysSubmissionHasSubmitted={todaysSubmission?.hasSubmitted}
          isEditingProfile={isEditingProfile}
          editName={editName}
          editColor={editColor}
          isUpdatingProfile={updateProfileMutation.isPending}
          isUnauthenticated={!isAuthenticated}
          colors={COLORS}
          onEditProfileClick={() => setIsEditingProfile(!isEditingProfile)}
          onEditNameChange={setEditName}
          onEditColorChange={setEditColor}
          onSaveProfile={handleSaveProfile}
          onCancelEdit={() => setIsEditingProfile(false)}
          onShowSignInModal={() => setShowSignInModal(true)}
        />

        <AlignmentSubmissionSection
          hasSubmittedToday={hasSubmittedToday}
          selectedPoint={selectedPoint}
          selectedColor={selectedColor}
          dailyAxes={dailyAxes}
          isSubmitting={isSubmitting}
          onPointSelect={(x, y) => setSelectedPoint({ x, y })}
          onSubmit={handleSubmit}
        />

        <GroupsSection
          groups={allGroups?.groups}
          hasSubmittedToday={hasSubmittedToday}
          groupCode={groupCode}
          groupName={groupName}
          isJoining={isJoining}
          isCreating={isCreating}
          currentUserId={session?.id}
          onGroupCodeChange={setGroupCode}
          onGroupNameChange={setGroupName}
          onJoinGroup={handleJoinGroup}
          onCreateGroup={handleCreateGroup}
          onShareGroupLink={copyShareableLink}
        />
      </main>

      <Footer />

      {/* Group Creation Success Modal */}
      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>🎉 Group Created Successfully!</DialogTitle>
            <DialogClose onClick={() => setShowSuccessModal(false)} />
          </DialogHeader>

          {createdGroup && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                  {createdGroup.name}
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  Your group has been created! Share the code or link below with
                  your friends.
                </p>
              </div>

              {/* Group Code */}
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                    Group Code
                  </label>
                  <div className="flex gap-2">
                    <div className="flex-1 p-3 bg-slate-100 dark:bg-slate-800 rounded-lg border">
                      <code className="text-lg font-mono text-slate-900 dark:text-white">
                        {createdGroup.code}
                      </code>
                    </div>
                  </div>
                </div>

                {/* Shareable Link */}
                <div>
                  <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                    Shareable Link
                  </label>
                  <div className="flex gap-2">
                    <div className="flex-1 p-3 bg-slate-100 dark:bg-slate-800 rounded-lg border">
                      <code className="text-sm text-slate-700 dark:text-slate-300 break-all">
                        {window.location.origin}/join/{createdGroup.code}
                      </code>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => copyShareableLink(createdGroup.code)}
                      className="shrink-0 h-[3.25rem]"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </Button>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                    Friends will automatically join your group when they click
                    this link!
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowSuccessModal(false)}
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  onClick={() => copyShareableLink(createdGroup.code)}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 text-white flex-1"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Link to Share
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Sign In Modal */}
      <SignInModal
        isOpen={showSignInModal}
        onClose={() => setShowSignInModal(false)}
        title="Welcome to For The Plot"
        description="Sign in to start tracking your daily alignments and join groups with friends."
      />
    </div>
  );
}
