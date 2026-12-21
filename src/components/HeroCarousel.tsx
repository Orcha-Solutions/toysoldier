"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Sparkles,
  ShoppingCart,
  ArrowRight,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { formatPHP } from "@/lib/format";
import { isNewArrival } from "@/lib/arrival";
import { ProductVisual } from "@/components/ProductVisual";

interface HeroCarouselProps {
  products: Product[];
  onFilterCategory: (category: string) => void;
  onAddToCart: (product: Product) => void;
}

interface HeroSlide {
  id: string;
  badge: string;
  sparkle?: boolean;
  headline: string;
  highlight: string;
  description: string;
  ctaLabel: string;
  ctaHref?: string;
  onCtaClick?: () => void;
  product?: Product;
}

export function HeroCarousel({
  products,
  onFilterCategory,
  onAddToCart,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides: HeroSlide[] = useMemo(() => {
    const newArrivals = products.filter((p) => isNewArrival(p.arrival_date));
    const featured = products.find((p) => p.featured) ?? products[0];
    const newest = newArrivals[0] ?? products[0];

    const list: HeroSlide[] = [
      {
        id: "armory",
        badge: "Tactical Airsoft Armory",
        headline: "Dominate the Field with",
        highlight: "Toy Soldier",
        description:
          "Competition-grade AEGs, gas blowback sidearms, HPA builds, rugged plate carriers, and precision optics.",
        ctaLabel: "Browse Armory",
        ctaHref: "#catalog",
        product: featured,
      },
      {
        id: "new-arrivals",
        badge: "New Arrivals • Fresh Drop",
        sparkle: true,
        headline: "Latest Armory",
        highlight: "New Arrivals",
        description:
          newArrivals.length > 0
            ? `${newArrivals.length} new tactical items arrived within the last 30 days. Gear up before they sell out.`
            : "Fresh tactical replicas, optics, and gear stocked for your next skirmish.",
        ctaLabel: "Shop New Arrivals",
        ctaHref: "#catalog",
        onCtaClick: () => onFilterCategory("New Arrivals"),
        product: newest,
      },
      {
        id: "gear-attachments",
        badge: "Loadout Essentials",
        headline: "Tactical Gear &",
        highlight: "Attachments",
        description:
          "Upgrade your kit with CNC reflex optics, UV tracer units, Cordura plate carriers, and match-grade BBs.",
        ctaLabel: "Explore Attachments",
        ctaHref: "#catalog",
        onCtaClick: () => onFilterCategory("Attachments"),
        product:
          products.find((p) => p.category === "Attachments") ??
          products.find((p) => p.category === "Gear") ??
          products[0],
      },
    ];

    return list;
  }, [products, onFilterCategory]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const current = slides[activeIndex % slides.length];

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () =>
    setActiveIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden border-b border-red-950/60 bg-gradient-to-b from-[#130608] via-[#09090c] to-[#070709] bg-tactical-grid"
    >
      <div className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-red-600/15 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="lg:col-span-7">
            <div
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] uppercase ${
                current.sparkle
                  ? "badge-sparkle bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 text-white"
                  : "border border-red-600/40 bg-red-950/40 text-red-400"
              }`}
            >
              {current.sparkle ? (
                <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
              )}
              {current.badge}
            </div>

            <h1 className="mt-5 text-4xl font-black tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
              {current.headline}{" "}
              <span className="text-red-500">{current.highlight}</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              {current.description}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={current.ctaHref ?? "#catalog"}
                onClick={current.onCtaClick}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-3.5 text-xs font-bold tracking-widest text-white uppercase shadow-[0_0_25px_rgba(220,38,38,0.4)] transition-all hover:bg-red-500"
              >
                <Crosshair className="h-4 w-4" />
                <span>{current.ctaLabel}</span>
              </a>

              {current.product && (
                <Link
                  href={`/products/${current.product.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/80 px-5 py-3.5 text-xs font-bold tracking-widest text-zinc-300 uppercase transition-colors hover:border-red-600/60 hover:text-white"
                >
                  <span>View Spotlight</span>
                  <ArrowRight className="h-4 w-4 text-red-500" />
                </Link>
              )}
            </div>
          </div>

          {/* Right Featured Product Card */}
          <div className="lg:col-span-5">
            {current.product && (
              <div className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#0d0d11] shadow-2xl">
                <Link
                  href={`/products/${current.product.slug}`}
                  className="relative block"
                >
                  <ProductVisual
                    imageUrl={current.product.image_url}
                    name={current.product.name}
                    category={current.product.category}
                    className="h-56 sm:h-64"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {isNewArrival(current.product.arrival_date) && (
                      <span className="badge-sparkle inline-flex items-center gap-1 rounded bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 px-2 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                        <Sparkles className="h-3 w-3 animate-pulse" />
                        New Arrival
                      </span>
                    )}
                    {current.product.fps && (
                      <span className="rounded border border-zinc-700 bg-black/80 px-2 py-0.5 text-[10px] font-bold tracking-wider text-zinc-200 uppercase">
                        {current.product.fps} FPS
                      </span>
                    )}
                  </div>
                </Link>

                <div className="flex items-center justify-between gap-4 border-t border-zinc-800/80 p-4">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold tracking-widest text-red-500 uppercase">
                      {current.product.category} • {current.product.sku}
                    </span>
                    <Link href={`/products/${current.product.slug}`}>
                      <h2 className="truncate text-base font-bold text-white hover:text-red-400">
                        {current.product.name}
                      </h2>
                    </Link>
                    <span className="text-lg font-black text-white">
                      {formatPHP(current.product.price)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={current.product.stock <= 0}
                    onClick={() =>
                      current.product && onAddToCart(current.product)
                    }
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold tracking-wider text-white uppercase hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-500 cursor-pointer"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Carousel Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-zinc-800/70 pt-5">
          <div className="flex items-center gap-2">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? "w-8 bg-red-600"
                    : "w-2.5 bg-zinc-700 hover:bg-zinc-500"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-red-600/60 hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-red-600/60 hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
