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

      toast.success("Bingo card downloaded!");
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
      className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold"
    >
      {isExporting ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Exporting...
        </>
      ) : (
        <>
          <Download className="w-4 h-4 mr-2" />
          Download Card
        </>
      )}
    </Button>
  );
}

