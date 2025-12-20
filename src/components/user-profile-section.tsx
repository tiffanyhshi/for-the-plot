"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Edit3, Save, X, CheckCircle, User, Calendar } from "lucide-react";

interface UserProfile {
  name?: string | null;
  color?: string | null;
}

interface UserProfileSectionProps {
  userProfile?: UserProfile | null;
  sessionUserName?: string;
  sessionUserEmail?: string;
  selectedColor: string;
  todaysSubmissionHasSubmitted?: boolean;
  isEditingProfile: boolean;
  editName: string;
  editColor: string;
  isUpdatingProfile: boolean;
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
  const displayName = userProfile?.name || sessionUserName || "Anonymous";

  return (
    <Card className="animate-slide-in">
      <CardContent className="p-8 md:p-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          {/* User Info */}
          <div className="flex items-center gap-6">
            {/* Avatar */}
            <div 
              className="w-16 h-16 md:w-20 md:h-20 border-2 border-sage-200 dark:border-sage-700 flex items-center justify-center shadow-sm"
              style={{ backgroundColor: selectedColor + "20" }}
            >
              <User className="w-8 h-8 md:w-10 md:h-10" style={{ color: selectedColor }} />
            </div>

            {/* Profile Details */}
            <div className="space-y-2">
              {isEditingProfile ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-light text-muted-foreground mb-2">
                      Display Name
                    </label>
                    <Input
                      value={editName}
                      onChange={(e) => onEditNameChange(e.target.value)}
                      placeholder="Enter your name"
                      className="max-w-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-light text-muted-foreground mb-3">
                      Profile Color
                    </label>
                    <div className="flex gap-2 flex-wrap max-w-xs">
                      {colors.map((color) => (
                        <button
                          key={color}
                          onClick={() => onEditColorChange(color)}
                          className="w-8 h-8 border-2 transition-all duration-200 ease-cinematic hover:scale-105"
                          style={{
                            backgroundColor: color,
                            borderColor: editColor === color ? "#000" : "transparent",
                          }}
                          aria-label={`Select color ${color}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <h2 className="font-serif text-2xl md:text-3xl text-foreground">
                    {displayName}
                  </h2>
                  {sessionUserEmail && (
                    <p className="text-sm text-muted-foreground font-light tracking-wide">
                      {sessionUserEmail}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Status & Actions */}
          <div className="flex flex-col md:items-end gap-4">
            {/* Today's Status */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-light text-muted-foreground">
                  Today
                </span>
              </div>
              {todaysSubmissionHasSubmitted ? (
                <div className="flex items-center gap-2 px-3 py-1 bg-sage-100 dark:bg-sage-800/50 border border-sage-200 dark:border-sage-700">
                  <CheckCircle className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                  <span className="text-sm font-light text-sage-700 dark:text-sage-300">
                    Plotted
                  </span>
                </div>
              ) : (
                <div className="px-3 py-1 bg-stone-100 dark:bg-sage-900 border border-sage-200 dark:border-sage-700">
                  <span className="text-sm font-light text-muted-foreground">
                    Not plotted
                  </span>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            {isUnauthenticated ? (
              <Button variant="primary" onClick={onShowSignInModal}>
                Sign In to Continue
              </Button>
            ) : isEditingProfile ? (
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onCancelEdit}
                  disabled={isUpdatingProfile}
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={onSaveProfile}
                  disabled={isUpdatingProfile}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {isUpdatingProfile ? "Saving..." : "Save"}
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={onEditProfileClick}
              >
                <Edit3 className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
