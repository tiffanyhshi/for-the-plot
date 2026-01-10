"use client";

import { useState, useRef } from "react";
import { X, Upload, User } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUsername: string;
  currentName: string | null;
  currentImage: string | null;
  currentIsProfilePublic: boolean;
  onSave: (
    username: string,
    name: string,
    imageUrl: string | null,
    isProfilePublic: boolean,
  ) => Promise<void>;
}

export function EditProfileModal({
  isOpen,
  onClose,
  currentUsername,
  currentName,
  currentImage,
  currentIsProfilePublic,
  onSave,
}: EditProfileModalProps) {
  const [username, setUsername] = useState(currentUsername);
  const [name, setName] = useState(currentName || "");
  const [imagePreview, setImagePreview] = useState<string | null>(currentImage);
  const [imageData, setImageData] = useState<string | null>(null);
  const [isProfilePublic, setIsProfilePublic] = useState(currentIsProfilePublic);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const compressImage = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");

          // Smaller max dimensions for profile photos
          const MAX_SIZE = 400;

          const width = img.width;
          const height = img.height;

          // Make it square and crop to center
          const size = Math.min(width, height);
          const x = (width - size) / 2;
          const y = (height - size) / 2;

          canvas.width = MAX_SIZE;
          canvas.height = MAX_SIZE;

          ctx?.drawImage(img, x, y, size, size, 0, 0, MAX_SIZE, MAX_SIZE);

          // Compress to JPEG with 0.85 quality
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const newReader = new FileReader();
                newReader.readAsDataURL(blob);
                newReader.onloadend = () => resolve(newReader.result as string);
                newReader.onerror = () => reject(new Error("Failed to compress image"));
              } else {
                reject(new Error("Failed to create blob"));
              }
            },
            "image/jpeg",
            0.85,
          );
        };
        img.onerror = () => reject(new Error("Failed to load image"));
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
    });
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be smaller than 10MB");
      return;
    }

    try {
      const compressedDataUrl = await compressImage(file);
      setImagePreview(compressedDataUrl);
      setImageData(compressedDataUrl);
    } catch (error) {
      console.error("Error processing image:", error);
      toast.error("Failed to process image");
    }
  };

  const handleSave = async () => {
    if (!username.trim()) {
      toast.error("Username is required");
      return;
    }

    // Validate username format
    if (!/^[a-z][a-z0-9_]*$/.test(username)) {
      toast.error(
        "Username must start with a letter and contain only lowercase letters, numbers, and underscores",
      );
      return;
    }

    if (username.length < 3 || username.length > 20) {
      toast.error("Username must be 3-20 characters");
      return;
    }

    // Validate name if provided
    if (name.trim() && name.trim().length > 50) {
      toast.error("Name must be 50 characters or less");
      return;
    }

    setIsSaving(true);
    try {
      await onSave(username, name.trim(), imageData || imagePreview, isProfilePublic);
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
              <span className="text-2xl font-black uppercase text-ink">edit profile</span>
              <button onClick={onClose} className="text-ink hover:scale-110 transition-transform">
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
                  <img src={imagePreview} alt="Profile" className="w-full h-full object-cover" />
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

          {/* Name */}
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase">
              Display Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="your name (optional)"
              className="font-black text-lg border-[3px] border-[#BC94AF] rounded-[18px] py-6 focus:border-[#F4B83F] bg-white"
            />
            <p className="text-xs font-bold lowercase text-ink/60 mt-2">
              your real name or nickname (optional, 50 characters max)
            </p>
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

          {/* Public Profile Toggle */}
          <div className="flex items-center justify-between p-4 bg-[#F4F0E6] rounded-[18px] border-[3px] border-ink">
            <div className="flex-1">
              <p className="text-sm font-black uppercase text-ink tracking-wide">
                profile visibility
              </p>
              <p className="text-xs font-bold lowercase text-ink/60 mt-1">
                {isProfilePublic ? "friends can see your bingo card" : "your bingo card is private"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsProfilePublic(!isProfilePublic)}
              className={`relative w-14 h-8 rounded-full border-[3px] border-ink transition-colors ${
                isProfilePublic ? "bg-[#F4B83F]" : "bg-[#C0BFCD]"
              }`}
            >
              <div
                className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-paper border-[2px] border-ink transition-transform ${
                  isProfilePublic ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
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
