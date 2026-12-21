"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  Database,
  Sparkles,
} from "lucide-react";
import { PRODUCT_CATEGORIES, type Product } from "@/lib/types";
import { formatPHP } from "@/lib/format";
import { isNewArrival } from "@/lib/arrival";
import { useCart } from "@/components/CartProvider";
import { Navbar } from "@/components/Navbar";
import { CartDrawer } from "@/components/CartDrawer";
import { HeroCarousel } from "@/components/HeroCarousel";
import { ProductVisual } from "@/components/ProductVisual";
import { Footer } from "@/components/Footer";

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

      <HeroCarousel
        products={initialProducts}
        onFilterCategory={(cat) => setSelectedCategory(cat)}
        onAddToCart={(product) => addItem(product, 1)}
      />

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
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                    active
                      ? "bg-red-600 text-white shadow-[0_0_15px_rgba(220,38,38,0.35)]"
                      : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-red-600/50 hover:text-white"
                  }`}
                >
                  {cat === "New Arrivals" && (
                    <Sparkles className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                  )}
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
                        <span className="badge-sparkle inline-flex items-center gap-1 rounded bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 px-2 py-0.5 text-[10px] font-black tracking-wider text-white uppercase">
                          <Sparkles className="h-3 w-3 animate-pulse" />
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
                    <Link href={`/products/${product.slug}`}>
                      <h3 className="text-lg font-bold text-white transition-colors group-hover:text-red-400">
                        {product.name}
                      </h3>
                    </Link>

                    <div className="mt-1 flex items-center justify-between text-[11px] font-bold tracking-wider uppercase">
                      <span className="text-red-500">{product.category}</span>
                      <span className="font-mono text-zinc-500">
                        {product.sku}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-zinc-400">
                      {product.description.replace(/<[^>]+>/g, " ").trim()}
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

      <Footer />
    </div>
  );
}
