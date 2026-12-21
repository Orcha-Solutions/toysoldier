import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getLocalPgPool, isLocalPgConfigured } from "@/lib/db/local-pg";
import type { SiteSettings } from "@/lib/types";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  logo_url: null,
  footer_description:
    "Precision airsoft rifles, gas blowback sidearms, HPA builds, and tactical gear. Stay mission-ready with our latest drops.",
  landline: "(02) 8555-0192",
  mobile_phone: "+63 917 555 0148",
  facebook_url: "https://facebook.com",
  tiktok_url: "https://tiktok.com",
  youtube_url: "https://youtube.com",
};

function normalizeSiteSettings(row: Record<string, unknown>): SiteSettings {
  return {
    logo_url:
      typeof row.logo_url === "string" && row.logo_url.trim()
        ? row.logo_url.trim()
        : null,
    footer_description:
      typeof row.footer_description === "string" &&
      row.footer_description.trim()
        ? row.footer_description
        : DEFAULT_SITE_SETTINGS.footer_description,
    landline:
      typeof row.landline === "string"
        ? row.landline
        : DEFAULT_SITE_SETTINGS.landline,
    mobile_phone:
      typeof row.mobile_phone === "string"
        ? row.mobile_phone
        : DEFAULT_SITE_SETTINGS.mobile_phone,
    facebook_url:
      typeof row.facebook_url === "string"
        ? row.facebook_url
        : DEFAULT_SITE_SETTINGS.facebook_url,
    tiktok_url:
      typeof row.tiktok_url === "string"
        ? row.tiktok_url
        : DEFAULT_SITE_SETTINGS.tiktok_url,
    youtube_url:
      typeof row.youtube_url === "string"
        ? row.youtube_url
        : DEFAULT_SITE_SETTINGS.youtube_url,
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("site_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (!error && data) {
        return normalizeSiteSettings(data as Record<string, unknown>);
      }
    } catch {
      // fall through
    }
  }

  if (isLocalPgConfigured()) {
    try {
      const pool = getLocalPgPool();
      const { rows } = await pool.query(
        `SELECT * FROM public.site_settings WHERE id = 1 LIMIT 1`
      );
      if (rows[0]) {
        return normalizeSiteSettings(rows[0] as Record<string, unknown>);
      }
    } catch {
      // fall through
    }
  }

  return DEFAULT_SITE_SETTINGS;
}
