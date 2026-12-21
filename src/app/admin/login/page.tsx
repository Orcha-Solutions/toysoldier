import React, { Suspense } from "react";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isLocalPgConfigured } from "@/lib/db/local-pg";
import { getLocalAdminCredentials } from "@/lib/auth/local-session";
import { OwnerLoginClient } from "@/components/OwnerLoginClient";

async function LoginLoader() {
  await connection();
  const authBackend = isSupabaseConfigured()
    ? "supabase"
    : isLocalPgConfigured()
    ? "local"
    : "none";
  const defaultLocalEmail = getLocalAdminCredentials().email;

  return (
    <OwnerLoginClient
      authBackend={authBackend}
      defaultLocalEmail={defaultLocalEmail}
    />
  );
}

export default function OwnerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070709] text-xs font-bold tracking-widest text-red-500 uppercase">
          Loading Owner Portal...
        </div>
      }
    >
      <LoginLoader />
    </Suspense>
  );
}
