"use client";

import { useState } from "react";
import { toPng } from "html-to-image";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface ShareButtonProps {
  cardTitle: string;
  cardRef: React.RefObject<HTMLDivElement>;
}

export function ShareButton({ cardTitle, cardRef }: ShareButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (!cardRef.current) return;

    setIsExporting(true);
    try {
      // Generate PNG from the card element
      const dataUrl = await toPng(cardRef.current, {
        quality: 1,
        pixelRatio: 2, // Higher resolution
        cacheBust: true,
      });

      // Download the image
      const link = document.createElement("a");
      link.download = `${cardTitle.toLowerCase().replace(/\s+/g, "-")}-bingo.png`;
      link.href = dataUrl;
      link.click();

      toast.success("Your bingo card is ready!");
    } catch (error) {
      console.error("Error exporting card:", error);
      toast.error("Failed to export card");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      onClick={handleExport}
      disabled={isExporting}
      size="lg"
      className="text-ink font-black text-xl uppercase tracking-wide px-12 py-7 rounded-full 
                 border-[3px] border-ink hover:scale-105
                 transition-all duration-150 
                 active:scale-95 active:translate-y-[2px] shadow-folk-button"
      style={{ backgroundColor: '#F4B83F' }}
    >
      {isExporting ? (
        <>
          <Loader2 className="w-6 h-6 mr-3 animate-spin" strokeWidth={3} />
          creating...
        </>
      ) : (
        <>
          <Download className="w-6 h-6 mr-3" strokeWidth={3} />
          download card
        </>
      )}
    </Button>
  );
}

