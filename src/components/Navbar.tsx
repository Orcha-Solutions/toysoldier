"use client";

import React from "react";
import Link from "next/link";
import { Crosshair, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useSiteSettings } from "@/components/SiteSettingsProvider";

export function Navbar() {
  const { totalItems, setIsOpen } = useCart();
  const settings = useSiteSettings();

  return (
    <header className="sticky top-0 z-40 border-b border-red-950/60 bg-[#070709]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3 group">
          {settings.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={settings.logo_url}
              alt="Toy Soldier Logo"
              className="h-10 w-10 rounded-lg border border-red-600/40 object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-600/50 bg-red-600 text-white shadow-[0_0_20px_rgba(220,38,38,0.35)] transition-transform group-hover:scale-105">
              <Crosshair className="h-5 w-5" />
            </div>
          )}
          <div className="leading-none">
            <span className="block text-lg font-black tracking-wider text-white uppercase">
              TOY <span className="text-red-500">SOLDIER</span>
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold tracking-wider text-white uppercase shadow-[0_0_16px_rgba(220,38,38,0.35)] transition-all hover:bg-red-500 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
            {totalItems > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1.5 text-[11px] font-black text-red-500 border border-red-500/40">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
