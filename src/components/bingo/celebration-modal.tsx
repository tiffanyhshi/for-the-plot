"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface CelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPhotos: () => void;
}

export function CelebrationModal({
  isOpen,
  onClose,
  onAddPhotos,
}: CelebrationModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="sm:max-w-md border-[4px] border-ink rounded-[24px] shadow-folk-modal text-center p-10"
      >
        <div style={{ backgroundColor: '#F4B83F' }} className="absolute inset-0 -z-10 rounded-[20px]" />
        {/* Celebration content */}
        <div className="space-y-6">
          {/* Title with sparkles */}
          <div className="relative">
            <h2 className="text-5xl md:text-6xl font-black uppercase text-ink tracking-tight">
              OMGGG YAY 🎉
            </h2>
            
            {/* Decorative sparkles */}
            <svg className="absolute -top-4 -left-4 w-8 h-8" viewBox="0 0 24 24" fill="#E54B01">
              <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
            </svg>
            <svg className="absolute -top-2 -right-6 w-6 h-6" viewBox="0 0 24 24" fill="#FBADDD">
              <path d="M12 0 L13 11 L24 12 L13 13 L12 24 L11 13 L0 12 L11 11 Z" />
            </svg>
          </div>

          {/* Message */}
          <p className="text-xl font-bold text-ink lowercase">
            you did it. want to add a photo to remember this?
          </p>

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-4">
            <Button
              onClick={onAddPhotos}
              className="text-paper font-black text-lg uppercase px-8 py-6 rounded-full border-[3px] border-ink shadow-folk-cell"
              style={{ backgroundColor: '#E54B01' }}
            >
              add photos
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="border-[3px] border-ink rounded-full font-bold text-base uppercase px-6 py-5 hover:bg-paper/80"
            >
              not now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

