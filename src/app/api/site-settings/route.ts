import { NextResponse } from "next/server";
import { getOwnerBackend } from "@/lib/auth/owner-guard";
import { getSiteSettings } from "@/lib/site-settings";

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const auth = await getOwnerBackend();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const logo_url = body.logo_url ? String(body.logo_url).trim() : null;
    const footer_description = String(body.footer_description ?? "").trim();
    const landline = String(body.landline ?? "").trim();
    const mobile_phone = String(body.mobile_phone ?? "").trim();
    const facebook_url = String(body.facebook_url ?? "").trim();
    const tiktok_url = String(body.tiktok_url ?? "").trim();
    const youtube_url = String(body.youtube_url ?? "").trim();

    if (auth.mode === "supabase") {
      const { data, error } = await auth.supabase
        .from("site_settings")
        .upsert({
          id: 1,
          logo_url,
          footer_description,
          landline,
          mobile_phone,
          facebook_url,
          tiktok_url,
          youtube_url,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({ settings: data });
    }

    const { rows } = await auth.pool.query(
      `INSERT INTO public.site_settings
         (id, logo_url, footer_description, landline, mobile_phone, facebook_url, tiktok_url, youtube_url, updated_at)
       VALUES (1, $1, $2, $3, $4, $5, $6, $7, now())
       ON CONFLICT (id) DO UPDATE SET
         logo_url = excluded.logo_url,
         footer_description = excluded.footer_description,
         landline = excluded.landline,
         mobile_phone = excluded.mobile_phone,
         facebook_url = excluded.facebook_url,
         tiktok_url = excluded.tiktok_url,
         youtube_url = excluded.youtube_url,
         updated_at = now()
       RETURNING *`,
      [
        logo_url,
        footer_description,
        landline,
        mobile_phone,
        facebook_url,
        tiktok_url,
        youtube_url,
      ]
    );

    return NextResponse.json({ settings: rows[0] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save settings" },
      { status: 400 }
    );
  }
}
