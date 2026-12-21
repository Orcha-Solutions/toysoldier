import React, { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getOwnerBackend } from "@/lib/auth/owner-guard";
import { normalizeProduct } from "@/lib/products";
import { ProductFormClient } from "@/components/ProductFormClient";
import type { Product } from "@/lib/types";

async function EditProductLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const backend = await getOwnerBackend();
  if ("error" in backend) {
    redirect("/admin/login");
  }

  const { id } = await params;
  let product: Product | null = null;

  if (backend.mode === "supabase") {
    const { data } = await backend.supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (data) {
      product = normalizeProduct(data as Record<string, unknown>);
    }
  } else {
    const { rows } = await backend.pool.query(
      `SELECT * FROM public.products WHERE id = $1 LIMIT 1`,
      [id]
    );
    if (rows[0]) {
      product = normalizeProduct(rows[0] as Record<string, unknown>);
    }
  }

  if (!product) {
    notFound();
  }

  return (
    <ProductFormClient
      mode="edit"
      ownerEmail={backend.email}
      authMode={backend.mode}
      initialProduct={product}
    />
  );
}

export default function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070709] text-xs font-bold tracking-widest text-red-500 uppercase">
          Loading Product...
        </div>
      }
    >
      <EditProductLoader params={params} />
    </Suspense>
  );
}
