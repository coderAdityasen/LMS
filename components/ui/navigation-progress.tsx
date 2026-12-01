"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const NAV_START_EVENT = "lms:navigation-start";
const NAV_DONE_EVENT = "lms:navigation-done";

/** Dispatches a start event for imperative navigations or pending route actions. */
export function startNavigationProgress() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NAV_START_EVENT));
  }
}

/** Dispatches a completion event so the top bar never stays stuck if navigation does not occur. */
export function completeNavigationProgress() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NAV_DONE_EVENT));
  }
}

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? "";
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(false);
  const hasMountedRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    clearTimers();
    activeRef.current = true;
    setLoading(true);
    setProgress(20);
    intervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 85) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          return prev;
        }
        return Math.min(85, prev + Math.floor(Math.random() * 15 + 5));
      });
    }, 200);
  }, [clearTimers]);

  const complete = useCallback(() => {
    if (!activeRef.current) return;
    clearTimers();
    activeRef.current = false;
    setProgress(100);
    resetTimerRef.current = setTimeout(() => {
      setLoading(false);
      setProgress(0);
      resetTimerRef.current = null;
    }, 300);
  }, [clearTimers]);

  // Complete and reset loading when route changes (skipping initial mount)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    complete();
  }, [pathname, searchKey, complete]);

  // Listen to internal link clicks and explicit navigation events (not arbitrary form submits,
  // which may fail validation or stay on the same route and leave the bar stuck)
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || anchor.hasAttribute("download")) return;
      const target = anchor.getAttribute("target");
      if (target && target !== "_self") return;

      try {
        const url = new URL(anchor.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        const nextPath = url.pathname + url.search;
        const currentPath = window.location.pathname + window.location.search;
        if (nextPath !== currentPath) {
          start();
        }
      } catch {
        // Ignore malformed href values
      }
    };

    document.addEventListener("click", handleClick);
    window.addEventListener(NAV_START_EVENT, start);
    window.addEventListener(NAV_DONE_EVENT, complete);

    return () => {
      document.removeEventListener("click", handleClick);
      window.removeEventListener(NAV_START_EVENT, start);
      window.removeEventListener(NAV_DONE_EVENT, complete);
      clearTimers();
    };
  }, [start, complete, clearTimers]);

  if (!loading && progress === 0) return null;

  return (
    <div className="pointer-events-none fixed left-0 top-0 z-[99999] h-1 w-full overflow-hidden bg-transparent">
      <div
        className="h-full bg-gradient-to-r from-indigo-500 via-sky-400 to-indigo-600 shadow-xs shadow-indigo-500/50 transition-all duration-300 ease-out"
        style={{
          width: `${progress}%`,
          opacity: progress === 100 ? 0 : 1,
          transition: progress === 100 ? "width 0.2s ease, opacity 0.3s ease 0.1s" : "width 0.3s ease",
        }}
      />
    </div>
  );
}
