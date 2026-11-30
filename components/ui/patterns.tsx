import { useId } from "react";
import { cn } from "@/lib/utils";

type PatternMask = "radial" | "fade-y" | "fade-bottom" | "none";

const MASK_CLASSES: Record<PatternMask, string> = {
  radial: "[mask-image:radial-gradient(ellipse_at_center,white_35%,transparent_80%)]",
  "fade-y": "[mask-image:linear-gradient(to_bottom,transparent,white_20%,white_80%,transparent)]",
  "fade-bottom": "[mask-image:linear-gradient(to_bottom,white_30%,transparent)]",
  none: "",
};

export function GridPattern({
  size = 36,
  strokeWidth = 1,
  mask = "radial",
  squares,
  className,
}: {
  size?: number;
  strokeWidth?: number;
  mask?: PatternMask;
  squares?: Array<[number, number]>;
  className?: string;
}) {
  const patternId = useId();

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full stroke-slate-900/[0.06] dark:stroke-white/[0.06]",
        MASK_CLASSES[mask],
        className,
      )}
    >
      <defs>
        <pattern
          id={patternId}
          width={size}
          height={size}
          patternUnits="userSpaceOnUse"
          x="50%"
          y={-1}
        >
          <path d={`M.5 ${size}V.5H${size}`} fill="none" strokeWidth={strokeWidth} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" strokeWidth={0} fill={`url(#${patternId})`} />
      {squares && squares.length > 0 ? (
        <svg x="50%" y={-1} className="overflow-visible">
          {squares.map(([x, y]) => (
            <rect
              key={`${x}-${y}`}
              width={size - 1}
              height={size - 1}
              x={x * size + 1}
              y={y * size + 1}
              strokeWidth={0}
              className="fill-brand/[0.045] dark:fill-brand/[0.09]"
            />
          ))}
        </svg>
      ) : null}
    </svg>
  );
}

export function DotPattern({
  size = 20,
  radius = 1.1,
  mask = "radial",
  className,
}: {
  size?: number;
  radius?: number;
  mask?: PatternMask;
  className?: string;
}) {
  const patternId = useId();

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full fill-slate-900/[0.09] dark:fill-white/[0.08]",
        MASK_CLASSES[mask],
        className,
      )}
    >
      <defs>
        <pattern
          id={patternId}
          width={size}
          height={size}
          patternUnits="userSpaceOnUse"
          patternContentUnits="userSpaceOnUse"
          x={0}
          y={0}
        >
          <circle cx={size / 2} cy={size / 2} r={radius} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" strokeWidth={0} fill={`url(#${patternId})`} />
    </svg>
  );
}

export function AmbientGlow({
  variant = "hero",
  className,
}: {
  variant?: "hero" | "center" | "subtle";
  className?: string;
}) {
  if (variant === "center") {
    return (
      <div
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      >
        <div className="absolute left-1/2 top-0 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-purple-300/25 blur-3xl dark:bg-brand/15" />
      </div>
    );
  }

  if (variant === "subtle") {
    return (
      <div
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      >
        <div className="absolute -right-24 top-10 h-64 w-64 rounded-full bg-purple-200/30 blur-3xl dark:bg-brand/10" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-purple-300/35 blur-3xl dark:bg-brand/20" />
      <div className="absolute -left-24 top-36 h-80 w-80 rounded-full bg-sky-200/35 blur-3xl dark:bg-indigo-500/15" />
    </div>
  );
}
