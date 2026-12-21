import React, { Suspense } from "react";
import { getActiveProducts } from "@/lib/products";
import { StorefrontClient } from "@/components/StorefrontClient";

async function StorefrontLoader() {
  const { products, usingSampleData } = await getActiveProducts();
  return (
    <StorefrontClient
      initialProducts={products}
      usingSampleData={usingSampleData}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070709] text-xs font-bold tracking-widest text-red-500 uppercase">
          Loading Toy Soldier Armory...
        </div>
      }
    >
      <StorefrontLoader />
    </Suspense>
  );
}
