"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { GroupCard } from "@/components/group-card";
import { Users, Plus, RefreshCw, CheckCircle } from "lucide-react";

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

interface GroupsSectionProps {
  groups?: Group[];
  hasSubmittedToday: boolean;
  groupCode: string;
  groupName: string;
  isJoining: boolean;
  isCreating: boolean;
  currentUserId?: string;
  onGroupCodeChange: (code: string) => void;
  onGroupNameChange: (name: string) => void;
  onJoinGroup: () => void;
  onCreateGroup: () => void;
  onShareGroupLink: (code: string) => void;
}

export function GroupsSection({
  groups,
  hasSubmittedToday,
  groupCode,
  groupName,
  isJoining,
  isCreating,
  currentUserId,
  onGroupCodeChange,
  onGroupNameChange,
  onJoinGroup,
  onCreateGroup,
  onShareGroupLink,
}: GroupsSectionProps) {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
        Your Groups
      </h2>

      {/* All Groups */}
      {groups && groups.length > 0 ? (
        <div className="space-y-4">
          {groups.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              hasSubmittedToday={hasSubmittedToday}
              shareGroupLink={onShareGroupLink}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      ) : (
        <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg">
          <CardContent className="py-12 text-center">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-700 rounded-xl flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6 text-slate-600 dark:text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
              No Groups Yet
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Join an existing group or create a new one to start tracking
              alignments with friends.
            </p>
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
              onChange={(e) => onGroupCodeChange(e.target.value.toUpperCase())}
              maxLength={6}
              className="text-center font-mono"
            />
            <div className="flex gap-2">
              <Button
                onClick={onJoinGroup}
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
                onChange={(e) => onGroupNameChange(e.target.value)}
                maxLength={50}
                className="text-center font-mono"
              />
              <div className="flex gap-2">
                <Button
                  onClick={onCreateGroup}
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
  );
}
