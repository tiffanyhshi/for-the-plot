"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { AlignmentChart } from "@/components/alignment-chart";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { SignInModal } from "@/components/auth/sign-in-modal";
import {
  CheckCircle,
  RefreshCw,
  Target,
  Sparkles,
  Calendar,
  Users,
  Plus,
  Copy,
  Share,
  Save,
  Loader2,
  Check,
  Flame,
  Clock,
  LogOut,
  Award,
} from "lucide-react";
import {
  useTodaysSubmission,
  useSubmitAlignment,
  useGroupSubmissions,
  useDailyAxes,
} from "@/lib/hooks/use-alignment";
import {
  useCurrentGroup,
  useCreateGroup,
  useJoinGroup,
  useGroupStreak,
} from "@/lib/hooks/use-group";
import {
  useUserProfile,
  useUpdateUserProfile,
} from "@/lib/hooks/use-user-profile";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const { data: userProfile, isLoading: profileLoading } = useUserProfile();
  const updateProfileMutation = useUpdateUserProfile();

  // Show sign-in modal if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") {
      setShowSignInModal(true);
    } else if (status === "authenticated") {
      setShowSignInModal(false);
    }
  }, [status]);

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
  const { data: currentGroup } = useCurrentGroup();
  const { data: groupSubmissions } = useGroupSubmissions();
  const { data: groupStreak } = useGroupStreak();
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
  const [showCreateForm, setShowCreateForm] = useState(false);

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
    if (status === "unauthenticated") {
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
    if (status === "unauthenticated") {
      setShowSignInModal(true);
      return;
    }

    joinGroup(groupCode.trim().toUpperCase());
    setGroupCode("");
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) return;

    // Check if user is authenticated before creating
    if (status === "unauthenticated") {
      setShowSignInModal(true);
      return;
    }

    createGroup(groupName.trim(), {
      onSuccess: (data) => {
        setCreatedGroup(data.group);
        setShowSuccessModal(true);
        setGroupName("");
        setShowCreateForm(false);
      },
    });
  };

  const copyGroupCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Group code copied!");
    } catch {
      toast.error("Failed to copy code");
    }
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

  const getCurrentDate = () => {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // Show loading while checking authentication or loading profile
  if (status === "loading" || (status === "authenticated" && profileLoading)) {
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

  const groupPoints =
    groupSubmissions?.submissions.map((submission) => ({
      x: submission.x,
      y: submission.y,
      color: submission.user.color || "#3B82F6",
      user: submission.user,
    })) || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Header */}
      <header className="border-b border-purple-200/60 dark:border-purple-800/60 backdrop-blur-xl bg-white/90 dark:bg-purple-950/90 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
              <Target className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-xl text-slate-900 dark:text-white">
              For The Plot
            </span>
          </div>
          {status === "authenticated" && (
            <div className="flex items-center gap-3">
              <Badge
                variant="outline"
                className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
              >
                {session?.user?.name?.split(" ")[0]}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-6xl space-y-12">
        {/* Profile Section - Only show for authenticated users */}
        {status === "authenticated" && (
          <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center text-white font-semibold text-xl shadow-lg"
                    style={{
                      background: `linear-gradient(135deg, ${selectedColor}, ${selectedColor}60)`,
                    }}
                  >
                    {userProfile?.name?.charAt(0)?.toUpperCase() ||
                      session?.user?.name?.charAt(0)?.toUpperCase() ||
                      "U"}
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                      {userProfile?.name || session?.user?.name || "Anonymous"}
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400">
                      {session?.user?.email}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex items-center gap-1">
                        <Flame className="w-4 h-4 text-orange-500" />
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          {todaysSubmission?.hasSubmitted ? "1 day" : "0 days"}{" "}
                          streak
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div
                          className="w-3 h-3 rounded-full border border-slate-200 dark:border-slate-600"
                          style={{ backgroundColor: selectedColor }}
                        />
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          Your color
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsEditingProfile(!isEditingProfile);
                  }}
                  className="text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {isEditingProfile ? "Cancel" : "Edit Profile"}
                </Button>
              </div>
            </CardHeader>

            {isEditingProfile && (
              <CardContent className="border-t border-slate-200 dark:border-slate-700 pt-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                      Display Name
                    </label>
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Enter your display name"
                      className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                      Your Color
                    </label>
                    <div className="flex gap-2">
                      {COLORS.map((color) => (
                        <button
                          key={color}
                          onClick={() => setEditColor(color)}
                          className={cn(
                            "w-8 h-8 rounded-full border-2 transition-all",
                            editColor === color
                              ? "border-slate-800 dark:border-slate-200 scale-110"
                              : "border-slate-300 dark:border-slate-600 hover:scale-105",
                          )}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button
                      onClick={handleSaveProfile}
                      disabled={updateProfileMutation.isPending}
                      className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
                    >
                      {updateProfileMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save Changes
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setIsEditingProfile(false)}
                      className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </CardContent>
            )}
          </Card>
        )}

        {/* Daily Alignment Section */}
        {!hasSubmittedToday ? (
          <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg pb-8">
            <CardHeader>
              <div className="text-center py-4">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-full text-blue-700 dark:text-blue-300 text-sm font-medium mb-6">
                  <Calendar className="w-4 h-4" />
                  Daily Check-in
                </div>
                <CardTitle className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  Where are you at{" "}
                  <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    today?
                  </span>
                </CardTitle>
                <CardDescription className="text-lg text-slate-600 dark:text-slate-400">
                  {getCurrentDate()}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="px-8">
              <div className="flex flex-col lg:flex-row gap-6 h-full">
                <div className="grid lg:grid-cols-3 gap-6 items-stretch flex-1">
                  {/* Chart */}
                  <div className="lg:col-span-2 -ml-6">
                    <AlignmentChart
                      onPointSelect={(x, y) => setSelectedPoint({ x, y })}
                      selectedPoint={selectedPoint}
                      selectedColor={selectedColor}
                      dailyAxes={dailyAxes}
                    />
                  </div>

                  {/* Submission Panel */}
                  <div className="flex flex-col justify-between h-full">
                    {selectedPoint ? (
                      <Card className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                        <CardHeader>
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-10 h-10 bg-green-100 dark:bg-green-950/30 rounded-xl flex items-center justify-center">
                              <Sparkles className="w-5 h-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">
                                Ready to Submit
                              </CardTitle>
                              <CardDescription>
                                Selected position for today
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                          {/* Position Display */}
                          <div className="space-y-4">
                            {/* X Axis Slider */}
                            <div className="space-y-2">
                              <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400 mb-1">
                                <span>
                                  {dailyAxes?.xNegativeLabel || "Structured"}
                                </span>
                                <span>
                                  {dailyAxes?.xPositiveLabel || "Creative"}
                                </span>
                              </div>
                              <div className="relative">
                                <div className="h-2 bg-gradient-to-r from-purple-200 to-blue-200 dark:from-purple-800 dark:to-blue-800 rounded-full">
                                  <div
                                    className="absolute top-1/2 w-4 h-4 bg-white dark:bg-slate-100 rounded-full border-2 border-slate-300 dark:border-slate-600 shadow-lg transform -translate-y-1/2"
                                    style={{
                                      left: `${((selectedPoint.x + 10) / 20) * 100}%`,
                                      transform:
                                        "translateX(-50%) translateY(-50%)",
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="text-center">
                                <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                  {((selectedPoint.x + 10) / 2).toFixed(1)}
                                </span>
                                <span className="text-xs text-slate-600 dark:text-slate-400 ml-1">
                                  / 10
                                </span>
                              </div>
                            </div>

                            {/* Y Axis Slider */}
                            <div className="space-y-2">
                              <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400 mb-1">
                                <span>
                                  {dailyAxes?.yNegativeLabel || "Introverted"}
                                </span>
                                <span>
                                  {dailyAxes?.yPositiveLabel || "Extroverted"}
                                </span>
                              </div>
                              <div className="relative">
                                <div className="h-2 bg-gradient-to-r from-purple-200 to-blue-200 dark:from-purple-800 dark:to-blue-800 rounded-full">
                                  <div
                                    className="absolute top-1/2 w-4 h-4 bg-white dark:bg-slate-100 rounded-full border-2 border-slate-300 dark:border-slate-600 shadow-lg transform -translate-y-1/2"
                                    style={{
                                      left: `${((selectedPoint.y + 10) / 20) * 100}%`,
                                      transform:
                                        "translateX(-50%) translateY(-50%)",
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="text-center">
                                <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                  {((selectedPoint.y + 10) / 2).toFixed(1)}
                                </span>
                                <span className="text-xs text-slate-600 dark:text-slate-400 ml-1">
                                  / 10
                                </span>
                              </div>
                            </div>
                          </div>

                          <Button
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
                          >
                            {isSubmitting ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Submitting...
                              </>
                            ) : (
                              <>
                                <Check className="w-4 h-4 mr-2" />
                                Submit Today&apos;s Alignment
                              </>
                            )}
                          </Button>
                        </CardContent>
                      </Card>
                    ) : (
                      <Card className="border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-50/50 dark:bg-slate-800/30 py-12">
                        <CardContent className="flex flex-col items-center justify-center py-12">
                          <div className="w-12 h-12 bg-slate-100 dark:bg-slate-700 rounded-xl flex items-center justify-center mb-4">
                            <Target className="w-6 h-6 text-slate-600 dark:text-slate-400" />
                          </div>
                          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
                            Select Your Position
                          </h3>
                          <p className="text-sm text-slate-600 dark:text-slate-400 text-center">
                            Click anywhere on the chart to set your alignment
                            for today
                          </p>
                        </CardContent>
                      </Card>
                    )}

                    {/* How it works card */}
                    <Card className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border border-blue-200 dark:border-blue-800">
                      <CardHeader>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 dark:bg-blue-950/30 rounded-lg flex items-center justify-center">
                            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          </div>
                          <CardTitle className="text-base text-slate-900 dark:text-slate-100">
                            How it works
                          </CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed pb-4">
                          Plot your daily position on a 2-axis alignment chart
                          with different themes each day. Join groups with
                          friends to compare results and build streaks together.
                          Track your progress and see how you align with others!
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950/20 dark:to-blue-950/20 border border-green-200 dark:border-green-800">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/40 rounded-xl flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                    Today&apos;s alignment submitted!
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    You can see how your group is aligning below.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Groups Section - Only show for authenticated users */}
        {status === "authenticated" && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Your Groups
            </h2>

            {/* Current Group Card */}
            {currentGroup?.group && (
              <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-950/30 rounded-xl flex items-center justify-center">
                        <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl">
                          {currentGroup.group.name}
                        </CardTitle>
                        <CardDescription>
                          {currentGroup.group.members.length} members • Code:{" "}
                          {currentGroup.group.code}
                        </CardDescription>
                        {groupStreak?.group && (
                          <div className="flex items-center gap-4 mt-2">
                            <div className="flex items-center gap-1">
                              <Flame className="w-4 h-4 text-orange-500" />
                              <span className="text-sm text-slate-600 dark:text-slate-400">
                                {groupStreak.group.currentStreak} day streak
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Award className="w-4 h-4 text-yellow-500" />
                              <span className="text-sm text-slate-600 dark:text-slate-400">
                                {groupStreak.group.longestStreak} best
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyGroupCode(currentGroup.group.code)}
                      >
                        <Copy className="w-4 h-4 mr-2" />
                        Copy Code
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          copyShareableLink(currentGroup.group.code)
                        }
                      >
                        <Share className="w-4 h-4 mr-2" />
                        Copy Link
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {groupPoints.length > 0 ? (
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="relative">
                        <h4 className="font-medium text-slate-900 dark:text-white mb-3">
                          Today&apos;s Submissions
                        </h4>
                        <div className="relative">
                          <AlignmentChart
                            points={groupPoints}
                            disabled={true}
                            className={cn(
                              "max-w-sm",
                              !hasSubmittedToday && "blur-md",
                            )}
                            dailyAxes={dailyAxes}
                          />
                          {!hasSubmittedToday && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm rounded-lg p-4 text-center border border-slate-200 dark:border-slate-700">
                                <div className="text-slate-600 dark:text-slate-400 text-sm">
                                  <Target className="w-5 h-5 mx-auto mb-2 text-slate-400" />
                                  Submit your alignment first to see group
                                  results
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="relative">
                        <h4 className="font-medium text-slate-900 dark:text-white mb-3">
                          Members (
                          {hasSubmittedToday ? groupPoints.length : "?"}/
                          {currentGroup.group.members.length} submitted)
                        </h4>
                        <div className="relative">
                          <div
                            className={cn(
                              "space-y-2",
                              !hasSubmittedToday && "blur-sm",
                            )}
                          >
                            {currentGroup.group.members.map((member) => {
                              const hasSubmitted = groupPoints.some(
                                (p) => p.user?.id === member.id,
                              );
                              return (
                                <div
                                  key={member.id}
                                  className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-800"
                                >
                                  <div
                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-semibold"
                                    style={{
                                      backgroundColor:
                                        member.color || "#3B82F6",
                                    }}
                                  >
                                    {member.name?.charAt(0) ||
                                      member.email.charAt(0)}
                                  </div>
                                  <div className="flex-1">
                                    <div className="font-medium text-slate-900 dark:text-white text-sm">
                                      {member.name || "Anonymous"}
                                    </div>
                                  </div>
                                  <Badge
                                    variant={
                                      hasSubmitted ? "default" : "secondary"
                                    }
                                    className="text-xs"
                                  >
                                    {hasSubmittedToday ? (
                                      hasSubmitted ? (
                                        <>
                                          <CheckCircle className="w-3 h-3 mr-1" />
                                          Submitted
                                        </>
                                      ) : (
                                        <>
                                          <Clock className="w-3 h-3 mr-1" />
                                          Pending
                                        </>
                                      )
                                    ) : (
                                      "???"
                                    )}
                                  </Badge>
                                </div>
                              );
                            })}
                          </div>
                          {!hasSubmittedToday && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm rounded-lg p-3 text-center border border-slate-200 dark:border-slate-700">
                                <div className="text-slate-600 dark:text-slate-400 text-sm">
                                  Submit first to see who&apos;s participated
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                      No submissions yet today. Be the first to submit!
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Join/Create Group Actions */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Join Group */}
              <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-white">
                    <Users className="w-5 h-5" />
                    Join Existing Group
                  </CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                    Enter a 6-character group code to join your friends
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Input
                    placeholder="Enter group code"
                    value={groupCode}
                    onChange={(e) => setGroupCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    className="text-center font-mono"
                  />
                  <div className="flex gap-2">
                    <Button
                      onClick={handleJoinGroup}
                      disabled={!groupCode.trim() || isJoining}
                      variant="outline"
                      className="flex-1 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-purple-600 hover:to-pink-600 hover:text-white hover:border-transparent transition-all duration-200"
                    >
                      {isJoining ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Joining...
                        </>
                      ) : (
                        <>
                          <Users className="w-4 h-4 mr-2" />
                          Join Group
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Create Group */}
              <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-white">
                    <Plus className="w-5 h-5" />
                    Create New Group
                  </CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                    Start a new group and invite your friends to join
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Input
                      placeholder="Enter new group name"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      maxLength={50}
                      className="text-center font-mono"
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={handleCreateGroup}
                        disabled={!groupName.trim() || isCreating}
                        className="flex-1 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-purple-600 hover:to-pink-600 hover:text-white hover:border-transparent transition-all duration-200"
                        variant="outline"
                      >
                        {isCreating ? (
                          <>
                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                            Creating...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Create
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>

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
                    <Button
                      variant="outline"
                      onClick={() => copyGroupCode(createdGroup.code)}
                      className="shrink-0"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </Button>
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
                      className="shrink-0"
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
