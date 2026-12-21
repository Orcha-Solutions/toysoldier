"use client";

import React, { useSyncExternalStore } from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";

const emptySubscribe = () => () => {};

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isLight = mounted && theme === "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={
        isLight
          ? "Switch to Black & Red Dark Mode"
          : "Switch to White & Orange Light Mode"
      }
      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold tracking-wider text-zinc-300 uppercase transition-colors hover:border-red-600/60 hover:text-white cursor-pointer"
    >
      {isLight ? (
        <>
          <Moon className="h-3.5 w-3.5 text-red-500" />
          <span className="hidden sm:inline">Dark</span>
        </>
      ) : (
        <>
          <Sun className="h-3.5 w-3.5 text-red-500" />
          <span className="hidden sm:inline">Light</span>
        </>
      )}
    </button>
  );
}
