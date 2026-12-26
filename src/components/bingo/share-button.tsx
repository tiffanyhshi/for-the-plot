"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface ShareButtonProps {
  username: string | null;
  year?: number;
}

export function ShareButton({ username, year }: ShareButtonProps) {
  const handleShare = async () => {
    if (!username) {
      toast.error("Set a username first to share your card!");
      return;
    }

    const query = year ? `?year=${year}` : "";
    const profileUrl = `${window.location.origin}/bingo/${username}${query}`;

    try {
      await navigator.clipboard.writeText(profileUrl);
      toast.success("Link copied to clipboard!");
    } catch {
      // If clipboard fails, try the older execCommand method
      const textArea = document.createElement("textarea");
      textArea.value = profileUrl;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand("copy");
        textArea.remove();
        toast.success("Link copied to clipboard!");
      } catch {
        textArea.remove();
        toast.error("Failed to copy link. Please try again.");
      }
    }
  };

  return (
    <Button
      onClick={handleShare}
      size="lg"
      className="text-white font-black text-base sm:text-lg md:text-xl uppercase tracking-wide px-8 sm:px-12 py-5 sm:py-7 rounded-full 
                 border-[3px] border-ink hover:scale-105
                 transition-all duration-150 
                 active:scale-95 active:translate-y-[2px] shadow-folk-button"
      style={{ backgroundColor: "#E54B01" }}
    >
      <Share2 className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3" strokeWidth={3} />
      share your card.
    </Button>
  );
}
