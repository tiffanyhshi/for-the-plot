"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
  ArrowLeft,
  Users,
  Plus,
  RefreshCw,
  Copy,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  useCurrentGroup,
  useCreateGroup,
  useJoinGroup,
} from "@/lib/hooks/use-group";
import {
  useGroupSubmissions,
  useTodaysSubmission,
} from "@/lib/hooks/use-alignment";
import { toast } from "sonner";

export default function GroupPage() {
  const router = useRouter();
  const [groupCode, setGroupCode] = useState("");
  const [newGroupName, setNewGroupName] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showCode, setShowCode] = useState(false);

  const { data: currentGroup, isLoading: isLoadingGroup } = useCurrentGroup();
  const { data: groupSubmissions, isLoading: isLoadingSubmissions } =
    useGroupSubmissions();
  const { data: todaysSubmission } = useTodaysSubmission();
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
      toast.success("Group code copied! 📋");
    } catch {
      toast.error("Failed to copy code");
    }
  };

  if (isLoadingGroup) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-purple-500" />
          <p className="text-gray-600 dark:text-gray-400">Loading group...</p>
        </div>
      </div>
    );
  }

  // Show submission required message if user hasn't submitted today
  if (!hasSubmittedToday) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <Card className="max-w-md mx-auto text-center">
          <CardHeader>
            <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center mx-auto mb-4">
              <ArrowLeft className="w-8 h-8 text-orange-600 dark:text-orange-400" />
            </div>
            <CardTitle className="text-2xl">Submit first! 📍</CardTitle>
            <CardDescription>
              You need to submit your daily alignment before viewing the group
              chart
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push("/app")} className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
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
        user: submission.user,
      })) || [];

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-8">
            <Badge variant="secondary" className="mb-4 text-lg px-4 py-2">
              📊 Group Chart
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-2">
              {group.name}
            </h1>
            <div className="flex items-center justify-center gap-2 mb-4">
              <p className="text-gray-600 dark:text-gray-400">Group Code:</p>
              <Badge
                variant="outline"
                className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 font-mono"
                onClick={() => copyGroupCode(group.code)}
              >
                <span className={showCode ? "" : "blur-sm select-none"}>
                  {group.code}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowCode(!showCode);
                  }}
                  className="ml-2"
                >
                  {showCode ? (
                    <EyeOff className="w-3 h-3" />
                  ) : (
                    <Eye className="w-3 h-3" />
                  )}
                </button>
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => copyGroupCode(group.code)}
              >
                <Copy className="w-3 h-3" />
              </Button>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-500">
              {group.members.length} member
              {group.members.length !== 1 ? "s" : ""}
            </p>
          </div>

          {/* Group Chart */}
          <Card className="max-w-lg mx-auto mb-8">
            <CardHeader className="text-center">
              <CardTitle>Today&apos;s Group Alignment</CardTitle>
              <CardDescription>
                {points.length > 0
                  ? `${points.length} member${points.length !== 1 ? "s" : ""} submitted today`
                  : "No submissions yet today"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingSubmissions ? (
                <div className="aspect-square flex items-center justify-center">
                  <RefreshCw className="w-6 h-6 animate-spin text-purple-500" />
                </div>
              ) : (
                <AlignmentChart
                  points={points}
                  disabled={true}
                  className="mb-4"
                />
              )}
            </CardContent>
          </Card>

          {/* Members List */}
          <Card className="max-w-lg mx-auto mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Group Members
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {group.members.map((member) => {
                  const hasSubmitted = points.some(
                    (p) => p.user?.id === member.id,
                  );
                  return (
                    <div
                      key={member.id}
                      className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800"
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white text-sm font-medium">
                        {member.name?.charAt(0) || member.email.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {member.name || "Anonymous"}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {member.email}
                        </p>
                      </div>
                      <Badge
                        variant={hasSubmitted ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {hasSubmitted ? "✅ Submitted" : "⏳ Pending"}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Back Button */}
          <div className="text-center">
            <Button variant="outline" onClick={() => router.push("/app")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Submission
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Show join/create group interface if user is not in a group
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <Badge variant="secondary" className="mb-4 text-lg px-4 py-2">
            👥 Join a Group
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white mb-2">
            Ready to align with friends?
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Join an existing group or create a new one
          </p>
        </div>

        {/* Join Group */}
        <Card className="max-w-md mx-auto mb-6">
          <CardHeader className="text-center">
            <CardTitle>Join Existing Group</CardTitle>
            <CardDescription>Enter a 6-character group code</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Enter group code (e.g. ABC123)"
              value={groupCode}
              onChange={(e) => setGroupCode(e.target.value.toUpperCase())}
              maxLength={6}
              className="text-center font-mono text-lg tracking-wider"
            />
            <Button
              onClick={handleJoinGroup}
              disabled={!groupCode.trim() || joinGroupMutation.isPending}
              className="w-full"
            >
              {joinGroupMutation.isPending ? (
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
          </CardContent>
        </Card>

        {/* Create Group */}
        <Card className="max-w-md mx-auto mb-8">
          <CardHeader className="text-center">
            <CardTitle>Create New Group</CardTitle>
            <CardDescription>Start a new group with friends</CardDescription>
          </CardHeader>
          <CardContent>
            {!showCreateForm ? (
              <Button
                variant="outline"
                onClick={() => setShowCreateForm(true)}
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create a New Group
              </Button>
            ) : (
              <div className="space-y-4">
                <Input
                  placeholder="Group name (e.g. College Friends)"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  maxLength={50}
                />
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCreateForm(false);
                      setNewGroupName("");
                    }}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreateGroup}
                    disabled={
                      !newGroupName.trim() || createGroupMutation.isPending
                    }
                    className="flex-1"
                  >
                    {createGroupMutation.isPending ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      "Create"
                    )}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Back Button */}
        <div className="text-center">
          <Button variant="outline" onClick={() => router.push("/app")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Submission
          </Button>
        </div>
      </div>
    </div>
  );
}
