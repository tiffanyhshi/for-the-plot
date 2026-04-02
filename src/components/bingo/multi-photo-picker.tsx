"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, X, GripVertical, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface SelectedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

interface MultiPhotoPickerProps {
  maxPhotos?: number;
  onPhotosSelected: (photos: SelectedPhoto[]) => void;
  selectedPhotos: SelectedPhoto[];
  disabled?: boolean;
}

export function MultiPhotoPicker({
  maxPhotos = 10,
  onPhotosSelected,
  selectedPhotos,
  disabled = false,
}: MultiPhotoPickerProps) {
  const [isLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Generate unique ID for photos
  const generateId = () => `photo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Handle file input (works on web AND iOS/Android via native file picker)
  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;

      const files = event.target.files;
      if (!files || files.length === 0) return;

      const remainingSlots = maxPhotos - selectedPhotos.length;
      if (remainingSlots <= 0) {
        toast.error(`Maximum ${maxPhotos} photos allowed`);
        return;
      }

      const filesToAdd = Array.from(files).slice(0, remainingSlots);

      const newPhotos: SelectedPhoto[] = filesToAdd.map((file) => ({
        id: generateId(),
        file,
        previewUrl: URL.createObjectURL(file),
      }));

      onPhotosSelected([...selectedPhotos, ...newPhotos]);

      // Reset input so same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [disabled, maxPhotos, selectedPhotos, onPhotosSelected],
  );

  // Remove a photo
  const handleRemove = useCallback(
    (id: string) => {
      const photo = selectedPhotos.find((p) => p.id === id);
      if (photo && photo.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photo.previewUrl);
      }
      onPhotosSelected(selectedPhotos.filter((p) => p.id !== id));
    },
    [selectedPhotos, onPhotosSelected],
  );

  // Drag and drop reordering
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newPhotos = [...selectedPhotos];
    const [draggedPhoto] = newPhotos.splice(draggedIndex, 1);
    newPhotos.splice(index, 0, draggedPhoto);
    onPhotosSelected(newPhotos);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleSelectClick = () => {
    fileInputRef.current?.click();
  };

  const canAddMore = selectedPhotos.length < maxPhotos;

  return (
    <div className="space-y-4">
      {/* Photo Grid */}
      {selectedPhotos.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {selectedPhotos.map((photo, index) => (
            <div
              key={photo.id}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={handleDragEnd}
              className={`relative aspect-square rounded-[12px] border-[3px] border-ink overflow-hidden group cursor-move ${
                draggedIndex === index ? "opacity-50" : ""
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.previewUrl}
                alt={`Selected photo ${index + 1}`}
                className="w-full h-full object-cover"
              />

              {/* Drag handle */}
              <div className="absolute top-1 left-1 bg-paper/80 rounded p-1 opacity-0 group-hover:opacity-100 transition">
                <GripVertical className="w-4 h-4 text-ink" strokeWidth={2} />
              </div>

              {/* Remove button */}
              <button
                onClick={() => handleRemove(photo.id)}
                className="absolute top-1 right-1 bg-[#E54B01] text-paper rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition border-2 border-ink"
              >
                <X className="w-3 h-3" strokeWidth={3} />
              </button>

              {/* Order number */}
              <div className="absolute bottom-1 left-1 bg-ink text-paper text-xs font-black px-2 py-0.5 rounded-full">
                {index + 1}
              </div>
            </div>
          ))}

          {/* Add more button (inline) */}
          {canAddMore && (
            <button
              onClick={handleSelectClick}
              disabled={isLoading || disabled}
              className="aspect-square rounded-[12px] border-[3px] border-dashed border-[#BC94AF] flex flex-col items-center justify-center gap-1 hover:border-[#E54B01] transition-colors disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-6 h-6 text-ink/60 animate-spin" strokeWidth={2} />
              ) : (
                <>
                  <Upload className="w-6 h-6 text-ink/60" strokeWidth={2} />
                  <span className="text-xs font-bold text-ink/60">add</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Empty state / Initial add button */}
      {selectedPhotos.length === 0 && (
        <Button
          onClick={handleSelectClick}
          disabled={isLoading || disabled}
          variant="outline"
          className="w-full border-[3px] border-dashed bg-transparent text-ink font-black uppercase rounded-[18px] py-8"
          style={{ borderColor: "#BC94AF" }}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" strokeWidth={3} />
              loading...
            </>
          ) : (
            <>
              <Upload className="w-5 h-5 mr-2" strokeWidth={3} />
              select photos (up to {maxPhotos})
            </>
          )}
        </Button>
      )}

      {/* Hidden file input - works on iOS via native picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Photo count */}
      {selectedPhotos.length > 0 && (
        <p className="text-xs font-bold text-ink/60 text-center">
          {selectedPhotos.length} / {maxPhotos} photos · drag to reorder
        </p>
      )}
    </div>
  );
}

export type { SelectedPhoto };
