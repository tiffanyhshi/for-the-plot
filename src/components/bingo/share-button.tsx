"use client";

import { useState } from "react";
import { toPng } from "html-to-image";
import { Share2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface ShareButtonProps {
  cardTitle: string;
  cardRef: React.RefObject<HTMLDivElement>;
}

export function ShareButton({ cardTitle, cardRef }: ShareButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleShare = async () => {
    if (!cardRef.current) return;

    setIsExporting(true);
    try {
      // Generate PNG from the card element
      const dataUrl = await toPng(cardRef.current, {
        quality: 1,
        pixelRatio: 2,
        cacheBust: true,
      });

      // Convert data URL to blob
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const file = new File([blob], `${cardTitle.toLowerCase().replace(/\s+/g, "-")}-bingo.png`, {
        type: "image/png",
      });

      // Try to use Web Share API if available
      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: cardTitle,
          text: "Check out my 2026 bingo card!",
        });
        toast.success("Shared!");
      } else {
        // Fallback: Copy link to clipboard
        const currentUrl = window.location.origin + window.location.pathname;
        await navigator.clipboard.writeText(currentUrl);
        toast.success("Link copied to clipboard!");
      }
    } catch (error) {
      // Only show error if it's not a user cancellation
      const isAbortError = error instanceof Error && error.name === "AbortError";
      if (!isAbortError) {
        console.error("Error sharing card:", error);
        toast.error("Failed to share");
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      onClick={handleShare}
      disabled={isExporting}
      size="lg"
      className="text-paper font-black text-base sm:text-lg md:text-xl uppercase tracking-wide px-8 sm:px-12 py-5 sm:py-7 rounded-full 
                 border-[3px] border-ink hover:scale-105
                 transition-all duration-150 
                 active:scale-95 active:translate-y-[2px] shadow-folk-button"
      style={{ backgroundColor: '#E54B01' }}
    >
      {isExporting ? (
        <>
          <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3 animate-spin" strokeWidth={3} />
          <span className="hidden sm:inline">creating...</span>
          <span className="sm:hidden">...</span>
        </>
      ) : (
        <>
          <Share2 className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3" strokeWidth={3} />
          send to the group chat
        </>
      )}
    </Button>
  );
}

