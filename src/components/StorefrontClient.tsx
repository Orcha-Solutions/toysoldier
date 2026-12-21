"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  ShieldCheck,
  Truck,
  Crosshair,
  Database,
} from "lucide-react";
import { PRODUCT_CATEGORIES, type Product } from "@/lib/types";
import { formatPHP } from "@/lib/format";
import { isNewArrival } from "@/lib/arrival";
import { useCart } from "@/components/CartProvider";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { ProductVisual } from "@/components/ProductVisual";

interface StorefrontClientProps {
  initialProducts: Product[];
  usingSampleData: boolean;
}

export function StorefrontClient({
  initialProducts,
  usingSampleData,
}: StorefrontClientProps) {
  const router = useRouter();
  const { addItem } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc">(
    "featured"
  );

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) {
        setSelectedCategory(custom.detail);
      }
    };
    window.addEventListener("ts-filter-category", handler);
    return () => window.removeEventListener("ts-filter-category", handler);
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      const matchesCat =
        selectedCategory === "All"
          ? true
          : selectedCategory === "New Arrivals"
          ? isNewArrival(p.arrival_date)
          : p.category === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [initialProducts, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="flex min-h-screen flex-col bg-[#070709]">
      <Navbar />
      <CartDrawer onOrderSuccess={() => router.refresh()} />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-red-950/60 bg-gradient-to-b from-[#130608] via-[#09090c] to-[#070709] bg-tactical-grid">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-red-600/15 blur-[120px]" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-red-600/40 bg-red-950/40 px-3.5 py-1 text-[11px] font-bold tracking-[0.2em] text-red-400 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
              Tactical Airsoft Armory
            </div>
            <h1 className="mt-5 text-4xl font-black tracking-tight text-white uppercase sm:text-6xl">
              Dominate the Field with{" "}
              <span className="text-red-500">Toy Soldier</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Competition-grade AEGs, gas blowback sidearms, rugged plate
              carriers, and precision optics—engineered for reliability on every
              skirmish.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-3.5 text-xs font-bold tracking-widest text-white uppercase shadow-[0_0_25px_rgba(220,38,38,0.4)] transition-all hover:bg-red-500"
              >
                <Crosshair className="h-4 w-4" />
                Browse Armory
              </a>
            </div>
          </div>

          {/* Trust Strip */}
          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-zinc-800/80 pt-8 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-900/60 bg-red-950/30 text-red-500">
                <Crosshair className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold tracking-wider text-white uppercase">
                  Chrono Tested
                </p>
                <p className="text-xs text-zinc-500">
                  Every replica inspected before dispatch
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-900/60 bg-red-950/30 text-red-500">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold tracking-wider text-white uppercase">
                  Rapid Dispatch
                </p>
                <p className="text-xs text-zinc-500">
                  Same-day shipping on in-stock gear
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-900/60 bg-red-950/30 text-red-500">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold tracking-wider text-white uppercase">
                  90-Day Armory Warranty
                </p>
                <p className="text-xs text-zinc-500">
                  Backed by Toy Soldier tech support
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <main
        id="catalog"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8"
      >
        {usingSampleData && (
          <div className="mb-8 flex items-start gap-3 rounded-xl border border-red-900/50 bg-red-950/20 p-4 text-xs text-zinc-300">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <div>
              <span className="font-bold text-white uppercase">
                Supabase Preview Mode:
              </span>{" "}
              Showing sample Toy Soldier catalog. Add your{" "}
              <code className="text-red-400">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="text-red-400">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              in <code className="text-red-400">.env.local</code> and run{" "}
              <code className="text-red-400">supabase/schema.sql</code> to
              connect live Postgres inventory &amp; owner authentication.
            </div>
          </div>
        )}

        {/* Filters & Search */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {["All", "New Arrivals", ...PRODUCT_CATEGORIES].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                    active
                      ? "bg-red-600 text-white shadow-[0_0_15px_rgba(220,38,38,0.35)]"
                      : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-red-600/50 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rifles, SKU, gear..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pr-4 pl-9 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none sm:w-64"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "featured" | "price-asc" | "price-desc"
                )
              }
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold tracking-wider text-zinc-300 uppercase focus:border-red-500 focus:outline-none"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-16 rounded-2xl border border-zinc-800 bg-zinc-950/60 py-16 text-center">
            <p className="text-sm font-bold text-zinc-300 uppercase">
              No gear matches your filter
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSearchQuery("");
              }}
              className="mt-4 rounded-lg border border-red-600/50 px-4 py-2 text-xs font-bold text-red-400 uppercase hover:bg-red-600 hover:text-white cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const lowStock = product.stock > 0 && product.stock <= 5;

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#0d0d11] transition-all duration-300 hover:border-red-600/60 hover:shadow-[0_0_30px_rgba(220,38,38,0.12)]"
                >
                  <Link href={`/products/${product.slug}`} className="relative block">
                    <ProductVisual
                      imageUrl={product.image_url}
                      name={product.name}
                      category={product.category}
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {isNewArrival(product.arrival_date) && (
                        <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                          New Arrival
                        </span>
                      )}
                      {product.featured && (
                        <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                          Featured
                        </span>
                      )}
                      {product.fps && (
                        <span className="rounded border border-zinc-700 bg-black/80 px-2 py-0.5 text-[10px] font-bold tracking-wider text-zinc-200 uppercase">
                          {product.fps} FPS
                        </span>
                      )}
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between text-[11px] font-bold tracking-wider uppercase">
                      <span className="text-red-500">{product.category}</span>
                      <span className="font-mono text-zinc-500">
                        {product.sku}
                      </span>
                    </div>

                    <Link href={`/products/${product.slug}`}>
                      <h3 className="mt-1.5 text-lg font-bold text-white transition-colors group-hover:text-red-400">
                        {product.name}
                      </h3>
                    </Link>

                    <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-zinc-400">
                      {product.description}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-zinc-800/80 pt-4">
                      <div>
                        <span className="block text-xl font-black text-white">
                          {formatPHP(product.price)}
                        </span>
                        <span
                          className={`text-[11px] font-bold uppercase ${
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
                            ? `Only ${product.stock} left`
                            : `${product.stock} in stock`}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addItem(product, 1)}
                        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold tracking-wider text-white uppercase transition-all hover:bg-red-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 cursor-pointer"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        <span>{outOfStock ? "Sold Out" : "Add"}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 bg-black py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()}{" "}
            <span className="font-bold text-white">TOY SOLDIER</span> Airsoft
            Shop. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
