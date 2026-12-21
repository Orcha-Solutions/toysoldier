import type { SupabaseClient } from "@supabase/supabase-js";
import type { Pool } from "pg";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getLocalPgPool, isLocalPgConfigured } from "@/lib/db/local-pg";
import { getLocalOwnerSession } from "@/lib/auth/local-session";

export type OwnerBackend =
  | { mode: "supabase"; supabase: SupabaseClient; email: string }
  | { mode: "local"; pool: Pool; email: string }
  | { error: string; status: 401 | 403 | 503 };

export async function getOwnerBackend(): Promise<OwnerBackend> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { error: "Unauthorized", status: 401 };
    }

    const { data: owner } = await supabase
      .from("store_owners")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!owner) {
      return { error: "Forbidden: owner access required", status: 403 };
    }

    return {
      mode: "supabase",
      supabase,
      email: user.email ?? "Owner",
    };
  }

  if (isLocalPgConfigured()) {
    const session = await getLocalOwnerSession();
    if (!session) {
      return { error: "Unauthorized", status: 401 };
    }

    return {
      mode: "local",
      pool: getLocalPgPool(),
      email: session.email,
    };
  }

  return { error: "No database backend configured", status: 503 };
}
