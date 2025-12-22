"use client";

import { useState, useRef } from "react";
import { X, Upload, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUsername: string;
  currentImage: string | null;
  onSave: (username: string, imageUrl: string | null) => Promise<void>;
}

export function EditProfileModal({
  isOpen,
  onClose,
  currentUsername,
  currentImage,
  onSave,
}: EditProfileModalProps) {
  const [username, setUsername] = useState(currentUsername);
  const [imagePreview, setImagePreview] = useState<string | null>(currentImage);
  const [imageData, setImageData] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setImagePreview(base64String);
      setImageData(base64String);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!username.trim()) {
      toast.error("Username is required");
      return;
    }

    // Validate username format
    if (!/^[a-z][a-z0-9_]*$/.test(username)) {
      toast.error("Username must start with a letter and contain only lowercase letters, numbers, and underscores");
      return;
    }

    if (username.length < 3 || username.length > 20) {
      toast.error("Username must be 3-20 characters");
      return;
    }

    setIsSaving(true);
    try {
      await onSave(username, imageData || imagePreview);
      toast.success("Profile updated!");
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update profile";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-black uppercase text-ink">
                edit profile
              </span>
              <button
                onClick={onClose}
                className="text-ink hover:scale-110 transition-transform"
              >
                <X className="w-6 h-6" strokeWidth={3} />
              </button>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Profile Photo */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-24 h-24 bg-[#BC94AF] border-[3px] border-ink rounded-full flex items-center justify-center overflow-hidden">
                {imagePreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imagePreview}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-12 h-12 text-paper" strokeWidth={3} />
                )}
              </div>
            </div>
            <Button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              className="border-[3px] border-ink rounded-[18px] font-bold uppercase text-sm"
            >
              <Upload className="w-4 h-4 mr-2" strokeWidth={3} />
              change photo
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
          </div>

          {/* Username */}
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase">
              Username
            </label>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              placeholder="username"
              className="font-black text-lg border-[3px] border-[#BC94AF] rounded-[18px] py-6 lowercase focus:border-[#F4B83F] bg-white"
            />
            <p className="text-xs font-bold lowercase text-ink/60 mt-2">
              3-20 characters. starts with a letter. lowercase, numbers, underscores only.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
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
              disabled={isSaving}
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

