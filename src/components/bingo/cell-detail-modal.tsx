"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  Save,
  Loader2,
  Upload,
  Trash2,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BingoCell } from "@/lib/hooks/use-bingo";
import { toast } from "sonner";

interface CellDetailModalProps {
  cell: BingoCell | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updates: {
    label?: string;
    description?: string;
    completedAt?: string | null;
  }) => Promise<void>;
  onCreateCellImage: (cellId: string, data: { url: string; alt?: string }) => Promise<void>;
  onDeleteCellImage: (cellId: string, imageId: string) => Promise<void>;
  onShowCelebration: () => void;
}

export function CellDetailModal({
  cell,
  isOpen,
  onClose,
  onSave,
  onCreateCellImage,
  onDeleteCellImage,
  onShowCelebration,
}: CellDetailModalProps) {
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingProgressImage, setIsAddingProgressImage] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const progressFileInputRef = useRef<HTMLInputElement>(null);

  // Update local state when cell changes
  useEffect(() => {
    if (cell) {
      setLabel(cell.label || "");
      setDescription(cell.description || "");
      setIsCompleted(!!cell.completedAt);
    }
  }, [cell]);

  // Count words (split by space or hyphen)
  const words = label
    .trim()
    .split(/[\s-]+/)
    .filter((w) => w);
  const wordCount = words.length;
  const isWithinLimit = wordCount <= 3;

  const handleSave = async () => {
    if (!cell) return;

    setIsSaving(true);
    try {
      const updates: {
        label?: string;
        description?: string;
        completedAt?: string | null;
      } = {};

      if (label !== cell.label) {
        updates.label = label;
      }
      if (description !== cell.description) {
        updates.description = description || "";
      }

      // Only update completion status if it changed
      const wasCompleted = !!cell.completedAt;
      if (isCompleted !== wasCompleted) {
        updates.completedAt = isCompleted ? new Date().toISOString() : null;
      }

      try {
        await onSave(updates);

        // Don't show celebration here - already shown when toggling completion

        toast.success("saved!");
        onClose();
      } catch (error) {
        const message = error instanceof Error ? error.message : "failed to save";
        toast.error(message);
      }
    } catch (error) {
      console.error("Error saving cell:", error);
      toast.error("Failed to save");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleCompletion = () => {
    if (!cell) return;

    const newIsCompleted = !isCompleted;
    setIsCompleted(newIsCompleted);

    // Show actual celebration modal when marking as done (doesn't save to DB until user clicks Save)
    if (newIsCompleted) {
      onShowCelebration();
    }
  };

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

          // Max dimensions
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;

          let width = img.width;
          let height = img.height;

          // Calculate new dimensions
          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;

          ctx?.drawImage(img, 0, 0, width, height);

          // Compress to JPEG with 0.8 quality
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
            0.8,
          );
        };
        img.onerror = () => reject(new Error("Failed to load image"));
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
    });
  };

  const handleProgressImageUpload = async (file: File) => {
    if (!cell) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be smaller than 10MB");
      return;
    }

    setIsAddingProgressImage(true);
    try {
      // Compress the image before uploading
      const compressedDataUrl = await compressImage(file);

      await onCreateCellImage(cell.id, { url: compressedDataUrl });
      toast.success("progress photo added!");
      setIsAddingProgressImage(false);
    } catch (error) {
      console.error("Error uploading progress image:", error);
      const message = error instanceof Error ? error.message : "failed to upload";
      toast.error(message);
      setIsAddingProgressImage(false);
    }
  };

  const handleProgressFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProgressImageUpload(file);
    }
  };

  const handleDeleteProgressImage = async (imageId: string) => {
    if (!cell) return;

    try {
      await onDeleteCellImage(cell.id, imageId);
      toast.success("photo deleted");
    } catch (error) {
      console.error("Error deleting progress image:", error);
      const message = error instanceof Error ? error.message : "failed to delete";
      toast.error(message);
    }
  };

  const handleImageClick = (index: number) => {
    setSelectedImageIndex(index);
  };

  const handleCloseLightbox = () => {
    setSelectedImageIndex(null);
  };

  const handlePrevImage = () => {
    if (selectedImageIndex === null || !cell?.progressImages) return;
    setSelectedImageIndex(
      (selectedImageIndex - 1 + cell.progressImages.length) % cell.progressImages.length,
    );
  };

  const handleNextImage = () => {
    if (selectedImageIndex === null || !cell?.progressImages) return;
    setSelectedImageIndex((selectedImageIndex + 1) % cell.progressImages.length);
  };

  const descCharsRemaining = 280 - description.length;
  const isFreeSpace = cell?.index === 12;

  if (!cell) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            <div className="text-3xl font-black text-ink tracking-tight uppercase">
              {isFreeSpace ? "🎁 free space" : "✨ edit goal"}
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* Free Space Notice */}
          {isFreeSpace && (
            <div className="bg-[#FBADDD]/20 border-[3px] border-[#FBADDD] rounded-[18px] p-4 sm:p-6">
              <p className="text-base sm:text-lg font-black text-ink lowercase text-center leading-relaxed">
                this is your free space! 🎁
              </p>
              <p className="text-sm sm:text-base font-bold text-ink lowercase text-center mt-2 leading-relaxed">
                it&rsquo;s already marked as done.
              </p>
            </div>
          )}

          {/* Completion Toggle Button */}
          {!isFreeSpace && (
            <div>
              <Button
                onClick={handleToggleCompletion}
                disabled={isSaving}
                className={`w-full py-6 text-lg font-black uppercase rounded-full border-[3px] border-ink transition-all ${
                  isCompleted ? "bg-paper hover:bg-paper/80" : "hover:brightness-110 text-paper"
                }`}
                style={{
                  backgroundColor: isCompleted ? "#F4F0E6" : "#E54B01",
                  color: isCompleted ? "#E54B01" : "#F4F0E6",
                }}
              >
                {isCompleted ? (
                  <>
                    <X className="w-5 h-5 mr-2" strokeWidth={3} />
                    undo completion
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5 mr-2" strokeWidth={3} />
                    mark as done
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Label */}
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase flex items-center justify-between">
              <span>Goal Text</span>
              <span
                className="text-[10px] font-bold lowercase tracking-normal"
                style={{ color: "#BC94AF" }}
              >
                friends can see this
              </span>
            </label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g., 'Travel more', 'Read 20 books'"
              disabled={isFreeSpace}
              className={`font-black text-lg border-[3px] rounded-[18px] py-6 uppercase ${
                !isWithinLimit ? "border-[#E54B01]" : "border-[#BC94AF]"
              } focus:border-[#F4B83F] bg-white ${isFreeSpace ? "opacity-60 cursor-not-allowed" : ""}`}
            />
            {!isFreeSpace && (
              <div className="flex justify-between items-end mt-2">
                <p className="text-xs font-bold lowercase text-ink/60">
                  small words, big energy. keep it snack-sized.
                </p>
                <p
                  className={`text-xs font-black uppercase whitespace-nowrap ml-4 ${!isWithinLimit ? "text-[#E54B01]" : "text-ink/60"}`}
                >
                  {isWithinLimit ? `${wordCount}/3 words` : `${wordCount} words (try 3 max)`}
                </p>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase flex items-center justify-between">
              <span>Details {!isFreeSpace && "(optional)"}</span>
              <span
                className="text-[10px] font-bold lowercase tracking-normal"
                style={{ color: "#C0BFCD" }}
              >
                private — just for you
              </span>
            </label>
            <textarea
              value={description}
              onChange={(e) => {
                if (e.target.value.length <= 280) {
                  setDescription(e.target.value);
                }
              }}
              placeholder="tell us more about this goal"
              rows={4}
              disabled={isFreeSpace}
              className={`w-full rounded-[18px] border-[3px] px-5 py-4 text-base resize-none font-bold text-ink lowercase ${
                descCharsRemaining < 20 ? "border-[#E54B01]" : "border-[#BC94AF]"
              } focus:outline-none focus:border-[#F4B83F] bg-white ${isFreeSpace ? "opacity-60 cursor-not-allowed" : ""}`}
            />
            {!isFreeSpace && (
              <p
                className={`text-xs mt-2 text-right font-black uppercase ${descCharsRemaining < 20 ? "text-[#E54B01]" : "text-ink/60"}`}
              >
                {descCharsRemaining} left
              </p>
            )}
          </div>

          {/* Progress Photos Section */}
          {!isFreeSpace && (
            <div>
              <div className="mb-3">
                <label className="block text-xs font-black text-ink tracking-widest uppercase flex items-center justify-between">
                  <span>Progress Photos</span>
                  <span
                    className="text-[10px] font-bold lowercase tracking-normal"
                    style={{ color: "#BC94AF" }}
                  >
                    friends can see these
                  </span>
                </label>
                <p className="text-xs font-bold lowercase text-ink/60 mt-1">
                  receipts welcome. add pics, screenshots, anything.
                </p>
              </div>

              {/* Progress Images Gallery - Scrollable Grid */}
              {cell.progressImages && cell.progressImages.length > 0 && (
                <div className="mb-4">
                  <div className="relative" style={{ zIndex: 1 }}>
                    <div className="overflow-x-auto overflow-y-hidden -mx-1 px-1 pb-2">
                      <div className="flex gap-3 min-w-min">
                        {cell.progressImages.map((img, index) => (
                          <div
                            key={img.id}
                            className="relative group flex-shrink-0 w-32 h-32 cursor-pointer"
                            style={{ zIndex: 10 }}
                            onClick={() => handleImageClick(index)}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={img.url}
                              alt={img.alt || "Progress photo"}
                              className="w-full h-full object-cover rounded-[12px] border-[3px] border-ink hover:border-[#E54B01] transition-all hover:scale-105"
                            />
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteProgressImage(img.id);
                              }}
                              className="absolute top-1 right-1 text-paper p-2 rounded-full opacity-0 group-hover:opacity-100 transition border-[2px] border-ink"
                              style={{ backgroundColor: "#E54B01", zIndex: 9999 }}
                            >
                              <Trash2 className="w-3 h-3" strokeWidth={3} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs font-bold lowercase text-ink/60 text-center mt-2">
                    {cell.progressImages.length}{" "}
                    {cell.progressImages.length === 1 ? "photo" : "photos"} · click to view
                  </p>
                </div>
              )}

              {/* Add Progress Image Button */}
              <Button
                onClick={() => progressFileInputRef.current?.click()}
                disabled={isAddingProgressImage}
                className="w-full border-[3px] border-dashed bg-transparent text-ink font-black uppercase rounded-[18px] py-6"
                style={{
                  borderColor: "#BC94AF",
                }}
              >
                {isAddingProgressImage ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" strokeWidth={3} />
                    uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 mr-2" strokeWidth={3} />
                    add photo
                  </>
                )}
              </Button>
              <input
                ref={progressFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleProgressFileInputChange}
                className="hidden"
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4 justify-end pt-4 border-t-2 border-ink/10">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
              className="border-[3px] border-ink rounded-full font-bold text-base uppercase px-6 py-5 hover:bg-paper/80"
            >
              {isFreeSpace ? "Close" : "Cancel"}
            </Button>
            {!isFreeSpace && (
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="text-paper font-black text-base uppercase px-8 py-5 rounded-full border-[3px] border-ink shadow-folk-cell"
                style={{
                  backgroundColor: "#E54B01",
                }}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" strokeWidth={3} />
                    saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5 mr-2" strokeWidth={3} />
                    save
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>

      {/* Image Lightbox Modal */}
      {selectedImageIndex !== null && cell.progressImages && (
        <Dialog open={true} onOpenChange={handleCloseLightbox}>
          <DialogContent className="max-w-[95vw] w-full h-[90vh] md:h-[95vh] bg-ink border-[4px] border-paper rounded-[24px] shadow-folk-modal p-4 flex flex-col">
            <div className="relative flex-1 flex items-center justify-center">
              {/* Close button */}
              <button
                onClick={handleCloseLightbox}
                className="absolute top-2 right-2 z-50 bg-paper rounded-full p-2 md:p-3 border-[3px] border-ink hover:scale-110 transition-transform"
              >
                <X className="w-5 h-5 md:w-6 md:h-6 text-ink" strokeWidth={3} />
              </button>

              {/* Image - centered and contained */}
              <div className="w-full h-full flex items-center justify-center p-4 md:p-16">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cell.progressImages[selectedImageIndex].url}
                  alt={cell.progressImages[selectedImageIndex].alt || "Progress photo"}
                  className="max-w-full max-h-full object-contain rounded-[12px]"
                />
              </div>

              {/* Navigation arrows (only if more than 1 image) */}
              {cell.progressImages.length > 1 && (
                <>
                  <button
                    onClick={handlePrevImage}
                    className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 bg-paper rounded-full p-3 md:p-4 border-[3px] border-ink hover:scale-110 transition-transform"
                  >
                    <ChevronLeft className="w-6 h-6 md:w-8 md:h-8 text-ink" strokeWidth={3} />
                  </button>
                  <button
                    onClick={handleNextImage}
                    className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 bg-paper rounded-full p-3 md:p-4 border-[3px] border-ink hover:scale-110 transition-transform"
                  >
                    <ChevronRight className="w-6 h-6 md:w-8 md:h-8 text-ink" strokeWidth={3} />
                  </button>
                </>
              )}

              {/* Image counter */}
              <div className="absolute bottom-2 md:bottom-4 left-1/2 -translate-x-1/2 bg-paper px-4 md:px-6 py-2 md:py-3 rounded-full border-[3px] border-ink">
                <p className="text-sm md:text-base font-black text-ink uppercase">
                  {selectedImageIndex + 1} / {cell.progressImages.length}
                </p>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  );
}
