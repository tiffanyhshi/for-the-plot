"use client";

import { useState } from "react";
import { X, UserPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSendFriendRequest } from "@/lib/hooks/use-social";
import { toast } from "sonner";

interface AddFriendModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddFriendModal({
  isOpen,
  onClose,
}: AddFriendModalProps) {
  const [username, setUsername] = useState("");
  const sendRequestMutation = useSendFriendRequest();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim()) {
      toast.error("Enter a username");
      return;
    }

    try {
      await sendRequestMutation.mutateAsync(username.trim());
      toast.success("Friend request sent!");
      setUsername("");
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to send request";
      toast.error(message);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-black uppercase text-ink">
                add a friend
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
              Username
            </label>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@username"
              className="font-black text-lg border-[3px] border-[#BC94AF] rounded-[18px] py-6 lowercase focus:border-[#F4B83F] bg-white"
              autoFocus
            />
            <p className="text-xs font-bold lowercase text-ink/60 mt-2">
              stalk their bingo. lovingly.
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
              disabled={sendRequestMutation.isPending || !username.trim()}
              className="flex-1 text-paper font-black text-base uppercase px-8 py-5 rounded-full border-[3px] border-ink shadow-folk-cell"
              style={{
                backgroundColor: sendRequestMutation.isPending ? "#BC94AF" : "#E54B01",
              }}
            >
              <UserPlus className="w-4 h-4 mr-2" strokeWidth={3} />
              {sendRequestMutation.isPending ? "sending..." : "send request"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

