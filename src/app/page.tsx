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

// Cinematic color palette - muted and sophisticated
const COLORS = [
  "#6b7b6b", // sage-500
  "#b8a082", // stone-500
  "#8f9f8f", // sage-400
  "#d6c7ac", // stone-400
  "#556555", // sage-600
  "#9a8066", // stone-600
  "#b5c1b5", // sage-300
  "#ede4d3", // stone-300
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
  const [editColor, setEditColor] = useState("#6b7b6b");

  // Initialize edit form when opening
  useEffect(() => {
    if (isEditingProfile && userProfile) {
      setEditName(userProfile.name || "");
      setEditColor(userProfile.color || "#6b7b6b");
    }
  }, [isEditingProfile, userProfile]);

  // Get user color from profile
  const selectedColor = userProfile?.color || "#6b7b6b";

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
      toast.success(`Successfully joined "${joinedGroup}"`);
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
    if (editColor !== (userProfile?.color || "#6b7b6b")) {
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
      toast.success("Shareable link copied");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  // Show loading while checking authentication or loading profile
  if (authLoading || (isAuthenticated && profileLoading)) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-sage-950 flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="w-16 h-16 bg-stone-100 dark:bg-sage-900 border border-sage-200 dark:border-sage-700 flex items-center justify-center mx-auto mb-6">
            <RefreshCw className="w-6 h-6 animate-spin text-sage-600 dark:text-sage-300" />
          </div>
          <p className="text-sage-700 dark:text-sage-300 font-light tracking-wide">
            Loading your dashboard
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen min-h-dvh bg-stone-50 dark:bg-sage-950 flex flex-col">
      <DashboardHeader userName={session?.name} />

      <main className="container mx-auto px-6 py-12 max-w-5xl space-y-18 flex-1 animate-fade-in">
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              <div className="font-serif text-2xl text-center">
                Group Created
              </div>
            </DialogTitle>
            <DialogClose onClick={() => setShowSuccessModal(false)} />
          </DialogHeader>

          {createdGroup && (
            <div className="space-y-8 p-2">
              <div className="text-center">
                <h3 className="font-serif text-xl text-foreground mb-3">
                  {createdGroup.name}
                </h3>
                <p className="text-muted-foreground font-light leading-relaxed">
                  Your group has been created. Share the code or link below.
                </p>
              </div>

              {/* Group Code */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-light text-foreground mb-3">
                    Group Code
                  </label>
                  <div className="flex gap-3">
                    <div className="flex-1 p-4 bg-stone-100 dark:bg-sage-900 border border-sage-200 dark:border-sage-700">
                      <code className="text-lg font-mono text-foreground tracking-wider">
                        {createdGroup.code}
                      </code>
                    </div>
                  </div>
                </div>

                {/* Shareable Link */}
                <div>
                  <label className="block text-sm font-light text-foreground mb-3">
                    Shareable Link
                  </label>
                  <div className="flex gap-3">
                    <div className="flex-1 p-4 bg-stone-100 dark:bg-sage-900 border border-sage-200 dark:border-sage-700">
                      <code className="text-sm text-muted-foreground break-all font-light">
                        {window.location.origin}/join/{createdGroup.code}
                      </code>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => copyShareableLink(createdGroup.code)}
                      className="shrink-0 h-auto"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-3 font-light leading-relaxed">
                    Friends will automatically join when they click this link
                  </p>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowSuccessModal(false)}
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  variant="primary"
                  onClick={() => copyShareableLink(createdGroup.code)}
                  className="flex-1"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Link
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
