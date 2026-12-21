import { NextResponse } from "next/server";
import { getOwnerBackend } from "@/lib/auth/owner-guard";
import { normalizeProduct } from "@/lib/products";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function sanitizeStringList(val: unknown, max?: number): string[] {
  if (!Array.isArray(val)) return [];
  const list = val.map((item) => String(item).trim()).filter(Boolean);
  return typeof max === "number" ? list.slice(0, max) : list;
}

export async function GET() {
  const auth = await getOwnerBackend();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (auth.mode === "supabase") {
    const [productsRes, ordersRes] = await Promise.all([
      auth.supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false }),
      auth.supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (productsRes.error) {
      return NextResponse.json(
        { error: productsRes.error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      products: (productsRes.data ?? []).map((p) =>
        normalizeProduct(p as Record<string, unknown>)
      ),
      orders: (ordersRes.data ?? []).map((o) => ({
        ...o,
        total_amount: Number(o.total_amount),
      })),
    });
  }

  const [productsRes, ordersRes] = await Promise.all([
    auth.pool.query(
      `SELECT * FROM public.products ORDER BY created_at DESC`
    ),
    auth.pool.query(
      `SELECT * FROM public.orders ORDER BY created_at DESC LIMIT 50`
    ),
  ]);

  return NextResponse.json({
    products: productsRes.rows.map((p) =>
      normalizeProduct(p as Record<string, unknown>)
    ),
    orders: ordersRes.rows.map((o) => ({
      ...o,
      total_amount: Number(o.total_amount),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await getOwnerBackend();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const sku = String(body.sku ?? "").trim().toUpperCase();
    const category = String(body.category ?? "").trim();
    const price = Number(body.price);
    const stock = Number(body.stock);

    if (!name || !sku || !category || Number.isNaN(price) || Number.isNaN(stock)) {
      return NextResponse.json(
        { error: "Missing required product fields." },
        { status: 400 }
      );
    }

    const slug = `${slugify(name)}-${sku.toLowerCase()}`;
    const description = String(body.description ?? "").trim();
    const safeStock = Math.max(0, Math.floor(stock));
    const fps = body.fps ? Number(body.fps) : null;
    const caliber = body.caliber ? String(body.caliber).trim() : "6mm BB";
    const images = sanitizeStringList(body.images, 10);
    const image_url =
      images[0] ?? (body.image_url ? String(body.image_url).trim() : null);
    const youtube_url = body.youtube_url
      ? String(body.youtube_url).trim()
      : null;
    const specs = sanitizeStringList(body.specs);
    const includes = sanitizeStringList(body.includes);
    const featured = Boolean(body.featured);
    const is_active = body.is_active !== false;
    const arrival_date = body.arrival_date
      ? String(body.arrival_date).slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    if (auth.mode === "supabase") {
      const { data, error } = await auth.supabase
        .from("products")
        .insert({
          sku,
          name,
          slug,
          category,
          description,
          price,
          stock: safeStock,
          fps,
          caliber,
          image_url,
          images,
          youtube_url,
          specs,
          includes,
          featured,
          is_active,
          arrival_date,
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({
        product: normalizeProduct(data as Record<string, unknown>),
      });
    }

    const { rows } = await auth.pool.query(
      `INSERT INTO public.products
         (sku, name, slug, category, description, price, stock, fps, caliber, image_url, images, youtube_url, specs, includes, featured, is_active, arrival_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13::jsonb, $14::jsonb, $15, $16, $17::date)
       RETURNING *`,
      [
        sku,
        name,
        slug,
        category,
        description,
        price,
        safeStock,
        fps,
        caliber,
        image_url,
        JSON.stringify(images),
        youtube_url,
        JSON.stringify(specs),
        JSON.stringify(includes),
        featured,
        is_active,
        arrival_date,
      ]
    );

    return NextResponse.json({
      product: normalizeProduct(rows[0] as Record<string, unknown>),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid request" },
      { status: 400 }
    );
  }
}
