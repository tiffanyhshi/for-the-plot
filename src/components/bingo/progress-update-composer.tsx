"use client";

import { useState } from "react";
import { X, Loader2, Send, Globe, Users, Lock } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MultiPhotoPicker, SelectedPhoto } from "./multi-photo-picker";
import { useCreateProgressUpdate } from "@/lib/hooks/use-progress-updates";
import { uploadImageToR2 } from "@/lib/image-upload";
import { toast } from "sonner";

type Visibility = "PRIVATE" | "FRIENDS" | "EVERYONE";

interface ProgressUpdateComposerProps {
  cellId: string;
  cellLabel: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  onMarkAsComplete?: () => Promise<void>;
}

export function ProgressUpdateComposer({
  cellId,
  cellLabel,
  isOpen,
  onClose,
  onSuccess,
  onMarkAsComplete,
}: ProgressUpdateComposerProps) {
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhoto[]>([]);
  const [caption, setCaption] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("FRIENDS");
  const [markAsComplete, setMarkAsComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const createProgressUpdate = useCreateProgressUpdate();

  const maxCaptionLength = 500;
  const captionCharsRemaining = maxCaptionLength - caption.length;

  const handleClose = () => {
    if (isSubmitting) return;

    // Clean up preview URLs
    selectedPhotos.forEach((photo) => {
      if (photo.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photo.previewUrl);
      }
    });

    setSelectedPhotos([]);
    setCaption("");
    setVisibility("FRIENDS");
    setMarkAsComplete(false);
    onClose();
  };

  const handleSubmit = async () => {
    if (selectedPhotos.length === 0) {
      toast.error("Please select at least one photo");
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      // Upload photos to R2
      const uploadedPhotos: Array<{
        url: string;
        objectKey?: string;
        thumbnailUrl?: string;
      }> = [];

      for (let i = 0; i < selectedPhotos.length; i++) {
        const photo = selectedPhotos[i];
        setUploadProgress(Math.round(((i + 0.5) / selectedPhotos.length) * 100));

        const result = await uploadImageToR2(photo.file, "progress");
        uploadedPhotos.push({
          url: result.fullSizeUrl,
          objectKey: result.fullSizeKey,
          thumbnailUrl: result.thumbnailUrl,
        });

        setUploadProgress(Math.round(((i + 1) / selectedPhotos.length) * 100));
      }

      // Create progress update (includes markAsComplete - server handles marking cell complete)
      await createProgressUpdate.mutateAsync({
        cellId,
        data: {
          caption: caption.trim() || undefined,
          visibility,
          markAsComplete: markAsComplete && !!onMarkAsComplete, // Only mark complete if the option was available
          photos: uploadedPhotos,
        },
      });

      toast.success(markAsComplete ? "Task completed! 🎉" : "Progress update posted!");

      // Clean up and close
      selectedPhotos.forEach((photo) => {
        if (photo.previewUrl.startsWith("blob:")) {
          URL.revokeObjectURL(photo.previewUrl);
        }
      });

      setSelectedPhotos([]);
      setCaption("");
      setVisibility("FRIENDS");
      setMarkAsComplete(false);
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error("Error creating progress update:", error);
      toast.error("Failed to post update. Please try again.");
    } finally {
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  const visibilityOptions: Array<{
    value: Visibility;
    label: string;
    icon: React.ReactNode;
    desc: string;
  }> = [
    { value: "PRIVATE", label: "private", icon: <Lock className="w-4 h-4" />, desc: "only you" },
    {
      value: "FRIENDS",
      label: "friends",
      icon: <Users className="w-4 h-4" />,
      desc: "your friends",
    },
    { value: "EVERYONE", label: "everyone", icon: <Globe className="w-4 h-4" />, desc: "public" },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg bg-paper border-[4px] border-ink rounded-[24px] shadow-folk-modal p-0 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b-[3px] border-ink/10">
          <div>
            <h2 className="text-2xl font-black uppercase text-ink tracking-tight">
              add progress update
            </h2>
            <p className="text-sm font-bold text-ink/60 lowercase mt-1">
              for &ldquo;{cellLabel}&rdquo;
            </p>
          </div>
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="p-2 hover:bg-ink/5 rounded-full transition"
          >
            <X className="w-5 h-5 text-ink" strokeWidth={3} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Photo Picker */}
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase">
              Photos
            </label>
            <MultiPhotoPicker
              selectedPhotos={selectedPhotos}
              onPhotosSelected={setSelectedPhotos}
              maxPhotos={10}
              disabled={isSubmitting}
            />
          </div>

          {/* Caption */}
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase">
              Caption{" "}
              <span className="font-bold lowercase text-ink/50 tracking-normal">(optional)</span>
            </label>
            <textarea
              value={caption}
              onChange={(e) => {
                if (e.target.value.length <= maxCaptionLength) {
                  setCaption(e.target.value);
                }
              }}
              placeholder="tell us about this progress..."
              rows={3}
              disabled={isSubmitting}
              className="w-full rounded-[12px] border-[3px] border-[#BC94AF] px-4 py-3 text-base resize-none font-bold text-ink lowercase focus:outline-none focus:border-[#F4B83F] bg-white disabled:opacity-50"
              style={{ fontSize: "16px" }}
            />
            <p
              className={`text-xs mt-1 text-right font-bold ${
                captionCharsRemaining < 50 ? "text-[#E54B01]" : "text-ink/50"
              }`}
            >
              {captionCharsRemaining} left
            </p>
          </div>

          {/* Mark as Complete */}
          {onMarkAsComplete && (
            <div>
              <label className="flex items-center gap-3 p-4 rounded-[12px] border-[3px] border-ink/20 hover:border-ink/40 transition-all cursor-pointer">
                <input
                  type="checkbox"
                  checked={markAsComplete}
                  onChange={(e) => setMarkAsComplete(e.target.checked)}
                  disabled={isSubmitting}
                  className="w-5 h-5 rounded border-[2px] border-ink accent-[#E54B01] cursor-pointer"
                />
                <div className="flex-1">
                  <span className="text-sm font-black uppercase text-ink block">
                    Mark task as done
                  </span>
                  <span className="text-xs font-bold lowercase text-ink/60">
                    celebrate this achievement! 🎉
                  </span>
                </div>
              </label>
            </div>
          )}

          {/* Visibility */}
          <div>
            <label className="block text-xs font-black text-ink mb-2 tracking-widest uppercase">
              Who can see this?
            </label>
            <div className="flex gap-2">
              {visibilityOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setVisibility(option.value)}
                  disabled={isSubmitting}
                  className={`flex-1 flex flex-col items-center gap-1 py-3 px-2 rounded-[12px] border-[3px] transition-all ${
                    visibility === option.value
                      ? "border-[#E54B01] bg-[#E54B01]/10"
                      : "border-ink/20 hover:border-ink/40"
                  } disabled:opacity-50`}
                >
                  <div
                    className={`${visibility === option.value ? "text-[#E54B01]" : "text-ink/60"}`}
                  >
                    {option.icon}
                  </div>
                  <span
                    className={`text-xs font-black uppercase ${
                      visibility === option.value ? "text-[#E54B01]" : "text-ink/60"
                    }`}
                  >
                    {option.label}
                  </span>
                  <span className="text-[10px] font-bold text-ink/40 lowercase">{option.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t-[3px] border-ink/10">
          {/* Upload progress */}
          {isSubmitting && uploadProgress > 0 && (
            <div className="mb-3">
              <div className="h-2 bg-ink/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E54B01] transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-xs font-bold text-ink/60 text-center mt-1">
                uploading... {uploadProgress}%
              </p>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1 border-[3px] border-ink rounded-full font-bold text-base uppercase py-5 hover:bg-paper/80"
            >
              cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || selectedPhotos.length === 0}
              className="flex-1 text-paper font-black text-base uppercase py-5 rounded-full border-[3px] border-ink shadow-folk-cell disabled:opacity-50"
              style={{ backgroundColor: "#E54B01" }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" strokeWidth={3} />
                  posting...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5 mr-2" strokeWidth={3} />
                  post update
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
