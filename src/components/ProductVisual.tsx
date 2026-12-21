import React from "react";
import { Crosshair, Shield, Target, Zap, Package } from "lucide-react";
import type { ProductCategory } from "@/lib/types";

interface ProductVisualProps {
  imageUrl: string | null;
  name: string;
  category: ProductCategory;
  className?: string;
}

export function ProductVisual({
  imageUrl,
  name,
  category,
  className = "h-52",
}: ProductVisualProps) {
  if (imageUrl) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-zinc-950 ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
      </div>
    );
  }

  const Icon =
    category === "AEG" || category === "HPA"
      ? Crosshair
      : category === "GBB"
      ? Zap
      : category === "Gear"
      ? Shield
      : category === "Attachments"
      ? Target
      : Package;

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden bg-gradient-to-br from-zinc-950 via-[#11090b] to-black bg-tactical-grid ${className}`}
    >
      {/* Corner tactical brackets */}
      <span className="absolute top-3 left-3 h-3 w-3 border-t-2 border-l-2 border-red-600/60" />
      <span className="absolute top-3 right-3 h-3 w-3 border-t-2 border-r-2 border-red-600/60" />
      <span className="absolute bottom-3 left-3 h-3 w-3 border-b-2 border-l-2 border-red-600/60" />
      <span className="absolute bottom-3 right-3 h-3 w-3 border-b-2 border-r-2 border-red-600/60" />

      <div className="relative flex flex-col items-center gap-2 text-zinc-400 transition-transform duration-300 group-hover:scale-105">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-red-600/40 bg-red-950/30 text-red-500 shadow-[0_0_25px_rgba(220,38,38,0.2)]">
          <Icon className="h-8 w-8" />
        </div>
        <span className="text-[10px] font-bold tracking-[0.22em] text-zinc-500 uppercase">
          {category}
        </span>
      </div>
    </div>
  );
}
