"use client";

import { useState } from "react";
import { X, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/hooks/use-auth";
import { toast } from "sonner";

interface SetUsernameModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SetUsernameModal({
  isOpen,
  onClose,
}: SetUsernameModalProps) {
  const { user, updateProfile } = useAuth();
  const [username, setUsername] = useState(user?.username || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim()) {
      toast.error("Enter a username");
      return;
    }

    // Validate format
    if (!/^[a-z][a-z0-9_]*$/.test(username)) {
      toast.error("Username must start with a letter and contain only lowercase letters, numbers, and underscores");
      return;
    }

    if (username.length < 3 || username.length > 20) {
      toast.error("Username must be 3-20 characters");
      return;
    }

    setIsSubmitting(true);
    try {
      await updateProfile({ username: username.trim() });
      toast.success("Username set!");
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to set username";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-black uppercase text-ink">
                choose a username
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

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase">
              Your Username
            </label>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              placeholder="username"
              className="font-black text-lg border-[3px] border-[#BC94AF] rounded-[18px] py-6 lowercase focus:border-[#F4B83F] bg-white"
              autoFocus
            />
            <p className="text-xs font-bold lowercase text-ink/60 mt-2">
              3-20 characters. starts with a letter. lowercase, numbers, underscores only.
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="flex-1 border-[3px] border-ink rounded-full font-bold text-base uppercase px-6 py-5"
            >
              cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !username.trim()}
              className="flex-1 text-paper font-black text-base uppercase px-8 py-5 rounded-full border-[3px] border-ink shadow-folk-cell"
              style={{
                backgroundColor: isSubmitting ? "#BC94AF" : "#E54B01",
              }}
            >
              <Check className="w-4 h-4 mr-2" strokeWidth={3} />
              {isSubmitting ? "saving..." : "set username"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

