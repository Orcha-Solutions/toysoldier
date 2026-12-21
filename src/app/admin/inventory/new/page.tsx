import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getOwnerBackend } from "@/lib/auth/owner-guard";
import { ProductFormClient } from "@/components/ProductFormClient";

async function NewProductLoader() {
  await connection();
  const backend = await getOwnerBackend();
  if ("error" in backend) {
    redirect("/admin/login");
  }

  return (
    <ProductFormClient
      mode="create"
      ownerEmail={backend.email}
      authMode={backend.mode}
    />
  );
}

export default function NewProductPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070709] text-xs font-bold tracking-widest text-red-500 uppercase">
          Loading Product Editor...
        </div>
      }
    >
      <NewProductLoader />
    </Suspense>
  );
}
