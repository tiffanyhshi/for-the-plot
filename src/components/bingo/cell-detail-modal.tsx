"use client";

import { useState, useEffect, useRef } from "react";
import { X, Save, Loader2, Upload, Trash2, CheckCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingProgressImage, setIsAddingProgressImage] = useState(false);
  const progressFileInputRef = useRef<HTMLInputElement>(null);

  // Update local state when cell changes
  useEffect(() => {
    if (cell) {
      setLabel(cell.label || "");
      setDescription(cell.description || "");
    }
  }, [cell]);

  // Count words (split by space or hyphen)
  const words = label.trim().split(/[\s-]+/).filter(w => w);
  const wordCount = words.length;
  const isWithinLimit = wordCount <= 3;

  const handleSave = async () => {
    if (!cell) return;

    setIsSaving(true);
    try {
      const updates: {
        label?: string;
        description?: string;
      } = {};

      if (label !== cell.label) {
        updates.label = label;
      }
      if (description !== cell.description) {
        updates.description = description || "";
      }

      await onSave(updates);
      toast.success("Saved!");
      onClose();
    } catch (error) {
      console.error("Error saving cell:", error);
      toast.error("Failed to save");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleCompletion = async () => {
    if (!cell) return;

    setIsSaving(true);
    try {
      const newCompletedAt = cell.completedAt ? null : new Date().toISOString();
      
      await onSave({ completedAt: newCompletedAt });
      
      // If marking as complete, show celebration
      if (newCompletedAt) {
        onShowCelebration();
      } else {
        toast.success("Unmarked as complete");
      }
    } catch (error) {
      console.error("Error toggling completion:", error);
      toast.error("Failed to update");
    } finally {
      setIsSaving(false);
    }
  };

  const handleProgressImageUpload = async (file: File) => {
    if (!cell) return;
    
    if (!file.type.startsWith('image/')) {
      toast.error("Please upload an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }

    setIsAddingProgressImage(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const dataUrl = reader.result as string;

        await onCreateCellImage(cell.id, { url: dataUrl });
        toast.success("Progress photo added!");
        setIsAddingProgressImage(false);
      };

      reader.onerror = () => {
        toast.error("Failed to read file");
        setIsAddingProgressImage(false);
      };

      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error uploading progress image:", error);
      toast.error("Failed to upload");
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
      toast.success("Photo deleted");
    } catch (error) {
      console.error("Error deleting progress image:", error);
      toast.error("Failed to delete");
    }
  };

  const labelCharsRemaining = 24 - label.length;
  const descCharsRemaining = 280 - description.length;

  if (!cell) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="sm:max-w-2xl bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal max-h-[90vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>
            <div className="text-3xl font-black text-ink tracking-tight uppercase">
              ✨ edit goal
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* Completion Toggle Button */}
          <div>
            <Button
              onClick={handleToggleCompletion}
              disabled={isSaving}
              className={`w-full py-6 text-lg font-black uppercase rounded-full border-[3px] border-ink transition-all ${
                cell.completedAt
                  ? 'bg-paper hover:bg-paper/80'
                  : 'hover:brightness-110 text-paper'
              }`}
              style={{
                backgroundColor: cell.completedAt ? '#F4F0E6' : '#E54B01',
                color: cell.completedAt ? '#E54B01' : '#F4F0E6'
              }}
            >
              {cell.completedAt ? (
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

          {/* Label */}
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase">
              Goal Text
            </label>
            <Input
              value={label}
              onChange={(e) => {
                if (e.target.value.length <= 30) {
                  setLabel(e.target.value);
                }
              }}
              placeholder="e.g., 'Travel more', 'Read 20 books'"
              maxLength={30}
              className={`font-black text-lg border-[3px] rounded-[18px] py-6 uppercase ${
                !isWithinLimit ? "border-[#E54B01]" : "border-[#BC94AF]"
              } focus:border-[#F4B83F] bg-white`}
            />
            <div className="flex justify-between items-end mt-2">
              <p className="text-xs font-bold lowercase text-ink/60">
                short + sweet. three words or less hits different.
              </p>
              <p className={`text-xs font-black uppercase whitespace-nowrap ml-4 ${!isWithinLimit ? "text-[#E54B01]" : "text-ink/60"}`}>
                {isWithinLimit ? `${wordCount}/3 words` : `${wordCount} words (try 3 max)`}
              </p>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase">
              Details (optional)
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
              className={`w-full rounded-[18px] border-[3px] px-5 py-4 text-base resize-none font-bold text-ink lowercase ${
                descCharsRemaining < 20 ? "border-[#E54B01]" : "border-[#BC94AF]"
              } focus:outline-none focus:border-[#F4B83F] bg-white`}
            />
            <p className={`text-xs mt-2 text-right font-black uppercase ${descCharsRemaining < 20 ? "text-[#E54B01]" : "text-ink/60"}`}>
              {descCharsRemaining} left
            </p>
          </div>

          {/* Progress Photos Section */}
          <div>
            <div className="mb-3">
              <label className="block text-xs font-black text-ink tracking-widest uppercase">
                Progress Photos
              </label>
              <p className="text-xs font-bold lowercase text-ink/60 mt-1">
                receipts welcome. add pics, screenshots, anything.
              </p>
            </div>

            {/* Progress Images Grid */}
            {cell.progressImages && cell.progressImages.length > 0 && (
              <div className="grid grid-cols-3 gap-3 mb-3">
                {cell.progressImages.map((img) => (
                  <div key={img.id} className="relative group aspect-square">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.alt || "Progress photo"}
                      className="w-full h-full object-cover rounded-[12px] border-[2px] border-ink"
                    />
                    <button
                      onClick={() => handleDeleteProgressImage(img.id)}
                      className="absolute top-1 right-1 text-paper p-2 rounded-full opacity-0 group-hover:opacity-100 transition border-[2px] border-ink"
                      style={{ backgroundColor: '#E54B01' }}
                    >
                      <Trash2 className="w-3 h-3" strokeWidth={3} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add Progress Image Button */}
            <Button
              onClick={() => progressFileInputRef.current?.click()}
              disabled={isAddingProgressImage}
              className="w-full border-[3px] border-dashed bg-transparent text-ink font-black uppercase rounded-[18px] py-6"
              style={{
                borderColor: '#BC94AF'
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

          {/* Actions */}
          <div className="flex gap-4 justify-end pt-4 border-t-2 border-ink/10">
            <Button 
              variant="outline" 
              onClick={onClose} 
              disabled={isSaving}
              className="border-[3px] border-ink rounded-full font-bold text-base uppercase px-6 py-5 hover:bg-paper/80"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="text-paper font-black text-base uppercase px-8 py-5 rounded-full border-[3px] border-ink shadow-folk-cell"
              style={{
                backgroundColor: '#E54B01'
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
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

