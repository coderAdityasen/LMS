import { cn } from "@/lib/utils";

export function buttonClass(
  variant: "primary" | "secondary" | "ghost" | "danger" | "outline" = "primary",
  size: "sm" | "md" | "lg" = "md",
  className?: string,
) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
    variant === "primary" && "bg-brand text-white shadow-sm shadow-brand/20 hover:bg-brand-dark",
    variant === "secondary" && "bg-ink text-surface hover:opacity-90",
    variant === "outline" && "border border-line bg-elevated text-ink hover:border-brand/40 hover:bg-canvas",
    variant === "ghost" && "text-ink hover:bg-canvas",
    variant === "danger" &&
      "border border-red-200 bg-red-50/50 text-red-700 hover:bg-red-100/70 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/60",
    size === "sm" && "h-9 px-3.5 text-sm",
    size === "md" && "h-11 px-4 text-sm",
    size === "lg" && "h-12 px-5 text-base",
    className,
  );
}

export const inputClass =
  "w-full rounded-xl border border-line bg-elevated px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted focus:border-brand focus:ring-4 focus:ring-brand/15";

export const labelClass = "mb-1.5 block text-sm font-semibold text-ink";
