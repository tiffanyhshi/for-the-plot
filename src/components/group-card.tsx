"use client";

import React from "react";
import { useGroupSubmissions, useDailyAxes } from "@/lib/hooks/use-alignment";
import { useGroupStreak } from "@/lib/hooks/use-group";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlignmentChart } from "@/components/alignment-chart";
import {
  CheckCircle,
  Target,
  Users,
  Flame,
  Clock,
  Award,
  Share,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Group {
  id: string;
  name: string;
  code: string;
  members: Array<{
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    color: string | null;
  }>;
}

interface GroupCardProps {
  group: Group;
  hasSubmittedToday: boolean;
  shareGroupLink: (code: string) => void;
  currentUserId?: string;
}

export function GroupCard({
  group,
  hasSubmittedToday,
  shareGroupLink,
  currentUserId,
}: GroupCardProps) {
  // Only fetch group-specific data if the user has submitted today
  const { data: groupSubmissions } = useGroupSubmissions(
    hasSubmittedToday ? group.id : undefined,
  );
  const { data: groupStreak } = useGroupStreak(
    hasSubmittedToday ? group.id : undefined,
  );
  const { data: dailyAxes } = useDailyAxes();

  const groupPoints = React.useMemo(
    () =>
      groupSubmissions?.submissions.map((submission) => ({
        x: submission.x,
        y: submission.y,
        color: submission.user.color || "#3B82F6",
        user: submission.user,
      })) || [],
    [groupSubmissions?.submissions],
  );

  // Calculate distances to find closest and farthest users
  const currentUserSubmission = groupPoints.find(
    (point) => point.user.id === currentUserId,
  );

  const distanceInfo = React.useMemo(() => {
    if (!currentUserSubmission || groupPoints.length < 2) {
      return null;
    }

    const distances = groupPoints
      .filter((point) => point.user.id !== currentUserId)
      .map((point) => {
        const distance = Math.sqrt(
          Math.pow(point.x - currentUserSubmission.x, 2) +
            Math.pow(point.y - currentUserSubmission.y, 2),
        );
        return {
          user: point.user,
          distance,
        };
      })
      .sort((a, b) => a.distance - b.distance);

    if (distances.length === 0) return null;

    return {
      closest: distances[0],
      farthest: distances[distances.length - 1],
    };
  }, [groupPoints, currentUserSubmission, currentUserId]);

  return (
    <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg px-2 md:px-4 relative">
      {/* Mobile Share Button - positioned in top right corner */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => shareGroupLink(group.code)}
        className="absolute top-2 right-2 md:hidden p-2 h-8 w-8"
      >
        <Share className="w-4 h-4" />
      </Button>

      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3 pr-8 md:pr-0">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-950/30 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <CardTitle className="text-xl">{group.name}</CardTitle>
              <CardDescription>
                {group.members.length} members • Code: {group.code}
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
                      {groupStreak.group.longestStreak} longest streak
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
          {/* Desktop Share Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => shareGroupLink(group.code)}
            className="hidden md:flex"
          >
            <Share className="w-4 h-4 mr-2" />
            Share Group Link
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {hasSubmittedToday && groupPoints.length > 0 ? (
          <div className="grid md:grid-cols-[4fr_3fr] gap-4 md:gap-8">
            <div className="relative">
              <h4 className="font-medium text-slate-900 dark:text-white mb-3 text-sm md:text-base">
                Today&apos;s Submissions
              </h4>
              <div className="relative">
                <AlignmentChart
                  points={groupPoints}
                  disabled={true}
                  className={cn(
                    "max-w-sm md:max-w-xl w-full",
                    !hasSubmittedToday && "blur-md",
                  )}
                  dailyAxes={dailyAxes}
                />
                {!hasSubmittedToday && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm rounded-lg p-4 text-center border border-slate-200 dark:border-slate-700">
                      <div className="text-slate-600 dark:text-slate-400 text-sm">
                        <Target className="w-5 h-5 mx-auto mb-2 text-slate-400" />
                        Submit your alignment first to see group results
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="relative">
              <h4 className="font-medium text-slate-900 dark:text-white mb-3 text-sm md:text-base">
                Members ({hasSubmittedToday ? groupPoints.length : "?"}/
                {group.members.length} submitted)
              </h4>

              {/* Distance Info */}
              {distanceInfo && hasSubmittedToday && (
                <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="text-center">
                      <div className="text-blue-600 dark:text-blue-400 font-medium mb-1">
                        Closest to you
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-semibold"
                          style={{
                            backgroundColor:
                              distanceInfo.closest.user.color || "#3B82F6",
                          }}
                        >
                          {distanceInfo.closest.user.name
                            ?.charAt(0)
                            ?.toUpperCase() ||
                            distanceInfo.closest.user.email
                              .charAt(0)
                              ?.toUpperCase()}
                        </div>
                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                          {distanceInfo.closest.user.name || "Anonymous"}
                        </span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-1">
                        {distanceInfo.closest.distance.toFixed(1)} away
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-purple-600 dark:text-purple-400 font-medium mb-1">
                        Farthest from you
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-semibold"
                          style={{
                            backgroundColor:
                              distanceInfo.farthest.user.color || "#3B82F6",
                          }}
                        >
                          {distanceInfo.farthest.user.name
                            ?.charAt(0)
                            ?.toUpperCase() ||
                            distanceInfo.farthest.user.email
                              .charAt(0)
                              ?.toUpperCase()}
                        </div>
                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                          {distanceInfo.farthest.user.name || "Anonymous"}
                        </span>
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-1">
                        {distanceInfo.farthest.distance.toFixed(1)} away
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="relative">
                <div
                  className={cn("space-y-2", !hasSubmittedToday && "blur-sm")}
                >
                  {group.members.map((member) => {
                    const hasSubmitted = groupPoints.some(
                      (p) => p.user?.id === member.id,
                    );
                    const memberSubmission = groupPoints.find(
                      (p) => p.user?.id === member.id,
                    );
                    return (
                      <div
                        key={member.id}
                        className="p-2 md:p-3 rounded-lg bg-slate-50 dark:bg-slate-800 space-y-2"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold shadow-sm"
                            style={{
                              background: `linear-gradient(135deg, ${
                                member.color || "#3B82F6"
                              }, ${member.color || "#3B82F6"}60)`,
                            }}
                          >
                            {member.name?.charAt(0)?.toUpperCase() ||
                              member.email.charAt(0)?.toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-slate-900 dark:text-white text-sm">
                              {member.name || "Anonymous"}
                            </div>
                          </div>
                          <Badge
                            variant={hasSubmitted ? "default" : "secondary"}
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

                        {/* Mini Alignment Sliders - Only show if submitted */}
                        {hasSubmitted && memberSubmission && (
                          <div className="space-y-1 md:space-y-2 pl-1 md:pl-2">
                            {/* X Axis Mini Slider */}
                            <div className="space-y-1">
                              <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                                <span className="text-xs">
                                  {dailyAxes?.xNegativeLabel || "Structured"}
                                </span>
                                <span className="font-mono text-xs">
                                  {((memberSubmission.x + 10) / 2).toFixed(1)}
                                </span>
                                <span className="text-xs">
                                  {dailyAxes?.xPositiveLabel || "Creative"}
                                </span>
                              </div>
                              <div className="relative">
                                <div className="h-1 bg-gradient-to-r from-purple-200 to-blue-200 dark:from-purple-800 dark:to-blue-800 rounded-full">
                                  <div
                                    className="absolute top-1/2 w-2 h-2 bg-white dark:bg-slate-100 rounded-full border-2 border-slate-400 dark:border-slate-500 shadow-sm transform -translate-y-1/2"
                                    style={{
                                      left: `${
                                        ((memberSubmission.x + 10) / 20) * 100
                                      }%`,
                                      transform:
                                        "translateX(-50%) translateY(-50%)",
                                    }}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Y Axis Mini Slider */}
                            <div className="space-y-1">
                              <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                                <span className="text-xs">
                                  {dailyAxes?.yNegativeLabel || "Introverted"}
                                </span>
                                <span className="font-mono text-xs">
                                  {((memberSubmission.y + 10) / 2).toFixed(1)}
                                </span>
                                <span className="text-xs">
                                  {dailyAxes?.yPositiveLabel || "Extroverted"}
                                </span>
                              </div>
                              <div className="relative">
                                <div className="h-1 bg-gradient-to-r from-purple-200 to-blue-200 dark:from-purple-800 dark:to-blue-800 rounded-full">
                                  <div
                                    className="absolute top-1/2 w-2 h-2 bg-white dark:bg-slate-100 rounded-full border-2 border-slate-400 dark:border-slate-500 shadow-sm transform -translate-y-1/2"
                                    style={{
                                      left: `${
                                        ((memberSubmission.y + 10) / 20) * 100
                                      }%`,
                                      transform:
                                        "translateX(-50%) translateY(-50%)",
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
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
          <div className="text-center py-6 text-slate-500 dark:text-slate-400">
            <div className="w-8 h-8 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center mx-auto mb-3">
              <Users className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            </div>
            <p className="text-sm">
              {group.members.length}{" "}
              {group.members.length === 1 ? "member" : "members"} in this group
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
              {hasSubmittedToday
                ? "No submissions yet today. Be the first to submit!"
                : "Submit your alignment first to see today&apos;s activity"}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
