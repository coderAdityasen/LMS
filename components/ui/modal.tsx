"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type ModalSize = "md" | "lg" | "3xl";
type ModalTone = "default" | "media";

const SIZE_CLASSES: Record<ModalSize, string> = {
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
  "3xl": "sm:max-w-3xl",
};

export function Modal({
  open,
  title,
  headerLeading,
  onClose,
  size = "md",
  tone = "default",
  bodyClassName,
  children,
}: {
  open: boolean;
  title: string;
  headerLeading?: React.ReactNode;
  onClose: () => void;
  size?: ModalSize;
  tone?: ModalTone;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isMedia = tone === "media";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative z-10 w-full max-h-[90vh] overflow-hidden rounded-t-2xl sm:rounded-2xl shadow-2xl border transition-all",
          SIZE_CLASSES[size],
          isMedia
            ? "border-slate-800 bg-slate-900 text-white"
            : "border-line bg-elevated text-ink",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-3 border-b px-5 py-4",
            isMedia ? "border-slate-800" : "border-line",
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {headerLeading}
            <h2 className="truncate text-base font-bold">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className={cn(
              "rounded-full p-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
              isMedia
                ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                : "text-muted hover:bg-canvas hover:text-ink",
            )}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className={cn("max-h-[calc(90vh-65px)] overflow-auto p-5", bodyClassName)}>
          {children}
        </div>
      </div>
    </div>
  );
}

export const Dialog = Modal;
