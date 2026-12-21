"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  AlertCircle,
  Plus,
  Trash2,
  ImagePlus,
  ListChecks,
  PackageCheck,
  Video,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { RichTextEditor } from "@/components/RichTextEditor";
import { isNewArrival, toDateInputValue } from "@/lib/arrival";
import { getYouTubeEmbedUrl } from "@/lib/youtube";
import {
  PRODUCT_CATEGORIES,
  type Product,
  type ProductCategory,
} from "@/lib/types";

interface ProductFormClientProps {
  mode: "create" | "edit";
  ownerEmail: string;
  authMode: "supabase" | "local";
  initialProduct?: Product;
}

const MAX_PHOTOS = 10;

function formatPriceInput(value: string): string {
  const cleaned = value.replace(/[^0-9.]/g, "");
  if (!cleaned) return "";
  const dotIndex = cleaned.indexOf(".");
  const intPart =
    dotIndex === -1 ? cleaned : cleaned.slice(0, dotIndex);
  const decPart =
    dotIndex === -1
      ? null
      : cleaned.slice(dotIndex + 1).replace(/\./g, "").slice(0, 2);

  const formattedInt = intPart
    ? Number(intPart).toLocaleString("en-US")
    : "0";

  return decPart !== null ? `${formattedInt}.${decPart}` : formattedInt;
}

function parsePriceInput(formatted: string): number {
  const raw = formatted.replace(/,/g, "").trim();
  return raw ? Number(raw) : NaN;
}

