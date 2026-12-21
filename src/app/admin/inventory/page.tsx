import React, { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getOwnerBackend } from "@/lib/auth/owner-guard";
import { normalizeProduct } from "@/lib/products";
import { getSiteSettings } from "@/lib/site-settings";
import { InventoryDashboard } from "@/components/InventoryDashboard";
import type { EmailSubscriber, Order, Product } from "@/lib/types";

async function InventoryLoader() {
  await connection();
  const backend = await getOwnerBackend();

  if ("error" in backend) {
    if (backend.status === 403 && isSupabaseConfigured()) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        return (
          <div className="flex min-h-screen items-center justify-center bg-[#070709] p-4">
            <div className="max-w-lg rounded-2xl border border-red-900/50 bg-[#0d0d11] p-8 text-center">
              <ShieldAlert className="mx-auto mb-4 h-12 w-12 text-red-500" />
              <h1 className="text-xl font-black text-white uppercase">
                Owner Access Required
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                Your account ({user.email}) is signed in, but not registered in{" "}
                <code className="text-red-400">public.store_owners</code>. Run
                this in the Supabase SQL Editor to grant owner permissions:
              </p>
              <pre className="mt-4 overflow-x-auto rounded-lg border border-zinc-800 bg-black p-3 text-left text-xs text-red-300">
{`insert into public.store_owners (user_id, email, full_name)
values ('${user.id}', '${user.email ?? ""}', 'Toy Soldier Owner');`}
              </pre>
              <Link
                href="/"
                className="mt-6 inline-block rounded-lg bg-red-600 px-5 py-2.5 text-xs font-bold uppercase text-white hover:bg-red-500"
              >
                Return to Storefront
              </Link>
            </div>
          </div>
        );
      }
    }

    redirect("/admin/login");
  }

  if (backend.mode === "supabase") {
    const [productsRes, ordersRes, subscribersRes, initialSettings] =
      await Promise.all([
        backend.supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),
        backend.supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
        backend.supabase
          .from("email_subscribers")
          .select("*")
          .order("created_at", { ascending: false }),
        getSiteSettings(),
      ]);

    const products: Product[] = (productsRes.data ?? []).map((p) =>
      normalizeProduct(p as Record<string, unknown>)
    );

    const orders: Order[] = (ordersRes.data ?? []).map((o) => ({
      ...o,
      total_amount: Number(o.total_amount),
    })) as Order[];

    const subscribers: EmailSubscriber[] = (subscribersRes.data ??
      []) as EmailSubscriber[];

    return (
      <InventoryDashboard
        ownerEmail={backend.email}
        authMode="supabase"
        initialProducts={products}
        initialOrders={orders}
        initialSubscribers={subscribers}
        initialSettings={initialSettings}
      />
    );
  }

  const [productsRes, ordersRes, subscribersRes, initialSettings] =
    await Promise.all([
      backend.pool.query(
        `SELECT * FROM public.products ORDER BY created_at DESC`
      ),
      backend.pool.query(
        `SELECT * FROM public.orders ORDER BY created_at DESC LIMIT 50`
      ),
      backend.pool.query(
        `SELECT * FROM public.email_subscribers ORDER BY created_at DESC`
      ),
      getSiteSettings(),
    ]);

  const products: Product[] = productsRes.rows.map((p) =>
    normalizeProduct(p as Record<string, unknown>)
  );

  const orders: Order[] = ordersRes.rows.map((o) => ({
    ...o,
    total_amount: Number(o.total_amount),
  })) as Order[];

  const subscribers: EmailSubscriber[] = subscribersRes.rows.map((s) => ({
    id: String(s.id),
    email: String(s.email),
    created_at:
      s.created_at instanceof Date
        ? s.created_at.toISOString()
        : String(s.created_at),
  }));

  return (
    <InventoryDashboard
      ownerEmail={backend.email}
      authMode="local"
      initialProducts={products}
      initialOrders={orders}
      initialSubscribers={subscribers}
      initialSettings={initialSettings}
    />
  );
}

export default function InventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070709] text-xs font-bold tracking-widest text-red-500 uppercase">
          Verifying Owner Session...
        </div>
      }
    >
      <InventoryLoader />
    </Suspense>
  );
}
