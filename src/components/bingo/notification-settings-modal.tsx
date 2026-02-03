"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export interface NotificationPreferences {
  goalCompleted: boolean;
  friendRequest: boolean;
  friendAccepted: boolean;
  boardEdited: boolean;
  likesAndComments: boolean;
  mentions: boolean;
}

const DEFAULT_PREFERENCES: NotificationPreferences = {
  goalCompleted: true,
  friendRequest: true,
  friendAccepted: true,
  boardEdited: true,
  likesAndComments: true,
  mentions: true,
};

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationSettingsModal({ isOpen, onClose }: NotificationSettingsModalProps) {
  const [preferences, setPreferences] = useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load current preferences when modal opens
  useEffect(() => {
    if (isOpen) {
      loadPreferences();
    }
  }, [isOpen]);

  const loadPreferences = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/v1/notifications/preferences");
      if (response.ok) {
        const data = await response.json();
        if (data.preferences) {
          setPreferences({ ...DEFAULT_PREFERENCES, ...data.preferences });
        }
      }
    } catch (error) {
      console.error("Error loading notification preferences:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = (key: keyof NotificationPreferences) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await fetch("/api/v1/notifications/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences }),
      });

      if (response.ok) {
        toast.success("Notification settings saved!");
        onClose();
      } else {
        toast.error("Failed to save settings");
      }
    } catch (error) {
      console.error("Error saving notification preferences:", error);
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const renderToggle = (key: keyof NotificationPreferences, label: string, description: string) => (
    <div className="flex items-center justify-between p-4 bg-paper rounded-[18px] border-[3px] border-ink">
      <div className="flex-1 pr-4">
        <p className="text-sm font-black uppercase text-ink tracking-wide">{label}</p>
        <p className="text-xs font-bold lowercase text-ink/60 mt-1">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => handleToggle(key)}
        disabled={isLoading}
        className={`relative w-14 h-8 rounded-full border-[3px] border-ink transition-colors ${
          preferences[key] ? "bg-[#E54B01]" : "bg-[#C0BFCD]"
        }`}
      >
        <div
          className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-paper border-[2px] border-ink transition-transform ${
            preferences[key] ? "translate-x-6" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-black uppercase text-ink">notification settings</span>
              <button onClick={onClose} className="text-ink hover:scale-110 transition-transform">
                <X className="w-6 h-6" strokeWidth={3} />
              </button>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <p className="text-sm font-bold lowercase text-ink/70 mb-4">
            choose which notifications you want to receive
          </p>

          {renderToggle(
            "goalCompleted",
            "Friend Completes Goal",
            "when a friend marks something as done",
          )}

          {renderToggle(
            "friendRequest",
            "Friend Requests",
            "when someone sends you a friend request",
          )}

          {renderToggle("friendAccepted", "New Friend", "when someone accepts your friend request")}

          {renderToggle("boardEdited", "Board Updates", "when a friend adds or edits their goals")}

          {renderToggle(
            "likesAndComments",
            "Reactions & Comments",
            "when someone reacts to or comments on your posts",
          )}

          {renderToggle("mentions", "@Mentions", "when someone mentions you in a comment")}

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={onClose}
              disabled={isSaving}
              variant="outline"
              className="flex-1 border-[3px] border-ink rounded-full font-bold text-base uppercase px-6 py-5"
            >
              cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving || isLoading}
              className="flex-1 text-paper font-black text-base uppercase px-8 py-5 rounded-full border-[3px] border-ink shadow-folk-cell"
              style={{
                backgroundColor: isSaving ? "#BC94AF" : "#E54B01",
              }}
            >
              {isSaving ? "saving..." : "save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