export function ProductFormClient({
  mode,
  ownerEmail,
  authMode,
  initialProduct,
}: ProductFormClientProps) {
  const router = useRouter();

  const [sku, setSku] = useState(initialProduct?.sku ?? "");
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [category, setCategory] = useState<ProductCategory>(
    initialProduct?.category ?? "AEG"
  );
  const [description, setDescription] = useState(
    initialProduct?.description ?? ""
  );
  const [price, setPrice] = useState(
    initialProduct ? formatPriceInput(String(initialProduct.price)) : ""
  );
  const [stock, setStock] = useState(
    initialProduct ? String(initialProduct.stock) : "10"
  );
  const [fps, setFps] = useState(
    initialProduct?.fps !== null && initialProduct?.fps !== undefined
      ? String(initialProduct.fps)
      : ""
  );
  const [caliber, setCaliber] = useState(initialProduct?.caliber ?? "6mm BB");

  // Multiple photos (up to 10)
  const [images, setImages] = useState<string[]>(() => {
    if (initialProduct?.images && initialProduct.images.length > 0) {
      return initialProduct.images.slice(0, MAX_PHOTOS);
    }
    if (initialProduct?.image_url) {
      return [initialProduct.image_url];
    }
    return [];
  });
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState(
    initialProduct?.youtube_url ?? ""
  );
  const youtubeEmbedUrl = getYouTubeEmbedUrl(youtubeUrl);

  // Specs JSON list array
  const [specs, setSpecs] = useState<string[]>(initialProduct?.specs ?? []);
  const [newSpec, setNewSpec] = useState("");

  // Includes JSON list array
  const [includes, setIncludes] = useState<string[]>(
    initialProduct?.includes ?? []
  );
  const [newInclude, setNewInclude] = useState("");

  const [featured, setFeatured] = useState(initialProduct?.featured ?? false);
  const [isActive, setIsActive] = useState(initialProduct?.is_active ?? true);
  const [arrivalDate, setArrivalDate] = useState(() =>
    toDateInputValue(initialProduct?.arrival_date)
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddPhoto = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed || images.length >= MAX_PHOTOS) return;
    setImages((prev) => [...prev, trimmed]);
    setNewPhotoUrl("");
  };

  const handleAddSpec = () => {
    const trimmed = newSpec.trim();
    if (!trimmed) return;
    setSpecs((prev) => [...prev, trimmed]);
    setNewSpec("");
  };

  const handleAddInclude = () => {
    const trimmed = newInclude.trim();
    if (!trimmed) return;
    setIncludes((prev) => [...prev, trimmed]);
    setNewInclude("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const cleanImages = images
        .map((u) => u.trim())
        .filter(Boolean)
        .slice(0, MAX_PHOTOS);
      const cleanSpecs = specs.map((s) => s.trim()).filter(Boolean);
      const cleanIncludes = includes.map((i) => i.trim()).filter(Boolean);

      const parsedPrice = parsePriceInput(price);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        throw new Error("Please enter a valid non-negative price.");
      }

      const showBallistics =
        category !== "Attachments" && category !== "Gear";

      const payload = {
        sku,
        name,
        category,
        description,
        price: parsedPrice,
        stock: Number(stock),
        fps: showBallistics && fps ? Number(fps) : null,
        caliber: showBallistics ? caliber || null : null,
        images: cleanImages,
        image_url: cleanImages[0] ?? null,
        youtube_url: youtubeUrl.trim() || null,
        specs: cleanSpecs,
        includes: cleanIncludes,
        featured,
        is_active: isActive,
        arrival_date: arrivalDate,
      };

      const url =
        mode === "edit" && initialProduct
          ? `/api/inventory/${initialProduct.id}`
          : "/api/inventory";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save product");
      }

      router.push("/admin/inventory?tab=inventory");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      ownerEmail={ownerEmail}
      authMode={authMode}
      activeNav="inventory"
      breadcrumb={`Toy Soldier / Inventory / ${mode === "edit" ? "Edit" : "New"}`}
      title={mode === "edit" ? "Edit Product" : "Add New Product"}
      showAddButton={false}
    >
      <div className="mx-auto max-w-4xl">
        <Link
          href="/admin/inventory?tab=inventory"
          className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-zinc-400 uppercase transition-colors hover:text-red-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Inventory
        </Link>

        <div className="mt-6 rounded-2xl border border-zinc-800 bg-[#0d0d11] p-6 sm:p-8">
          <div className="mb-6 border-b border-zinc-800 pb-4">
            <h2 className="text-xl font-black tracking-wide text-white uppercase">
              {mode === "edit"
                ? `Editing ${initialProduct?.name ?? "Product"}`
                : "Create Armory Item"}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {mode === "edit"
                ? "Update pricing, stock count, specs, included items, and up to 10 photos."
                : "Add a new AEG, GBB, HPA, attachment, or tactical gear item."}
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/50 bg-red-950/40 p-3.5 text-xs text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  SKU *
                </label>
                <input
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="TS-AEG-004"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ProductCategory)
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                Product Name *
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="MK18 MOD 1 Tactical AEG"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Price (₱) *
                </label>
                <input
                  required
                  type="text"
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(formatPriceInput(e.target.value))}
                  placeholder="19,500.00"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Stock *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              {category !== "Attachments" && category !== "Gear" && (
                <>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                      FPS
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={fps}
                      onChange={(e) => setFps(e.target.value)}
                      placeholder="370"
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                      Caliber / Spec
                    </label>
                    <input
                      value={caliber}
                      onChange={(e) => setCaliber(e.target.value)}
                      placeholder="6mm BB"
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                    />
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                Description
              </label>
              <RichTextEditor
                value={description}
                onChange={setDescription}
                placeholder="Write product overview, build highlights, and field notes..."
              />
            </div>

            {/* Multiple Photos (up to 10) */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-zinc-300 uppercase">
                  <ImagePlus className="h-4 w-4 text-red-500" />
                  Product Photos (Up to {MAX_PHOTOS})
                </label>
                <span className="text-[11px] font-bold text-zinc-400">
                  {images.length} / {MAX_PHOTOS} photos
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddPhoto();
                    }
                  }}
                  disabled={images.length >= MAX_PHOTOS}
                  placeholder="https://example.com/photo.jpg"
                  className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={handleAddPhoto}
                  disabled={!newPhotoUrl.trim() || images.length >= MAX_PHOTOS}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold uppercase text-white hover:bg-red-500 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add Photo
                </button>
              </div>

              {images.length > 0 && (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {images.map((url, idx) => (
                    <div
                      key={`${idx}-${url}`}
                      className="flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-[#0d0d11] p-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Photo ${idx + 1}`}
                        className="h-10 w-10 rounded object-cover bg-zinc-900 shrink-0"
                      />
                      <span className="min-w-0 flex-1 truncate text-xs text-zinc-300">
                        {idx === 0 ? "(Primary) " : `#${idx + 1} `}
                        {url}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded p-1 text-zinc-500 hover:text-red-500 cursor-pointer"
                        aria-label="Remove photo"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* YouTube Video Link */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
              <label className="mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-wider text-zinc-300 uppercase">
                <Video className="h-4 w-4 text-red-500" />
                YouTube Video Link (Optional)
              </label>
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
              />
              {youtubeEmbedUrl ? (
                <div className="mt-3 overflow-hidden rounded-lg border border-zinc-800 bg-black">
                  <div className="aspect-video w-full">
                    <iframe
                      src={youtubeEmbedUrl}
                      title="YouTube video preview"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  </div>
                </div>
              ) : (
                youtubeUrl.trim() && (
                  <p className="mt-2 text-xs text-amber-400">
                    Enter a valid YouTube URL (e.g. youtube.com/watch?v=...,
                    youtu.be/..., or /shorts/...).
                  </p>
                )
              )}
            </div>

            {/* Specs JSON List Array */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-zinc-300 uppercase">
                  <ListChecks className="h-4 w-4 text-red-500" />
                  Specs (JSON Array)
                </label>
                <span className="text-[11px] text-zinc-500">
                  {specs.length} items
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  value={newSpec}
                  onChange={(e) => setNewSpec(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSpec();
                    }
                  }}
                  placeholder='e.g. Adjustable Hop-up System for Increased Accuracy'
                  className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSpec}
                  disabled={!newSpec.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold uppercase text-white hover:bg-red-500 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add Spec
                </button>
              </div>

              {specs.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {specs.map((item, idx) => (
                    <li
                      key={`${idx}-${item}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#0d0d11] px-3 py-2 text-xs text-zinc-200"
                    >
                      <input
                        value={item}
                        onChange={(e) =>
                          setSpecs((prev) =>
                            prev.map((s, i) => (i === idx ? e.target.value : s))
                          )
                        }
                        className="flex-1 bg-transparent text-xs text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSpecs((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-zinc-500 hover:text-red-500 cursor-pointer"
                        aria-label="Remove spec"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Includes JSON List Array */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
              <div className="mb-3 flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-bold tracking-wider text-zinc-300 uppercase">
                  <PackageCheck className="h-4 w-4 text-red-500" />
                  Includes (JSON Array)
                </label>
                <span className="text-[11px] text-zinc-500">
                  {includes.length} items
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  value={newInclude}
                  onChange={(e) => setNewInclude(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddInclude();
                    }
                  }}
                  placeholder='e.g. 9.6v Stock Battery & USB Charger'
                  className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddInclude}
                  disabled={!newInclude.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold uppercase text-white hover:bg-red-500 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add Item
                </button>
              </div>

              {includes.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {includes.map((item, idx) => (
                    <li
                      key={`${idx}-${item}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-[#0d0d11] px-3 py-2 text-xs text-zinc-200"
                    >
                      <input
                        value={item}
                        onChange={(e) =>
                          setIncludes((prev) =>
                            prev.map((v, i) => (i === idx ? e.target.value : v))
                          )
                        }
                        className="flex-1 bg-transparent text-xs text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setIncludes((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-zinc-500 hover:text-red-500 cursor-pointer"
                        aria-label="Remove included item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Arrival Date *
                </label>
                <input
                  required
                  type="date"
                  value={arrivalDate}
                  onChange={(e) => setArrivalDate(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-zinc-500">
                  Items within 1 month of this date are marked{" "}
                  <span className="font-bold text-red-400">
                    {isNewArrival(arrivalDate) ? "New Arrival (Active)" : "Standard"}
                  </span>
                  .
                </p>
              </div>
              <div className="flex flex-col justify-center gap-3 pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-bold uppercase text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-red-600"
                  />
                  Featured on Storefront
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold uppercase text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-red-600"
                  />
                  Active (Visible to Customers)
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-zinc-800 pt-5">
              <Link
                href="/admin/inventory?tab=inventory"
                className="rounded-lg border border-zinc-700 px-5 py-2.5 text-xs font-bold tracking-wider uppercase text-zinc-300 hover:bg-zinc-900"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-2.5 text-xs font-bold tracking-wider uppercase text-white shadow-[0_0_20px_rgba(220,38,38,0.3)] hover:bg-red-500 disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>
                  {saving
                    ? "Saving..."
                    : mode === "edit"
                    ? "Save Changes"
                    : "Create Product"}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </AdminShell>
  );
}
