"use client";

import { useState, useEffect, useRef } from "react";
import { X, Save, Loader2, Upload } from "lucide-react";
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
    imageId?: string | null;
  }) => Promise<void>;
  onCreateImage: (url: string) => Promise<{ image: { id: string; url: string } }>;
}

export function CellDetailModal({
  cell,
  isOpen,
  onClose,
  onSave,
  onCreateImage,
}: CellDetailModalProps) {
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const [currentImage, setCurrentImage] = useState<{
    id: string;
    url: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingImage, setIsAddingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Update local state when cell changes
  useEffect(() => {
    if (cell) {
      setLabel(cell.label || "");
      setDescription(cell.description || "");
      setCurrentImage(
        cell.image ? { id: cell.image.id, url: cell.image.url } : null,
      );
    }
  }, [cell]);

  const handleSave = async () => {
    if (!cell) return;

    setIsSaving(true);
    try {
      const updates: {
        label?: string;
        description?: string;
        imageId?: string | null;
      } = {};

      if (label !== cell.label) {
        updates.label = label;
      }
      if (description !== cell.description) {
        updates.description = description || "";
      }

      await onSave(updates);
      onClose();
    } catch (error) {
      console.error("Error saving cell:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!cell) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error("Please upload an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }

    setIsAddingImage(true);
    try {
      // Convert to base64 or use a file reader
      const reader = new FileReader();
      reader.onloadend = async () => {
        // For now, we'll upload to a free image hosting service
        // In production, you'd want your own storage solution
        const formData = new FormData();
        formData.append('image', file);

        // Using imgur API as a temporary solution
        // You should replace this with your own image hosting
        const response = await fetch('https://api.imgur.com/3/image', {
          method: 'POST',
          headers: {
            'Authorization': 'Client-ID 4d466a84f815746', // Public demo client ID
          },
          body: formData,
        });

        if (!response.ok) {
          throw new Error('Upload failed');
        }

        const data = await response.json();
        const imageUrl = data.data.link;

        // Create image record with the uploaded URL
        const result = await onCreateImage(imageUrl);

        // Update cell with new image
        await onSave({ imageId: result.image.id });

        setCurrentImage({ id: result.image.id, url: result.image.url });
        toast.success("Image uploaded!");
      };

      reader.onerror = () => {
        throw new Error('Failed to read file');
      };

      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Error uploading image:", error);
      toast.error("Failed to upload image");
      setIsAddingImage(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleRemoveImage = async () => {
    if (!cell) return;

    setIsSaving(true);
    try {
      await onSave({ imageId: null });
      setCurrentImage(null);
    } catch (error) {
      console.error("Error removing image:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const labelCharsRemaining = 24 - label.length;
  const descCharsRemaining = 280 - description.length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="sm:max-w-lg bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal"
      >
        <DialogHeader>
          <DialogTitle>
            <div className="text-3xl font-black text-ink tracking-tight uppercase">
              ✨ edit goal
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* Label */}
          <div>
            <label className="block text-xs font-black text-ink mb-3 tracking-widest uppercase">
              Goal Text
            </label>
            <Input
              value={label}
              onChange={(e) => {
                if (e.target.value.length <= 24) {
                  setLabel(e.target.value);
                }
              }}
              placeholder="add goal"
              className={`font-black text-lg border-[3px] rounded-[18px] py-6 ${labelCharsRemaining < 5 ? "border-rust" : "border-olive"} focus:border-gold bg-white uppercase`}
            />
            <p
              className={`text-xs mt-2 text-right font-black uppercase ${labelCharsRemaining < 5 ? "text-rust" : "text-ink/60"}`}
            >
              {labelCharsRemaining} left
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-black text-ink mb-3 tracking-widest uppercase">
              Details (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => {
                if (e.target.value.length <= 280) {
                  setDescription(e.target.value);
                }
              }}
              placeholder="tell us more about this goal..."
              rows={4}
              className={`w-full rounded-[18px] border-[3px] px-5 py-4 text-base resize-none font-bold text-ink lowercase ${descCharsRemaining < 20 ? "border-rust" : "border-olive"} focus:outline-none focus:border-gold bg-white`}
            />
            <p
              className={`text-xs mt-2 text-right font-black uppercase ${descCharsRemaining < 20 ? "text-rust" : "text-ink/60"}`}
            >
              {descCharsRemaining} left
            </p>
          </div>

          {/* Image */}
          <div>
            <label className="block text-xs font-black text-ink mb-3 tracking-widest uppercase">
              Add Image (optional)
            </label>

            {currentImage ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentImage.url}
                  alt="Goal"
                  className="w-full h-56 object-cover rounded-[18px] border-[3px] border-ink shadow-folk-cell"
                />
                <button
                  onClick={handleRemoveImage}
                  className="absolute top-3 right-3 bg-rust text-paper p-3 rounded-full hover:bg-rust/90 transition border-[2px] border-ink shadow-folk-cell"
                >
                  <X className="w-5 h-5" strokeWidth={3} />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Drag and Drop Zone */}
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative border-[3px] border-dashed rounded-[18px] p-8 text-center cursor-pointer transition-all
                             ${isDragging 
                               ? 'border-gold bg-gold/10' 
                               : 'border-olive hover:border-gold hover:bg-gold/5'}`}
                >
                  {isAddingImage ? (
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="w-12 h-12 text-olive animate-spin" strokeWidth={3} />
                      <p className="text-sm font-black uppercase text-ink">uploading...</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <Upload className="w-12 h-12 text-olive" strokeWidth={3} />
                      <div>
                        <p className="text-base font-black uppercase text-ink mb-1">
                          drag & drop image here
                        </p>
                        <p className="text-xs font-bold lowercase text-ink/60">
                          or click to browse (max 5mb)
                        </p>
                      </div>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-4 justify-end pt-6">
            <Button 
              variant="outline" 
              onClick={onClose} 
              disabled={isSaving}
              className="border-[3px] border-ink rounded-full font-black text-base uppercase px-6 py-6 hover:bg-paper/80"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-rust hover:bg-rust/90
                       text-paper font-black text-base uppercase px-8 py-6 rounded-full 
                       hover:scale-105 transition-all border-[3px] border-ink shadow-folk-cell"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" strokeWidth={3} />
                  saving...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-2" strokeWidth={3} />
                  save goal
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

