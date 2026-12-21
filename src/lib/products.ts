import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getLocalPgPool, isLocalPgConfigured } from "@/lib/db/local-pg";
import { SAMPLE_PRODUCTS } from "@/lib/sample-data";
import { toDateInputValue } from "@/lib/arrival";
import type { Product } from "@/lib/types";

function toStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // ignore invalid JSON
    }
  }
  return [];
}

export function normalizeProduct(row: Record<string, unknown>): Product {
  const images = toStringArray(row.images).slice(0, 10);
  const fallbackImage =
    typeof row.image_url === "string" && row.image_url.trim()
      ? row.image_url.trim()
      : null;

  return {
    ...(row as unknown as Product),
    price: Number(row.price),
    arrival_date: toDateInputValue(
      (row.arrival_date as string | Date | null | undefined) instanceof Date
        ? (row.arrival_date as Date).toISOString()
        : (row.arrival_date as string | null | undefined)
    ),
    image_url: images[0] ?? fallbackImage,
    images: images.length > 0 ? images : fallbackImage ? [fallbackImage] : [],
    youtube_url:
      typeof row.youtube_url === "string" && row.youtube_url.trim()
        ? row.youtube_url.trim()
        : null,
    specs: toStringArray(row.specs),
    includes: toStringArray(row.includes),
  };
}

export async function getActiveProducts(): Promise<{
  products: Product[];
  usingSampleData: boolean;
}> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (!error && data) {
        return {
          products: data.map((row) =>
            normalizeProduct(row as Record<string, unknown>)
          ),
          usingSampleData: false,
        };
      }
    } catch {
      // fall through
    }
  }

  if (isLocalPgConfigured()) {
    try {
      const pool = getLocalPgPool();
      const { rows } = await pool.query(
        `SELECT * FROM public.products
         WHERE is_active = true
         ORDER BY featured DESC, created_at DESC`
      );
      return {
        products: rows.map((row) =>
          normalizeProduct(row as Record<string, unknown>)
        ),
        usingSampleData: false,
      };
    } catch {
      // fall through to sample data if DB is unreachable
    }
  }

  return { products: SAMPLE_PRODUCTS, usingSampleData: true };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (!error && data) {
        return normalizeProduct(data as Record<string, unknown>);
      }
    } catch {
      // fall through
    }
  }

  if (isLocalPgConfigured()) {
    try {
      const pool = getLocalPgPool();
      const { rows } = await pool.query(
        `SELECT * FROM public.products
         WHERE slug = $1 AND is_active = true
         LIMIT 1`,
        [slug]
      );
      if (rows[0]) {
        return normalizeProduct(rows[0] as Record<string, unknown>);
      }
      return null;
    } catch {
      // fall through
    }
  }

  return SAMPLE_PRODUCTS.find((p) => p.slug === slug) ?? null;
}
