"use client";

import { Play } from "lucide-react";
import { Dialog } from "@/components/ui/modal";

interface VideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  videoUrl?: string;
}

export function VideoModal({
  isOpen,
  onClose,
  title = "Certification Mentorship Overview",
  videoUrl,
}: VideoModalProps) {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={title}
      size="3xl"
      tone="media"
      bodyClassName="p-0"
      headerLeading={
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/20 text-brand-text">
          <Play className="h-3.5 w-3.5 fill-current" />
        </span>
      }
    >
      <div className="relative aspect-video w-full bg-slate-950 flex flex-col items-center justify-center p-8 text-center">
        {videoUrl ? (
          <iframe
            src={videoUrl}
            title={title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="max-w-md space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand/20 text-brand-text animate-pulse">
              <Play className="h-8 w-8 fill-current translate-x-0.5" />
            </div>
            <h4 className="text-xl font-bold text-white">Industry-Recognized IT Certifications</h4>
            <p className="text-sm text-slate-300 leading-relaxed">
              1. Enroll in your selected certification course.
              <br />
              2. Master exam objectives with structured lessons &amp; real-world projects.
              <br />
              3. Get 1:1 expert guidance and clear your official certification exam with confidence.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark transition shadow-lg shadow-brand/25"
              >
                Got It, Let&apos;s Start
              </button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
