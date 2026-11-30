import { cn } from "@/lib/utils";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "success" | "warn";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-bold",
        tone === "neutral" && "bg-canvas text-ink border border-line",
        tone === "brand" && "bg-brand-soft text-brand-text",
        tone === "success" && "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
        tone === "warn" && "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
        className,
      )}
    >
      {children}
    </span>
  );
}
