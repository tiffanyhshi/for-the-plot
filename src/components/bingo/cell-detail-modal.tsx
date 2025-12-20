"use client";

import { useState, useEffect } from "react";
import { X, Save, Image as ImageIcon, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BingoCell } from "@/lib/hooks/use-bingo";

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
  const [imageUrl, setImageUrl] = useState("");
  const [currentImage, setCurrentImage] = useState<{
    id: string;
    url: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isAddingImage, setIsAddingImage] = useState(false);

  // Update local state when cell changes
  useEffect(() => {
    if (cell) {
      setLabel(cell.label || "");
      setDescription(cell.description || "");
      setCurrentImage(
        cell.image ? { id: cell.image.id, url: cell.image.url } : null,
      );
      setImageUrl("");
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

  const handleAddImage = async () => {
    if (!imageUrl.trim() || !cell) return;

    setIsAddingImage(true);
    try {
      // Create image record
      const result = await onCreateImage(imageUrl);

      // Update cell with new image
      await onSave({ imageId: result.image.id });

      setCurrentImage({ id: result.image.id, url: result.image.url });
      setImageUrl("");
    } catch (error) {
      console.error("Error adding image:", error);
    } finally {
      setIsAddingImage(false);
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
      <DialogContent className="sm:max-w-lg bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 border-2 border-purple-200 dark:border-purple-800">
        <DialogHeader>
          <DialogTitle>
            <div className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              Edit Goal
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Label */}
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
              Goal Text
            </label>
            <Input
              value={label}
              onChange={(e) => {
                if (e.target.value.length <= 24) {
                  setLabel(e.target.value);
                }
              }}
              placeholder="Add goal..."
              className={`font-medium text-lg ${labelCharsRemaining < 5 ? "border-orange-400" : ""}`}
            />
            <p
              className={`text-xs mt-1 text-right ${labelCharsRemaining < 5 ? "text-orange-600 font-bold" : "text-gray-500"}`}
            >
              {labelCharsRemaining} characters left
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => {
                if (e.target.value.length <= 280) {
                  setDescription(e.target.value);
                }
              }}
              placeholder="Add more details about this goal..."
              rows={4}
              className={`w-full rounded-xl border px-4 py-3 text-sm resize-none ${descCharsRemaining < 20 ? "border-orange-400" : "border-gray-300"} focus:outline-none focus:ring-2 focus:ring-purple-500`}
            />
            <p
              className={`text-xs mt-1 text-right ${descCharsRemaining < 20 ? "text-orange-600 font-bold" : "text-gray-500"}`}
            >
              {descCharsRemaining} characters left
            </p>
          </div>

          {/* Image */}
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">
              Image (optional)
            </label>

            {currentImage ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentImage.url}
                  alt="Goal"
                  className="w-full h-48 object-cover rounded-xl border-2 border-purple-200"
                />
                <button
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Paste image URL..."
                  className="flex-1"
                />
                <Button
                  onClick={handleAddImage}
                  disabled={!imageUrl.trim() || isAddingImage}
                  size="icon"
                  className="bg-purple-500 hover:bg-purple-600"
                >
                  {isAddingImage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImageIcon className="w-4 h-4" />
                  )}
                </Button>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4">
            <Button variant="outline" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

