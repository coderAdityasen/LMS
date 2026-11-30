"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const THEME_STORAGE_KEY = "ecs-theme";

export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleTheme() {
    const nextDark = !dark;
    setDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={mounted ? (dark ? "Switch to light mode" : "Switch to dark mode") : "Toggle color theme"}
      title={mounted ? (dark ? "Light mode" : "Dark mode") : "Toggle theme"}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-elevated text-muted transition-colors hover:border-brand/40 hover:bg-brand-soft hover:text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        className,
      )}
    >
      {mounted && dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

