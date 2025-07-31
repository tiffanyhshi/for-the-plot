"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Flame, Save, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { NotificationSettings } from "./notification-settings";

interface UserProfile {
  name?: string | null;
  color?: string | null;
}

interface UserProfileSectionProps {
  userProfile?: UserProfile | null;
  sessionUserName?: string | null;
  sessionUserEmail?: string | null;
  selectedColor: string;
  todaysSubmissionHasSubmitted?: boolean;
  isEditingProfile: boolean;
  editName: string;
  editColor: string;
  isUpdatingProfile?: boolean;
  isUnauthenticated: boolean;
  colors: string[];
  onEditProfileClick: () => void;
  onEditNameChange: (name: string) => void;
  onEditColorChange: (color: string) => void;
  onSaveProfile: () => void;
  onCancelEdit: () => void;
  onShowSignInModal: () => void;
}

export function UserProfileSection({
  userProfile,
  sessionUserName,
  sessionUserEmail,
  selectedColor,
  todaysSubmissionHasSubmitted,
  isEditingProfile,
  editName,
  editColor,
  isUpdatingProfile,
  isUnauthenticated,
  colors,
  onEditProfileClick,
  onEditNameChange,
  onEditColorChange,
  onSaveProfile,
  onCancelEdit,
  onShowSignInModal,
}: UserProfileSectionProps) {
  const handleEditClick = () => {
    if (isUnauthenticated) {
      onShowSignInModal();
      return;
    }
    onEditProfileClick();
  };

  return (
    <Card className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg">
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-white font-semibold text-xl shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${selectedColor}, ${selectedColor}60)`,
              }}
            >
              {userProfile?.name?.charAt(0)?.toUpperCase() ||
                sessionUserName?.charAt(0)?.toUpperCase() ||
                "U"}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {userProfile?.name || sessionUserName || "Anonymous"}
              </h2>
              <p className="text-slate-600 dark:text-slate-400">
                {sessionUserEmail}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex items-center gap-1">
                  <Flame className="w-4 h-4 text-orange-500" />
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    {todaysSubmissionHasSubmitted ? "1 day" : "0 days"} streak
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
            onClick={handleEditClick}
            className="text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 w-full md:w-auto"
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
                onChange={(e) => onEditNameChange(e.target.value)}
                placeholder="Enter your display name"
                className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                Your Color
              </label>
              <div className="flex gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => onEditColorChange(color)}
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
            <NotificationSettings />
            <div className="flex gap-3 pt-2">
              <Button
                onClick={onSaveProfile}
                disabled={isUpdatingProfile}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
              >
                {isUpdatingProfile ? (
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
                onClick={onCancelEdit}
                className="border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
              >
                Cancel
              </Button>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
