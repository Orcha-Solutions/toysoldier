"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Pencil,
  Trash2,
  Package,
  AlertTriangle,
  DollarSign,
  Layers,
  Search,
  ShoppingCart,
  TrendingUp,
  Sparkles,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatPHP } from "@/lib/format";
import { isNewArrival } from "@/lib/arrival";
import { AdminShell, type AdminNavSection } from "@/components/AdminShell";
import {
  PRODUCT_CATEGORIES,
  type Order,
  type OrderStatus,
  type Product,
} from "@/lib/types";

interface InventoryDashboardProps {
  ownerEmail: string;
  authMode: "supabase" | "local";
  initialProducts: Product[];
  initialOrders: Order[];
}

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "completed",
  "cancelled",
];

type SortKey = "sku" | "name" | "category" | "price" | "stock" | "is_active";
type SortDir = "asc" | "desc";

function parseTab(param: string | null): AdminNavSection {
  if (param === "inventory" || param === "reports" || param === "dashboard") {
    return param;
  }
  return "dashboard";
}

export function InventoryDashboard({
  ownerEmail,
  authMode,
  initialProducts,
  initialOrders,
}: InventoryDashboardProps) {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [activeNav, setActiveNav] = useState<AdminNavSection>(() =>
    parseTab(searchParams.get("tab"))
  );

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const stats = useMemo(() => {
    const totalSkus = products.length;
    const totalUnits = products.reduce((s, p) => s + p.stock, 0);
    const lowStockItems = products.filter((p) => p.stock <= 5);
    const inventoryValue = products.reduce(
      (s, p) => s + p.price * p.stock,
      0
    );
    const totalRevenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((s, o) => s + o.total_amount, 0);
    const pendingOrders = orders.filter(
      (o) => o.status === "pending" || o.status === "processing"
    ).length;
    const completedOrders = orders.filter(
      (o) => o.status === "completed"
    ).length;

    return {
      totalSkus,
      totalUnits,
      lowStockItems,
      inventoryValue,
      totalRevenue,
      pendingOrders,
      completedOrders,
    };
  }, [products, orders]);

  const categoryBreakdown = useMemo(() => {
    return PRODUCT_CATEGORIES.map((category) => {
      const items = products.filter((p) => p.category === category);
      const units = items.reduce((s, p) => s + p.stock, 0);
      const value = items.reduce((s, p) => s + p.price * p.stock, 0);
      const share =
        stats.inventoryValue > 0 ? (value / stats.inventoryValue) * 100 : 0;
      return {
        category,
        skus: items.length,
        units,
        value,
        share,
      };
    });
  }, [products, stats.inventoryValue]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatch =
        categoryFilter === "All" || p.category === categoryFilter;
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return catMatch && qMatch;
    });

    return [...list].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortKey === "price" || sortKey === "stock") {
        return (a[sortKey] - b[sortKey]) * dir;
      }
      if (sortKey === "is_active") {
        return (Number(a.is_active) - Number(b.is_active)) * dir;
      }
      return String(a[sortKey]).localeCompare(String(b[sortKey])) * dir;
    });
  }, [products, search, categoryFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, safePage, pageSize]);

  const handleSort = (key: SortKey) => {
    setPage(1);
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-zinc-600" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-red-500" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-red-500" />
    );
  };

  const handleQuickStock = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
    );

    const res = await fetch(`/api/inventory/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock: nextStock }),
    });

    if (!res.ok) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, stock: product.stock } : p
        )
      );
    }
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`Delete "${product.name}" (${product.sku})?`)) return;

    const res = await fetch(`/api/inventory/${product.id}`, {
      method: "DELETE",
    });

    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  };

  const sectionTitle =
    activeNav === "dashboard"
      ? "Dashboard"
      : activeNav === "inventory"
      ? "Inventory"
      : "Reports";

  return (
    <AdminShell
      ownerEmail={ownerEmail}
      authMode={authMode}
      activeNav={activeNav}
      breadcrumb={`Toy Soldier / ${sectionTitle}`}
      title={sectionTitle}
      onSelectNav={setActiveNav}
    >
      {activeNav === "dashboard" && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-5">
              <div className="flex items-center justify-between text-xs font-bold tracking-wider text-zinc-400 uppercase">
                <span>Total SKUs</span>
                <Layers className="h-4 w-4 text-red-500" />
              </div>
              <p className="mt-2 text-3xl font-black text-white">
                {stats.totalSkus}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-5">
              <div className="flex items-center justify-between text-xs font-bold tracking-wider text-zinc-400 uppercase">
                <span>Units in Stock</span>
                <Package className="h-4 w-4 text-red-500" />
              </div>
              <p className="mt-2 text-3xl font-black text-white">
                {stats.totalUnits}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-5">
              <div className="flex items-center justify-between text-xs font-bold tracking-wider text-zinc-400 uppercase">
                <span>Low / Out of Stock</span>
                <AlertTriangle className="h-4 w-4 text-amber-400" />
              </div>
              <p className="mt-2 text-3xl font-black text-amber-400">
                {stats.lowStockItems.length}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-5">
              <div className="flex items-center justify-between text-xs font-bold tracking-wider text-zinc-400 uppercase">
                <span>Inventory Value</span>
                <DollarSign className="h-4 w-4 text-red-500" />
              </div>
              <p className="mt-2 text-3xl font-black text-white">
                {formatPHP(stats.inventoryValue)}
              </p>
            </div>
          </div>

          {/* Dashboard Two-Column Panels */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Category Stock Distribution */}
            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-black tracking-wider text-white uppercase">
                  Stock Value by Category
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveNav("reports")}
                  className="text-xs font-bold text-red-400 hover:text-red-300 cursor-pointer"
                >
                  View Reports →
                </button>
              </div>
              <div className="space-y-4">
                {categoryBreakdown.map((row) => (
                  <div key={row.category}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-bold text-zinc-200">
                        {row.category}
                      </span>
                      <span className="text-zinc-400">
                        {row.units} units •{" "}
                        <span className="font-bold text-white">
                          {formatPHP(row.value)}
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-red-700 to-red-500"
                        style={{ width: `${Math.max(4, row.share)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Low Stock Alerts */}
            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-black tracking-wider text-white uppercase">
                  Low Stock Alerts (≤ 5)
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveNav("inventory")}
                  className="text-xs font-bold text-red-400 hover:text-red-300 cursor-pointer"
                >
                  Manage Inventory →
                </button>
              </div>
              {stats.lowStockItems.length === 0 ? (
                <p className="py-10 text-center text-xs text-zinc-500">
                  All SKUs are well stocked.
                </p>
              ) : (
                <div className="space-y-3">
                  {stats.lowStockItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-950/70 px-4 py-3"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate text-sm font-bold text-white">
                          {item.name}
                        </p>
                        <p className="font-mono text-[11px] text-zinc-500">
                          {item.sku} • {item.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs font-black uppercase ${
                            item.stock === 0
                              ? "text-red-500"
                              : "text-amber-400"
                          }`}
                        >
                          {item.stock} left
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickStock(item, 1)}
                          className="rounded-lg border border-red-600/50 bg-red-600/15 px-2.5 py-1 text-xs font-bold text-red-400 hover:bg-red-600 hover:text-white cursor-pointer"
                        >
                          +1 Restock
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeNav === "inventory" && (
        <div>
          {/* Search & Filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by SKU or product name..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pr-4 pl-9 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-bold tracking-wider text-zinc-300 uppercase focus:border-red-500 focus:outline-none"
              >
                <option value="All">All Categories</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Rows per page"
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold tracking-wider text-zinc-300 uppercase focus:border-red-500 focus:outline-none"
              >
                {[5, 10, 25, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} / page
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Inventory Table */}
          <div className="mt-5 overflow-x-auto rounded-2xl border border-zinc-800 bg-[#0d0d11]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-950/80 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                <tr>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("sku")}
                      className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                    >
                      SKU {renderSortIcon("sku")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                    >
                      Product {renderSortIcon("name")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("category")}
                      className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                    >
                      Category {renderSortIcon("category")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("price")}
                      className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                    >
                      Price {renderSortIcon("price")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("stock")}
                      className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                    >
                      Stock {renderSortIcon("stock")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("is_active")}
                      className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
                    >
                      Status {renderSortIcon("is_active")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {paginatedProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-zinc-900/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-400">
                      {product.sku}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-white">
                          {product.name}
                        </span>
                        {isNewArrival(product.arrival_date) && (
                          <span className="badge-sparkle inline-flex items-center gap-1 rounded bg-gradient-to-r from-emerald-600 to-teal-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            <Sparkles className="h-2.5 w-2.5 animate-pulse" />
                            New Arrival
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-zinc-500">
                        {product.fps ? `${product.fps} FPS • ` : ""}
                        Arrived {product.arrival_date}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-zinc-300">
                      {product.category}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-white">
                      {formatPHP(product.price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickStock(product, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-xs font-bold text-zinc-300 hover:border-red-500 hover:text-white cursor-pointer"
                        >
                          -
                        </button>
                        <span
                          className={`w-8 text-center font-bold ${
                            product.stock === 0
                              ? "text-red-500"
                              : product.stock <= 5
                              ? "text-amber-400"
                              : "text-white"
                          }`}
                        >
                          {product.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickStock(product, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded border border-zinc-700 bg-zinc-900 text-xs font-bold text-zinc-300 hover:border-red-500 hover:text-white cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          product.is_active
                            ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800/50"
                            : "bg-zinc-900 text-zinc-500 border border-zinc-800"
                        }`}
                      >
                        {product.is_active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/inventory/${product.id}/edit`}
                          className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:border-red-500/60 hover:text-white"
                          title="Edit product"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:border-red-600 hover:text-red-500 cursor-pointer"
                          title="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-zinc-400 sm:flex-row">
            <p>
              Showing{" "}
              <span className="font-bold text-white">
                {filteredProducts.length === 0
                  ? 0
                  : (safePage - 1) * pageSize + 1}
              </span>
              –
              <span className="font-bold text-white">
                {Math.min(safePage * pageSize, filteredProducts.length)}
              </span>{" "}
              of{" "}
              <span className="font-bold text-white">
                {filteredProducts.length}
              </span>{" "}
              products
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-bold uppercase text-zinc-300 hover:border-red-600/60 hover:text-white disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`h-8 min-w-8 rounded-lg px-2 text-xs font-bold cursor-pointer ${
                    p === safePage
                      ? "bg-red-600 text-white"
                      : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                  }`}
                >
                  {p}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-bold uppercase text-zinc-300 hover:border-red-600/60 hover:text-white disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {activeNav === "reports" && (
        <div className="space-y-6">
          {/* Sales & Order Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-5">
              <div className="flex items-center justify-between text-xs font-bold tracking-wider text-zinc-400 uppercase">
                <span>Total Orders</span>
                <ShoppingCart className="h-4 w-4 text-red-500" />
              </div>
              <p className="mt-2 text-3xl font-black text-white">
                {orders.length}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-5">
              <div className="flex items-center justify-between text-xs font-bold tracking-wider text-zinc-400 uppercase">
                <span>Gross Sales</span>
                <TrendingUp className="h-4 w-4 text-red-500" />
              </div>
              <p className="mt-2 text-3xl font-black text-white">
                {formatPHP(stats.totalRevenue)}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-5">
              <div className="flex items-center justify-between text-xs font-bold tracking-wider text-zinc-400 uppercase">
                <span>Pending / Processing</span>
                <AlertTriangle className="h-4 w-4 text-amber-400" />
              </div>
              <p className="mt-2 text-3xl font-black text-amber-400">
                {stats.pendingOrders}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-5">
              <div className="flex items-center justify-between text-xs font-bold tracking-wider text-zinc-400 uppercase">
                <span>Completed Orders</span>
                <Package className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 text-3xl font-black text-emerald-400">
                {stats.completedOrders}
              </p>
            </div>
          </div>

          {/* Category Valuation Report */}
          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-[#0d0d11]">
            <div className="border-b border-zinc-800 px-5 py-4">
              <h2 className="text-sm font-black tracking-wider text-white uppercase">
                Inventory Valuation Report
              </h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-950/80 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">SKUs</th>
                  <th className="px-5 py-3">Units</th>
                  <th className="px-5 py-3">Total Value</th>
                  <th className="px-5 py-3">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {categoryBreakdown.map((row) => (
                  <tr key={row.category} className="hover:bg-zinc-900/40">
                    <td className="px-5 py-3 font-bold text-white">
                      {row.category}
                    </td>
                    <td className="px-5 py-3 text-zinc-300">{row.skus}</td>
                    <td className="px-5 py-3 text-zinc-300">{row.units}</td>
                    <td className="px-5 py-3 font-bold text-white">
                      {formatPHP(row.value)}
                    </td>
                    <td className="px-5 py-3 text-xs font-bold text-red-400">
                      {row.share.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Orders Report & Status Management */}
          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-[#0d0d11]">
            <div className="border-b border-zinc-800 px-5 py-4">
              <h2 className="text-sm font-black tracking-wider text-white uppercase">
                Orders Report
              </h2>
            </div>
            {orders.length === 0 ? (
              <div className="py-12 text-center text-sm text-zinc-500">
                No customer orders recorded yet.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-950/80 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Order ID</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Address</th>
                    <th className="px-5 py-3.5">Total</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-zinc-900/40">
                      <td className="px-5 py-3.5 font-mono text-xs text-red-400">
                        {order.id.slice(0, 8)}...
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-white">
                          {order.customer_name}
                        </div>
                        <div className="text-xs text-zinc-400">
                          {order.customer_email}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-zinc-400 max-w-xs truncate">
                        {order.shipping_address}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-white">
                        {formatPHP(order.total_amount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleOrderStatus(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-bold uppercase text-white focus:border-red-500 focus:outline-none"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
