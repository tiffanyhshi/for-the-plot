"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { GroupCard } from "./group-card";
import { Users, Plus, Hash } from "lucide-react";

interface Group {
  id: string;
  name: string;
  code: string;
  memberCount?: number;
  submissionCount?: number;
  hasSubmittedToday?: boolean;
  members?: Array<{
    id: string;
    name?: string | null;
    color?: string | null;
    hasSubmittedToday?: boolean;
  }>;
}

interface GroupsSectionProps {
  groups?: Group[];
  hasSubmittedToday?: boolean;
  groupCode: string;
  groupName: string;
  isJoining?: boolean;
  isCreating?: boolean;
  currentUserId?: string;
  onGroupCodeChange: (code: string) => void;
  onGroupNameChange: (name: string) => void;
  onJoinGroup: () => void;
  onCreateGroup: () => void;
  onShareGroupLink: (code: string) => void;
}

export function GroupsSection({
  groups = [],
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
  const [activeTab, setActiveTab] = useState<"join" | "create">("join");

  return (
    <div className="space-y-12 animate-slide-in">
      {/* Header */}
      <div className="text-center space-y-4">
        <h3 className="font-serif text-2xl md:text-3xl text-foreground">
          Groups
        </h3>
        <p className="text-muted-foreground font-light leading-relaxed max-w-2xl mx-auto">
          Join friends in groups to compare your daily alignments and build shared streaks.
        </p>
      </div>

      {/* Existing Groups */}
      {groups.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-sage-600 dark:text-sage-400" />
            <h4 className="font-serif text-xl text-foreground">
              Your Groups
            </h4>
          </div>
          
          <div className="grid gap-6 md:gap-8">
            {groups.map((group) => (
              <GroupCard
                key={group.id}
                group={group}
                hasSubmittedToday={hasSubmittedToday}
                currentUserId={currentUserId}
                onShareGroupLink={onShareGroupLink}
              />
            ))}
          </div>
        </div>
      )}

      {/* Join or Create Group */}
      <Card>
        <CardContent className="p-8 md:p-10">
          <div className="space-y-8">
            {/* Tab Navigation */}
            <div className="flex items-center justify-center">
              <div className="bg-stone-100 dark:bg-sage-900 border border-sage-200 dark:border-sage-700 p-1 flex">
                <button
                  onClick={() => setActiveTab("join")}
                  className={`px-6 py-3 text-sm font-light transition-all duration-200 ease-cinematic ${
                    activeTab === "join"
                      ? "bg-stone-50 dark:bg-sage-950 text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Hash className="w-4 h-4 mr-2 inline" />
                  Join Group
                </button>
                <button
                  onClick={() => setActiveTab("create")}
                  className={`px-6 py-3 text-sm font-light transition-all duration-200 ease-cinematic ${
                    activeTab === "create"
                      ? "bg-stone-50 dark:bg-sage-950 text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Plus className="w-4 h-4 mr-2 inline" />
                  Create Group
                </button>
              </div>
            </div>

            {/* Join Group Form */}
            {activeTab === "join" && (
              <div className="space-y-6 max-w-md mx-auto">
                <div className="text-center space-y-2">
                  <h4 className="font-serif text-lg text-foreground">
                    Join an Existing Group
                  </h4>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed">
                    Enter the group code shared by a friend
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-light text-muted-foreground mb-3">
                      Group Code
                    </label>
                    <Input
                      placeholder="Enter group code"
                      value={groupCode}
                      onChange={(e) => onGroupCodeChange(e.target.value.toUpperCase())}
                      className="text-center font-mono tracking-wider"
                      maxLength={8}
                    />
                  </div>

                  <Button
                    variant="primary"
                    onClick={onJoinGroup}
                    disabled={!groupCode.trim() || isJoining}
                    className="w-full"
                  >
                    {isJoining ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent animate-spin mr-2" />
                        Joining...
                      </>
                    ) : (
                      <>
                        <Hash className="w-4 h-4 mr-2" />
                        Join Group
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Create Group Form */}
            {activeTab === "create" && (
              <div className="space-y-6 max-w-md mx-auto">
                <div className="text-center space-y-2">
                  <h4 className="font-serif text-lg text-foreground">
                    Create a New Group
                  </h4>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed">
                    Start a group and invite friends to join
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-light text-muted-foreground mb-3">
                      Group Name
                    </label>
                    <Input
                      placeholder="Enter group name"
                      value={groupName}
                      onChange={(e) => onGroupNameChange(e.target.value)}
                      maxLength={50}
                    />
                  </div>

                  <Button
                    variant="primary"
                    onClick={onCreateGroup}
                    disabled={!groupName.trim() || isCreating}
                    className="w-full"
                  >
                    {isCreating ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent animate-spin mr-2" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Create Group
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
