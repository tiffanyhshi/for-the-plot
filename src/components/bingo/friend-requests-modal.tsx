"use client";

import { X, User, Check, X as XIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useFriendRequests, useApproveFriendRequest, useDenyFriendRequest } from "@/lib/hooks/use-social";
import { toast } from "sonner";

interface FriendRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FriendRequestsModal({
  isOpen,
  onClose,
}: FriendRequestsModalProps) {
  const { data: friendRequestsData, isLoading } = useFriendRequests();
  const approveMutation = useApproveFriendRequest();
  const denyMutation = useDenyFriendRequest();

  const handleApprove = async (requestId: string, username: string) => {
    try {
      await approveMutation.mutateAsync(requestId);
      toast.success(`You're now friends with @${username}!`);
    } catch (error) {
      console.error("Error approving request:", error);
      toast.error("Failed to approve request");
    }
  };

  const handleDeny = async (requestId: string) => {
    try {
      await denyMutation.mutateAsync(requestId);
      toast.success("Request denied");
    } catch (error) {
      console.error("Error denying request:", error);
      toast.error("Failed to deny request");
    }
  };

  const requests = friendRequestsData?.requests || [];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-black uppercase text-ink">
                friend requests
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

        <div className="space-y-4 py-4">
          {isLoading ? (
            <p className="text-center text-ink/60 font-bold lowercase py-8">
              loading...
            </p>
          ) : requests.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-lg font-bold lowercase text-ink/70 max-w-xs mx-auto">
                no requests. you&rsquo;re either very loved already or very mysterious.
              </p>
            </div>
          ) : (
            requests.map((request) => (
              <div
                key={request.id}
                className="flex items-center gap-3 p-4 border-[3px] border-ink rounded-[18px] bg-white"
              >
                {/* Avatar */}
                <div className="w-12 h-12 bg-[#BC94AF] border-[3px] border-ink rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 shadow-folk-button">
                  {request.fromUser.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={request.fromUser.image}
                      alt={request.fromUser.username || "User"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-paper" strokeWidth={3} />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-black text-lg lowercase text-ink truncate">
                    @{request.fromUser.username}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleApprove(request.id, request.fromUser.username || "")}
                    disabled={approveMutation.isPending}
                    className="bg-[#E54B01] hover:bg-[#E54B01]/90 text-paper font-black uppercase px-4 py-2 rounded-full border-[2px] border-ink"
                  >
                    <Check className="w-4 h-4" strokeWidth={3} />
                  </Button>
                  <Button
                    onClick={() => handleDeny(request.id)}
                    disabled={denyMutation.isPending}
                    variant="outline"
                    className="border-[2px] border-ink font-black uppercase px-4 py-2 rounded-full"
                  >
                    <XIcon className="w-4 h-4" strokeWidth={3} />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

