import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getLocalPgPool, isLocalPgConfigured } from "@/lib/db/local-pg";
import { getOwnerBackend } from "@/lib/auth/owner-guard";

export async function GET() {
  const auth = await getOwnerBackend();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (auth.mode === "supabase") {
    const { data, error } = await auth.supabase
      .from("email_subscribers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ subscribers: data ?? [] });
  }

  const { rows } = await auth.pool.query(
    `SELECT * FROM public.email_subscribers ORDER BY created_at DESC`
  );
  return NextResponse.json({ subscribers: rows });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = (body.email ?? "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const { error } = await supabase
        .from("email_subscribers")
        .upsert({ email }, { onConflict: "email", ignoreDuplicates: true });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ subscribed: true, email });
    }

    if (isLocalPgConfigured()) {
      const pool = getLocalPgPool();
      await pool.query(
        `INSERT INTO public.email_subscribers (email)
         VALUES ($1)
         ON CONFLICT (email) DO NOTHING`,
        [email]
      );
      return NextResponse.json({ subscribed: true, email });
    }

    return NextResponse.json({ subscribed: true, email, demo: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to subscribe" },
      { status: 500 }
    );
  }
}
