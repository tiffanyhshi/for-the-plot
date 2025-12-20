"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { Share2, Users, Target, CheckCircle } from "lucide-react";

interface Member {
  id: string;
  name?: string | null;
  color?: string | null;
  hasSubmittedToday?: boolean;
}

interface Group {
  id: string;
  name: string;
  code: string;
  memberCount?: number;
  submissionCount?: number;
  hasSubmittedToday?: boolean;
  members?: Member[];
}

interface GroupCardProps {
  group: Group;
  hasSubmittedToday?: boolean;
  currentUserId?: string;
  onShareGroupLink: (code: string) => void;
}

export function GroupCard({
  group,
  hasSubmittedToday,
  currentUserId,
  onShareGroupLink,
}: GroupCardProps) {
  const submissionCount = group.submissionCount || 0;
  const memberCount = group.memberCount || group.members?.length || 0;
  const participationRate = memberCount > 0 ? (submissionCount / memberCount) * 100 : 0;
  
  // Ensure hasSubmittedToday is used (for linting)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _ = hasSubmittedToday;

  return (
    <Card className="animate-slide-in">
      <CardContent className="p-8">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <h4 className="font-serif text-xl text-foreground">
                {group.name}
              </h4>
              <div className="flex items-center gap-4 text-sm text-muted-foreground font-light">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>{memberCount} member{memberCount !== 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  <span>{submissionCount} submitted today</span>
                </div>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onShareGroupLink(group.code)}
              className="shrink-0"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden sm:inline ml-2">Share</span>
            </Button>
          </div>

          {/* Participation Status */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-light text-muted-foreground">
                Group participation
              </span>
              <span className="text-sm font-light text-foreground">
                {participationRate.toFixed(0)}%
              </span>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full bg-stone-200 dark:bg-sage-800 h-2">
              <div
                className="h-2 bg-sage-500 dark:bg-sage-400 transition-all duration-500 ease-cinematic"
                style={{ width: `${participationRate}%` }}
              />
            </div>
            
            {/* Group Streak Status */}
            {participationRate >= 50 ? (
              <div className="flex items-center gap-2 px-3 py-2 bg-sage-100 dark:bg-sage-800/50 border border-sage-200 dark:border-sage-700">
                <CheckCircle className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                <span className="text-sm font-light text-sage-700 dark:text-sage-300">
                  Group streak earned today
                </span>
              </div>
            ) : (
              <div className="px-3 py-2 bg-stone-100 dark:bg-sage-900 border border-sage-200 dark:border-sage-700">
                <span className="text-sm font-light text-muted-foreground">
                  Need {Math.ceil(memberCount * 0.5 - submissionCount)} more for group streak
                </span>
              </div>
            )}
          </div>

          {/* Members Preview */}
          {group.members && group.members.length > 0 && (
            <div className="space-y-3">
              <h5 className="text-sm font-light text-muted-foreground">
                Members
              </h5>
              <div className="flex flex-wrap gap-3">
                {group.members.slice(0, 8).map((member) => {
                  const isCurrentUser = member.id === currentUserId;
                  return (
                    <div
                      key={member.id}
                      className={`flex items-center gap-3 p-3 border ${
                        isCurrentUser 
                          ? "bg-sage-100 dark:bg-sage-800/50 border-sage-300 dark:border-sage-600" 
                          : "bg-stone-100 dark:bg-sage-900/50 border-sage-200 dark:border-sage-700"
                      }`}
                    >
                      <div
                        className="w-6 h-6 border border-sage-200 dark:border-sage-700 flex items-center justify-center"
                        style={{ backgroundColor: member.color || "#6b7b6b" + "20" }}
                      >
                        <div
                          className="w-2 h-2"
                          style={{ backgroundColor: member.color || "#6b7b6b" }}
                        />
                      </div>
                      <span className={`text-sm font-light ${isCurrentUser ? "text-foreground font-medium" : "text-foreground"}`}>
                        {member.name || "Anonymous"} {isCurrentUser && "(You)"}
                      </span>
                      {member.hasSubmittedToday && (
                        <CheckCircle className="w-3 h-3 text-sage-600 dark:text-sage-400" />
                      )}
                    </div>
                  );
                })}
                {group.members.length > 8 && (
                  <div className="flex items-center justify-center px-3 py-3 bg-stone-100 dark:bg-sage-900/50 border border-sage-200 dark:border-sage-700">
                    <span className="text-sm font-light text-muted-foreground">
                      +{group.members.length - 8} more
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Group Code */}
          <div className="pt-2 border-t border-sage-200 dark:border-sage-700">
            <div className="flex items-center justify-between">
              <span className="text-xs font-light text-muted-foreground uppercase tracking-wider">
                Group Code
              </span>
              <code className="text-sm font-mono text-foreground tracking-wider">
                {group.code}
              </code>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
