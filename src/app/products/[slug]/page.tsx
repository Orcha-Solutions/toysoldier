import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/products";
import { ProductDetailClient } from "@/components/ProductDetailClient";

async function ProductLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return <ProductDetailClient product={product} />;
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070709] text-xs font-bold tracking-widest text-red-500 uppercase">
          Loading Armory Item...
        </div>
      }
    >
      <ProductLoader params={params} />
    </Suspense>
  );
}
