"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Crosshair,
  Plus,
  LogOut,
  ExternalLink,
  Package,
  LayoutDashboard,
  BarChart3,
  Mail,
  SlidersHorizontal,
  Menu,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";

export type AdminNavSection =
  | "dashboard"
  | "inventory"
  | "reports"
  | "emails"
  | "cms";

const NAV_ITEMS: Array<{
  id: AdminNavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "inventory", label: "Inventory", icon: Package },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "emails", label: "Emails", icon: Mail },
  { id: "cms", label: "Site CMS", icon: SlidersHorizontal },
];

interface AdminShellProps {
  ownerEmail: string;
  authMode: "supabase" | "local";
  activeNav: AdminNavSection;
  breadcrumb: string;
  title: string;
  onSelectNav?: (section: AdminNavSection) => void;
  showAddButton?: boolean;
  children: React.ReactNode;
}

export function AdminShell({
  ownerEmail,
  authMode,
  activeNav,
  breadcrumb,
  title,
  onSelectNav,
  showAddButton = true,
  children,
}: AdminShellProps) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    if (authMode === "supabase") {
      const supabase = createClient();
      await supabase.auth.signOut();
    } else {
      await fetch("/api/auth/local-logout", { method: "POST" });
    }
    router.push("/admin/login");
    router.refresh();
  };

  const handleNavClick = (id: AdminNavSection) => {
    setSidebarOpen(false);
    if (onSelectNav) {
      onSelectNav(id);
    } else {
      router.push(`/admin/inventory?tab=${id}`);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#070709] text-zinc-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col overflow-hidden border-r border-red-950/60 bg-[#0b0b0f] transition-transform duration-200 lg:sticky lg:top-0 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-zinc-800/80 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 text-white shadow-[0_0_16px_rgba(220,38,38,0.35)]">
              <Crosshair className="h-5 w-5" />
            </div>
            <div className="leading-none">
              <span className="block text-sm font-black tracking-wider text-white uppercase">
                TOY <span className="text-red-500">SOLDIER</span>
              </span>
              <span className="mt-0.5 block text-[10px] font-bold tracking-[0.2em] text-zinc-500 uppercase">
                Owner Console
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-zinc-400 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 space-y-1.5 px-3 py-5">
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[0.22em] text-zinc-500 uppercase">
            Menu
          </p>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavClick(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                  active
                    ? "bg-red-600 text-white shadow-[0_0_20px_rgba(220,38,38,0.3)]"
                    : "text-zinc-400 hover:bg-zinc-900/80 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="space-y-2 border-t border-zinc-800/80 p-4">
          <Link
            href="/"
            className="flex w-full items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs font-bold tracking-wider text-zinc-300 uppercase transition-colors hover:border-red-600/50 hover:text-white"
          >
            <ExternalLink className="h-4 w-4 text-red-500" />
            <span>View Storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-xl border border-red-900/50 bg-red-950/20 px-3.5 py-2.5 text-xs font-bold tracking-wider text-red-300 uppercase transition-colors hover:bg-red-600 hover:text-white cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-red-950/50 bg-[#0b0b0f]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-zinc-800 p-2 text-zinc-300 hover:text-white lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[10px] font-bold tracking-[0.2em] text-zinc-500 uppercase">
                {breadcrumb}
              </p>
              <h1 className="text-base font-black tracking-wide text-white uppercase">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {showAddButton && (
              <Link
                href="/admin/inventory/new"
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold tracking-wider text-white uppercase shadow-[0_0_16px_rgba(220,38,38,0.3)] hover:bg-red-500"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add Product</span>
              </Link>
            )}
            <div className="hidden md:flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-medium text-zinc-300">{ownerEmail}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-7 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
