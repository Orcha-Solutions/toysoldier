"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShoppingCart,
  Plus,
  Minus,
  Check,
  Sparkles,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { formatPHP } from "@/lib/format";
import { isNewArrival } from "@/lib/arrival";
import { getYouTubeEmbedUrl } from "@/lib/youtube";
import { useCart } from "@/components/CartProvider";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { ProductVisual } from "@/components/ProductVisual";
import { Footer } from "@/components/Footer";

function sanitizeDescriptionHtml(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/\son\w+='[^']*'/gi, "");
}

export function ProductDetailClient({ product }: { product: Product }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);

  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : product.image_url
      ? [product.image_url]
      : [];
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;
  const activeImage = gallery[selectedImageIdx] ?? null;
  const youtubeEmbedUrl = getYouTubeEmbedUrl(product.youtube_url);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      } else if (e.key === "ArrowLeft" && gallery.length > 1) {
        setSelectedImageIdx(
          (prev) => (prev - 1 + gallery.length) % gallery.length
        );
      } else if (e.key === "ArrowRight" && gallery.length > 1) {
        setSelectedImageIdx((prev) => (prev + 1) % gallery.length);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxOpen, gallery.length]);

  return (
    <div className="flex min-h-screen flex-col bg-[#070709]">
      <Navbar />
      <CartDrawer onOrderSuccess={() => router.refresh()} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/#catalog"
          className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-zinc-400 uppercase transition-colors hover:text-red-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Armory
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Product Gallery */}
          <div className="space-y-3">
            <div
              onClick={() => activeImage && setLightboxOpen(true)}
              className={`group relative overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#0d0d11] ${
                activeImage ? "cursor-zoom-in" : ""
              }`}
            >
              <ProductVisual
                imageUrl={activeImage}
                name={product.name}
                category={product.category}
                className="h-80 sm:h-[440px]"
              />
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-5 gap-2.5">
                {gallery.map((url, idx) => (
                  <button
                    key={`${idx}-${url}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`overflow-hidden rounded-lg border transition-all cursor-pointer ${
                      idx === selectedImageIdx
                        ? "border-red-500 ring-2 ring-red-500/40"
                        : "border-zinc-800 opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`${product.name} photo ${idx + 1}`}
                      className="h-16 w-full object-cover bg-zinc-950"
                    />
                  </button>
                ))}
              </div>
            )}

            {youtubeEmbedUrl && (
              <div className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#0d0d11]">
                <div className="border-b border-zinc-800/80 px-4 py-2.5 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                  Product Video
                </div>
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={youtubeEmbedUrl}
                    title={`${product.name} video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-800/90 bg-[#0d0d11] p-6 sm:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-red-600/20 border border-red-600/40 px-2.5 py-0.5 text-[11px] font-bold tracking-widest text-red-400 uppercase">
                  {product.category}
                </span>
                <span className="font-mono text-xs text-zinc-500">
                  SKU: {product.sku}
                </span>
                {isNewArrival(product.arrival_date) && (
                  <span className="badge-sparkle inline-flex items-center gap-1 rounded bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                    <Sparkles className="h-3 w-3 animate-pulse" />
                    New Arrival
                  </span>
                )}
                {product.featured && (
                  <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                    Featured
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
                {product.name}
              </h1>

              <div className="mt-4 flex items-baseline gap-4">
                <span className="text-3xl font-black text-red-500">
                  {formatPHP(product.price)}
                </span>
                <span
                  className={`text-xs font-bold uppercase ${
                    outOfStock
                      ? "text-zinc-500"
                      : lowStock
                      ? "text-amber-400"
                      : "text-emerald-400"
                  }`}
                >
                  {outOfStock
                    ? "Out of Stock"
                    : lowStock
                    ? `Only ${product.stock} left in stock`
                    : `${product.stock} units available`}
                </span>
              </div>

              {/* Specs Grid (hidden for Attachments and Gear) */}
              {product.category !== "Attachments" &&
                product.category !== "Gear" && (
                  <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-xs">
                    <div>
                      <span className="block text-[10px] font-bold tracking-wider text-zinc-500 uppercase">
                        Muzzle Velocity
                      </span>
                      <span className="mt-0.5 block text-sm font-bold text-white">
                        {product.fps ? `${product.fps} FPS` : "N/A"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold tracking-wider text-zinc-500 uppercase">
                        Caliber / Spec
                      </span>
                      <span className="mt-0.5 block text-sm font-bold text-white">
                        {product.caliber || "Standard"}
                      </span>
                    </div>
                  </div>
                )}

              {/* Specs List */}
              {product.specs && product.specs.length > 0 && (
                <div className="mt-5">
                  <h2 className="text-xs font-bold tracking-wider text-zinc-400 uppercase">
                    Specifications
                  </h2>
                  <ul className="mt-2 space-y-1.5">
                    {product.specs.map((spec, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-zinc-300"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Includes List */}
              {product.includes && product.includes.length > 0 && (
                <div className="mt-5">
                  <h2 className="text-xs font-bold tracking-wider text-zinc-400 uppercase">
                    In The Box / Includes
                  </h2>
                  <ul className="mt-2 space-y-1.5">
                    {product.includes.map((inc, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-zinc-300"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Description placed below In The Box / Includes */}
              {product.description && (
                <div className="mt-6 border-t border-zinc-800/80 pt-5">
                  <h2 className="text-xs font-bold tracking-wider text-zinc-400 uppercase">
                    Description
                  </h2>
                  <div
                    className="mt-2 text-sm leading-relaxed text-zinc-300 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-white [&_h3]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeDescriptionHtml(product.description),
                    }}
                  />
                </div>
              )}
            </div>

            {/* Quantity + Add to Cart */}
            <div className="mt-8 border-t border-zinc-800 pt-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                  <button
                    type="button"
                    disabled={outOfStock || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-10 w-10 items-center justify-center rounded text-zinc-300 hover:bg-zinc-900 hover:text-white disabled:opacity-40 cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center text-sm font-black text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={outOfStock || quantity >= product.stock}
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stock, q + 1))
                    }
                    className="flex h-10 w-10 items-center justify-center rounded text-zinc-300 hover:bg-zinc-900 hover:text-white disabled:opacity-40 cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addItem(product, quantity)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-3.5 text-xs font-bold tracking-widest text-white uppercase shadow-[0_0_24px_rgba(220,38,38,0.35)] transition-all hover:bg-red-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>{outOfStock ? "Sold Out" : "Add to Cart"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      {/* Image Lightbox Modal */}
      {lightboxOpen && activeImage && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close enlarged image"
            className="absolute top-4 right-4 z-10 rounded-lg border border-zinc-700 bg-zinc-900/90 p-2 text-zinc-200 hover:border-red-500 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImageIdx(
                    (prev) => (prev - 1 + gallery.length) % gallery.length
                  );
                }}
                aria-label="Previous image"
                className="absolute left-4 z-10 rounded-lg border border-zinc-700 bg-zinc-900/90 p-2.5 text-zinc-200 hover:border-red-500 hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImageIdx((prev) => (prev + 1) % gallery.length);
                }}
                aria-label="Next image"
                className="absolute right-4 z-10 rounded-lg border border-zinc-700 bg-zinc-900/90 p-2.5 text-zinc-200 hover:border-red-500 hover:text-white cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] max-w-[90vw] flex-col items-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage}
              alt={product.name}
              className="max-h-[85vh] max-w-full rounded-xl border border-zinc-800 object-contain shadow-2xl"
            />
            {gallery.length > 1 && (
              <span className="mt-3 rounded-full bg-zinc-900/90 px-3 py-1 text-xs font-bold text-zinc-300">
                {selectedImageIdx + 1} / {gallery.length}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
