"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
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
import { SignInModal } from "@/components/auth/sign-in-modal";
import {
  ArrowLeft,
  Users,
  Plus,
  RefreshCw,
  Copy,
  Eye,
  EyeOff,
  Target,
  Clock,
  Sparkles,
  Share2,
  CheckCircle,
  Flame,
  Award,
} from "lucide-react";
import {
  useCurrentGroup,
  useCreateGroup,
  useJoinGroup,
  useGroupStreak,
} from "@/lib/hooks/use-group";
import {
  useGroupSubmissions,
  useTodaysSubmission,
  useDailyAxes,
} from "@/lib/hooks/use-alignment";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function GroupPage() {
  const { status } = useSession();
  const router = useRouter();
  const [groupCode, setGroupCode] = useState("");
  const [newGroupName, setNewGroupName] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);

  // Show sign-in modal if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") {
      setShowSignInModal(true);
    } else if (status === "authenticated") {
      setShowSignInModal(false);
    }
  }, [status]);

  const { data: currentGroup, isLoading: isLoadingGroup } = useCurrentGroup();
  const { data: groupSubmissions, isLoading: isLoadingSubmissions } =
    useGroupSubmissions();
  const { data: todaysSubmission } = useTodaysSubmission();
  const { data: dailyAxes } = useDailyAxes();
  const { data: groupStreak } = useGroupStreak();
  const createGroupMutation = useCreateGroup();
  const joinGroupMutation = useJoinGroup();

  const hasSubmittedToday = todaysSubmission?.hasSubmitted;

  const handleJoinGroup = async () => {
    if (!groupCode.trim()) return;
    await joinGroupMutation.mutateAsync(groupCode.trim().toUpperCase());
    setGroupCode("");
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;
    await createGroupMutation.mutateAsync(newGroupName.trim());
    setNewGroupName("");
    setShowCreateForm(false);
  };

  const copyGroupCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Group code copied!");
    } catch {
      toast.error("Failed to copy code");
    }
  };

  // Show loading while checking authentication or loading group
  if (status === "loading" || (status === "authenticated" && isLoadingGroup)) {
    return (
      <div
        className="min-h-screen w-full flex items-center justify-center"
        style={{
          background:
            "linear-gradient(135deg, rgb(250, 247, 255) 0%, rgb(243, 232, 255) 50%, rgb(236, 221, 255) 100%)",
          position: "relative",
        }}
      >
        <div className="text-center">
          <div className="w-12 h-12 bg-purple-100 dark:bg-purple-950/30 rounded-xl flex items-center justify-center mx-auto mb-4">
            <RefreshCw className="w-6 h-6 animate-spin text-purple-600 dark:text-purple-400" />
          </div>
          <p className="text-slate-600 dark:text-slate-400 font-medium">
            Loading group...
          </p>
        </div>
      </div>
    );
  }

  // Show submission required message if user hasn't submitted today
  if (!hasSubmittedToday) {
    return (
      <div
        className="min-h-screen w-full flex items-center justify-center p-6"
        style={{
          background:
            "linear-gradient(135deg, rgb(250, 247, 255) 0%, rgb(243, 232, 255) 50%, rgb(236, 221, 255) 100%)",
          position: "relative",
        }}
      >
        <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 w-full max-w-md text-center">
          <CardHeader className="pb-6">
            <div className="w-16 h-16 bg-pink-100 dark:bg-pink-950/30 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
              <Target className="w-8 h-8 text-pink-600 dark:text-pink-400" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white">
              Submit first!
            </CardTitle>
            <CardDescription className="text-slate-600 dark:text-slate-400 text-lg">
              You need to submit your daily alignment before viewing the group
              chart
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => router.push("/app")}
              className="bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 w-full py-3 text-lg font-medium"
            >
              <Target className="w-5 h-5 mr-2" />
              Submit Today&apos;s Alignment
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show group chart if user is in a group
  if (currentGroup?.group) {
    const group = currentGroup.group;
    const points =
      groupSubmissions?.submissions.map((submission) => ({
        x: submission.x,
        y: submission.y,
        color: submission.user.color || "#3B82F6",
        user: submission.user,
      })) || [];

    return (
      <div
        className="min-h-screen w-full"
        style={{
          background:
            "linear-gradient(135deg, rgb(250, 247, 255) 0%, rgb(243, 232, 255) 50%, rgb(236, 221, 255) 100%)",
          position: "relative",
        }}
      >
        {/* Header */}
        <header className="border-b border-purple-200/60 dark:border-purple-800/60 backdrop-blur-xl bg-white/90 dark:bg-purple-950/90 sticky top-0 z-50">
          <div className="container mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                <Users className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="font-semibold text-xl text-slate-900 dark:text-white">
                  {group.name}
                </span>
                {groupStreak?.group && (
                  <div className="flex items-center gap-4 mt-1">
                    <div className="flex items-center gap-1">
                      <Flame className="w-3 h-3 text-orange-500" />
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        {groupStreak.group.currentStreak} day streak
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Award className="w-3 h-3 text-yellow-500" />
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        {groupStreak.group.longestStreak} best
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-1">
                <div
                  className={cn(
                    "font-mono text-sm px-3 py-1 transition-all duration-200 cursor-pointer select-none",
                    showCode
                      ? "text-slate-900 dark:text-white"
                      : "blur-sm text-slate-500",
                  )}
                  onClick={() => copyGroupCode(group.code)}
                  title="Click to copy"
                >
                  {group.code}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCode(!showCode)}
                  className="h-6 w-6 p-0 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  {showCode ? (
                    <EyeOff className="w-3 h-3" />
                  ) : (
                    <Eye className="w-3 h-3" />
                  )}
                </Button>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyGroupCode(group.code)}
                className="border-slate-300 dark:border-slate-600"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </Button>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-6 py-12 max-w-7xl">
          {/* Page Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-full text-green-700 dark:text-green-300 text-sm font-medium mb-6">
              <Users className="w-4 h-4" />
              Group View
            </div>

            <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4 leading-tight">
              Today&apos;s
              <span className="bg-gradient-to-r from-green-600 to-blue-600 bg-clip-text text-transparent">
                {" "}
                Group Alignment
              </span>
            </h1>

            <p className="text-xl text-slate-600 dark:text-slate-400">
              {points.length > 0
                ? `${points.length} member${points.length !== 1 ? "s" : ""} submitted today`
                : "Waiting for group submissions..."}
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-12">
            {/* Group Chart */}
            <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200">
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-950/30 rounded-xl flex items-center justify-center">
                    <Target className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-semibold text-slate-900 dark:text-white">
                      Live Alignment Chart
                    </CardTitle>
                    <CardDescription className="text-slate-600 dark:text-slate-400">
                      Real-time view of all group submissions for today
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isLoadingSubmissions ? (
                  <div className="aspect-square flex items-center justify-center bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="text-center">
                      <RefreshCw className="w-8 h-8 animate-spin text-slate-400 mx-auto mb-3" />
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Loading submissions...
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <AlignmentChart
                      points={points}
                      disabled={true}
                      dailyAxes={dailyAxes}
                      className={cn(!hasSubmittedToday && "blur-md")}
                    />
                    {!hasSubmittedToday && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm rounded-lg p-6 text-center border border-slate-200 dark:border-slate-700 max-w-sm">
                          <Target className="w-8 h-8 mx-auto mb-3 text-slate-400" />
                          <h3 className="font-semibold text-slate-900 dark:text-white mb-2">
                            Submit Your Alignment First
                          </h3>
                          <p className="text-slate-600 dark:text-slate-400 text-sm">
                            You need to submit your alignment for today before
                            you can see your group&apos;s results.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Members List */}
            <div className="space-y-6">
              <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-100 dark:bg-purple-950/30 rounded-xl flex items-center justify-center">
                        <Users className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      </div>
                      <div>
                        <CardTitle className="text-xl font-semibold text-slate-900 dark:text-white">
                          Group Members
                        </CardTitle>
                        <CardDescription className="text-slate-600 dark:text-slate-400">
                          {group.members.length} member
                          {group.members.length !== 1 ? "s" : ""} total
                        </CardDescription>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-slate-300 dark:border-slate-600"
                    >
                      {hasSubmittedToday ? points.length : "?"}/{" "}
                      {group.members.length} submitted
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="relative">
                    <div
                      className={cn(
                        "space-y-3",
                        !hasSubmittedToday && "blur-sm",
                      )}
                    >
                      {group.members.map((member) => {
                        const hasSubmitted = points.some(
                          (p) => p.user?.id === member.id,
                        );
                        const userPoint = points.find(
                          (p) => p.user?.id === member.id,
                        );
                        // Generate a deterministic RGB color based on member ID
                        const generateRGBColor = (id: string) => {
                          const hash = id.charCodeAt(0) * 137;
                          const r = (hash % 155) + 100; // 100-255 range
                          const g = ((hash * 2) % 155) + 100;
                          const b = ((hash * 3) % 155) + 100;
                          return `rgb(${r}, ${g}, ${b})`;
                        };

                        return (
                          <div
                            key={member.id}
                            className={cn(
                              "flex items-center gap-4 p-4 rounded-xl border transition-all duration-200",
                              hasSubmitted
                                ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                                : "bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700",
                            )}
                          >
                            <div
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-semibold shadow-md"
                              style={{
                                background:
                                  userPoint?.color ||
                                  (member.id
                                    ? generateRGBColor(member.id)
                                    : "#3B82F6"),
                              }}
                            >
                              {member.name?.charAt(0) || member.email.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-white truncate">
                                {member.name || "Anonymous"}
                              </p>
                              <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                {member.email}
                              </p>
                            </div>
                            <Badge
                              variant={hasSubmitted ? "default" : "secondary"}
                              className={cn(
                                "text-xs font-medium",
                                hasSubmitted
                                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800"
                                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700",
                              )}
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
                        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm rounded-lg p-4 text-center border border-slate-200 dark:border-slate-700">
                          <div className="text-slate-600 dark:text-slate-400 text-sm">
                            Submit your alignment to see member details
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Group Actions */}
              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  onClick={() => router.push("/app")}
                  className="border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={() => copyGroupCode(group.code)}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md hover:shadow-lg transition-all duration-200"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Show join/create group interface if user is not in a group
  return (
    <div
      className="min-h-screen w-full overflow-x-hidden"
      style={{
        background:
          "linear-gradient(135deg, rgb(250, 247, 255) 0%, rgb(243, 232, 255) 50%, rgb(236, 221, 255) 100%)",
        position: "relative",
        margin: 0,
        padding: 0,
      }}
    >
      {/* Header */}
      <header className="border-b border-purple-200/60 dark:border-purple-800/60 backdrop-blur-xl bg-white/90 dark:bg-purple-950/90 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
              <Users className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-xl text-slate-900 dark:text-white">
              For The Plot
            </span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-3xl">
        {/* Page Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 rounded-full text-purple-700 dark:text-purple-300 text-sm font-medium mb-8">
            <Sparkles className="w-4 h-4" />
            Join or Create
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6 leading-tight">
            Ready to align
            <span className="bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              {" "}
              with friends?
            </span>
          </h1>

          <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Join an existing group or create a new one to start comparing
            alignments and discovering patterns together
          </p>
        </div>

        <div className="space-y-8">
          {/* Join Group */}
          <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-950/30 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <CardTitle className="text-xl font-semibold text-slate-900 dark:text-white">
                    Join Existing Group
                  </CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                    Enter a 6-character group code to join your friends
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="relative">
                <Input
                  placeholder="Enter group code (e.g. ABC123)"
                  value={groupCode}
                  onChange={(e) => setGroupCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  className="text-center text-lg font-mono tracking-wider bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <Button
                onClick={handleJoinGroup}
                disabled={!groupCode.trim() || joinGroupMutation.isPending}
                variant="outline"
                className="w-full py-3 text-lg font-medium border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all duration-200"
              >
                {joinGroupMutation.isPending ? (
                  <>
                    <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                    Joining...
                  </>
                ) : (
                  <>
                    <Users className="w-5 h-5 mr-2" />
                    Join Group
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                or
              </span>
            </div>
          </div>

          {/* Create Group */}
          <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-950/30 rounded-xl flex items-center justify-center">
                  <Plus className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <CardTitle className="text-xl font-semibold text-slate-900 dark:text-white">
                    Create New Group
                  </CardTitle>
                  <CardDescription className="text-slate-600 dark:text-slate-400">
                    Start a new group and invite your friends to join
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {!showCreateForm ? (
                <Button
                  variant="outline"
                  onClick={() => setShowCreateForm(true)}
                  className="w-full border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-purple-600 hover:to-pink-600 hover:text-white hover:border-transparent py-3 text-lg transition-all duration-200"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Create a New Group
                </Button>
              ) : (
                <div className="space-y-6">
                  <Input
                    placeholder="Group name (e.g. College Friends)"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    maxLength={50}
                    className="bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-600 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                  <div className="flex gap-4">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowCreateForm(false);
                        setNewGroupName("");
                      }}
                      className="flex-1 border-slate-300 dark:border-slate-600"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleCreateGroup}
                      disabled={
                        !newGroupName.trim() || createGroupMutation.isPending
                      }
                      variant="outline"
                      className="flex-1 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-gradient-to-r hover:from-purple-600 hover:to-pink-600 hover:text-white hover:border-transparent transition-all duration-200"
                    >
                      {createGroupMutation.isPending ? (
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
              )}
            </CardContent>
          </Card>

          {/* Back Button */}
          <div className="text-center pt-8">
            <Button
              variant="outline"
              onClick={() => router.push("/app")}
              className="border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 hover:text-slate-700 dark:text-slate-300 dark:hover:text-slate-300"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Submission
            </Button>
          </div>
        </div>
      </main>

      {/* Sign In Modal */}
      <SignInModal
        isOpen={showSignInModal}
        onClose={() => setShowSignInModal(false)}
        title="Sign In to View Group"
        description="You need to sign in to view and participate in group alignments."
      />
    </div>
  );
}
