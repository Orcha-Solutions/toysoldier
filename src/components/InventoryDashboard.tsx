"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  Save,
  CheckCircle2,
  Mail,
  Copy,
  Calendar,
} from "lucide-react";
import { formatPHP } from "@/lib/format";
import { isNewArrival } from "@/lib/arrival";
import { AdminShell, type AdminNavSection } from "@/components/AdminShell";
import {
  PRODUCT_CATEGORIES,
  type EmailSubscriber,
  type Order,
  type OrderStatus,
  type Product,
  type SiteSettings,
} from "@/lib/types";

interface InventoryDashboardProps {
  ownerEmail: string;
  authMode: "supabase" | "local";
  initialProducts: Product[];
  initialOrders: Order[];
  initialSubscribers: EmailSubscriber[];
  initialSettings: SiteSettings;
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
  if (
    param === "inventory" ||
    param === "reports" ||
    param === "dashboard" ||
    param === "emails" ||
    param === "cms"
  ) {
    return param;
  }
  return "dashboard";
}

export function InventoryDashboard({
  ownerEmail,
  authMode,
  initialProducts,
  initialOrders,
  initialSubscribers,
  initialSettings,
}: InventoryDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [subscribers, setSubscribers] =
    useState<EmailSubscriber[]>(initialSubscribers);
  const [emailSearch, setEmailSearch] = useState("");
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [activeNav, setActiveNav] = useState<AdminNavSection>(() =>
    parseTab(searchParams.get("tab"))
  );

  const handleSelectNav = (section: AdminNavSection) => {
    setActiveNav(section);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/admin/inventory?tab=${section}`);
    }
  };

  // Dashboard date range filter
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Mini CMS state
  const [cmsForm, setCmsForm] = useState<SiteSettings>(initialSettings);
  const [cmsSaving, setCmsSaving] = useState(false);
  const [cmsSaved, setCmsSaved] = useState(false);
  const [cmsError, setCmsError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const applyPreset = (days: number | "month" | "all") => {
    if (days === "all") {
      setDateFrom("");
      setDateTo("");
      return;
    }
    const now = new Date();
    const toStr = now.toISOString().slice(0, 10);
    if (days === "month") {
      const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      setDateFrom(firstOfMonth.toISOString().slice(0, 10));
      setDateTo(toStr);
      return;
    }
    const from = new Date(now);
    from.setDate(from.getDate() - days);
    setDateFrom(from.toISOString().slice(0, 10));
    setDateTo(toStr);
  };

  const dashboardProducts = useMemo(() => {
    if (!dateFrom && !dateTo) return products;
    return products.filter((p) => {
      const d = p.arrival_date?.slice(0, 10) ?? "";
      if (!d) return false;
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [products, dateFrom, dateTo]);

  const dashboardOrders = useMemo(() => {
    if (!dateFrom && !dateTo) return orders;
    return orders.filter((o) => {
      const d = o.created_at?.slice(0, 10) ?? "";
      if (!d) return false;
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [orders, dateFrom, dateTo]);

  const stats = useMemo(() => {
    const totalSkus = dashboardProducts.length;
    const totalUnits = dashboardProducts.reduce((s, p) => s + p.stock, 0);
    const lowStockItems = dashboardProducts.filter((p) => p.stock <= 5);
    const inventoryValue = dashboardProducts.reduce(
      (s, p) => s + p.price * p.stock,
      0
    );
    const totalRevenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((s, o) => s + o.total_amount, 0);
    const rangeRevenue = dashboardOrders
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
      rangeRevenue,
      pendingOrders,
      completedOrders,
    };
  }, [dashboardProducts, dashboardOrders, orders]);

  const categoryBreakdown = useMemo(() => {
    return PRODUCT_CATEGORIES.map((category) => {
      const items = dashboardProducts.filter((p) => p.category === category);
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
  }, [dashboardProducts, stats.inventoryValue]);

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

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    setCmsSaving(true);
    setCmsSaved(false);
    setCmsError(null);

    try {
      const res = await fetch("/api/site-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cmsForm),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save site settings");
      }
      setCmsSaved(true);
      router.refresh();
    } catch (err) {
      setCmsError(
        err instanceof Error ? err.message : "Failed to save site settings"
      );
    } finally {
      setCmsSaving(false);
    }
  };

  const filteredSubscribers = useMemo(() => {
    const q = emailSearch.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((s) => s.email.toLowerCase().includes(q));
  }, [subscribers, emailSearch]);

  const handleDeleteSubscriber = async (sub: EmailSubscriber) => {
    if (!confirm(`Remove "${sub.email}" from the email list?`)) return;
    const res = await fetch(`/api/subscribers/${sub.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSubscribers((prev) => prev.filter((s) => s.id !== sub.id));
    }
  };

  const handleCopyAllEmails = async () => {
    const list = filteredSubscribers.map((s) => s.email).join(", ");
    if (!list) return;
    await navigator.clipboard.writeText(list);
    setCopiedEmails(true);
    setTimeout(() => setCopiedEmails(false), 2000);
  };

  const sectionTitle =
    activeNav === "dashboard"
      ? "Dashboard"
      : activeNav === "inventory"
      ? "Inventory"
      : activeNav === "reports"
      ? "Reports"
      : activeNav === "emails"
      ? "Emails"
      : "Site CMS";

  return (
    <AdminShell
      ownerEmail={ownerEmail}
      authMode={authMode}
      activeNav={activeNav}
      breadcrumb={`Toy Soldier / ${sectionTitle}`}
      title={sectionTitle}
      onSelectNav={handleSelectNav}
    >
      {activeNav === "dashboard" && (
        <div className="space-y-6">
          {/* Date Range Filter Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-[#0d0d11] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-zinc-400 uppercase mr-1">
                <Calendar className="h-4 w-4 text-red-500" />
                Date Range:
              </span>
              <button
                type="button"
                onClick={() => applyPreset("all")}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase cursor-pointer ${
                  !dateFrom && !dateTo
                    ? "bg-red-600 text-white"
                    : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                }`}
              >
                All Time
              </button>
              <button
                type="button"
                onClick={() => applyPreset(7)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-bold uppercase text-zinc-400 hover:border-red-600/50 hover:text-white cursor-pointer"
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => applyPreset(30)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-bold uppercase text-zinc-400 hover:border-red-600/50 hover:text-white cursor-pointer"
              >
                Last 30 Days
              </button>
              <button
                type="button"
                onClick={() => applyPreset("month")}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-bold uppercase text-zinc-400 hover:border-red-600/50 hover:text-white cursor-pointer"
              >
                This Month
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Date from"
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none"
              />
              <span className="text-xs text-zinc-500">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Date to"
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none"
              />
              {(dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => applyPreset("all")}
                  className="rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs font-bold uppercase text-zinc-400 hover:text-white cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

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
                  onClick={() => handleSelectNav("reports")}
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
                  onClick={() => handleSelectNav("inventory")}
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

      {activeNav === "emails" && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                value={emailSearch}
                onChange={(e) => setEmailSearch(e.target.value)}
                placeholder="Search subscriber emails..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2 pr-4 pl-9 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold text-zinc-300 uppercase">
                <Mail className="h-3.5 w-3.5 text-red-500" />
                {subscribers.length} Subscribers
              </span>
              <button
                type="button"
                disabled={filteredSubscribers.length === 0}
                onClick={handleCopyAllEmails}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold tracking-wider text-white uppercase hover:bg-red-500 disabled:opacity-40 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedEmails ? "Copied!" : "Copy All"}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-[#0d0d11]">
            {filteredSubscribers.length === 0 ? (
              <div className="py-14 text-center text-sm text-zinc-500">
                No email subscribers yet.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-950/80 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Email Address</th>
                    <th className="px-5 py-3.5">Subscribed Date</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {filteredSubscribers.map((sub) => (
                    <tr
                      key={sub.id}
                      className="hover:bg-zinc-900/40 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-medium text-white">
                        {sub.email}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-zinc-400">
                        {sub.created_at.slice(0, 10)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteSubscriber(sub)}
                          className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:border-red-600 hover:text-red-500 cursor-pointer"
                          title="Remove subscriber"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeNav === "cms" && (
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border border-zinc-800 bg-[#0d0d11] p-6 sm:p-8">
            <div className="mb-6 border-b border-zinc-800 pb-4">
              <h2 className="text-xl font-black tracking-wide text-white uppercase">
                Storefront Mini CMS
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Customize your header logo, footer description, contact numbers,
                and social media links.
              </p>
            </div>

            {cmsError && (
              <div className="mb-5 rounded-xl border border-red-500/50 bg-red-950/40 p-3.5 text-xs text-red-200">
                {cmsError}
              </div>
            )}

            {cmsSaved && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-950/40 p-3.5 text-xs font-semibold text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>Site settings saved and published to the storefront.</span>
              </div>
            )}

            <form onSubmit={handleSaveCms} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Header Logo Image URL (Optional)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="url"
                    value={cmsForm.logo_url ?? ""}
                    onChange={(e) =>
                      setCmsForm({
                        ...cmsForm,
                        logo_url: e.target.value || null,
                      })
                    }
                    placeholder="https://example.com/logo.png (leave blank for default icon)"
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-red-500 focus:outline-none"
                  />
                  {cmsForm.logo_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cmsForm.logo_url}
                      alt="Logo preview"
                      className="h-10 w-10 rounded-lg border border-zinc-700 object-cover bg-zinc-950"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                  Footer Description
                </label>
                <textarea
                  rows={3}
                  value={cmsForm.footer_description}
                  onChange={(e) =>
                    setCmsForm({
                      ...cmsForm,
                      footer_description: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                    Landline Number
                  </label>
                  <input
                    value={cmsForm.landline}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, landline: e.target.value })
                    }
                    placeholder="(02) 8555-0192"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold tracking-wider text-zinc-400 uppercase">
                    Mobile / Phone Number
                  </label>
                  <input
                    value={cmsForm.mobile_phone}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, mobile_phone: e.target.value })
                    }
                    placeholder="+63 917 555 0148"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                <p className="text-xs font-bold tracking-wider text-zinc-300 uppercase">
                  Footer Social Media Links
                </p>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-zinc-400">
                    Facebook URL
                  </label>
                  <input
                    type="url"
                    value={cmsForm.facebook_url}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, facebook_url: e.target.value })
                    }
                    placeholder="https://facebook.com/toysoldier"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-zinc-400">
                    TikTok URL
                  </label>
                  <input
                    type="url"
                    value={cmsForm.tiktok_url}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, tiktok_url: e.target.value })
                    }
                    placeholder="https://tiktok.com/@toysoldier"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-zinc-400">
                    YouTube URL
                  </label>
                  <input
                    type="url"
                    value={cmsForm.youtube_url}
                    onChange={(e) =>
                      setCmsForm({ ...cmsForm, youtube_url: e.target.value })
                    }
                    placeholder="https://youtube.com/@toysoldier"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-white focus:border-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end border-t border-zinc-800 pt-5">
                <button
                  type="submit"
                  disabled={cmsSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-2.5 text-xs font-bold tracking-wider uppercase text-white shadow-[0_0_20px_rgba(220,38,38,0.3)] hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>{cmsSaving ? "Saving..." : "Save Site Settings"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
