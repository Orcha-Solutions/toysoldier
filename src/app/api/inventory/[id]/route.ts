import { NextResponse } from "next/server";
import { getOwnerBackend } from "@/lib/auth/owner-guard";
import { normalizeProduct } from "@/lib/products";

function sanitizeStringList(val: unknown, max?: number): string[] {
  if (!Array.isArray(val)) return [];
  const list = val.map((item) => String(item).trim()).filter(Boolean);
  return typeof max === "number" ? list.slice(0, max) : list;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getOwnerBackend();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await request.json();

  const updates: Record<string, unknown> = {};
  if (body.name !== undefined) updates.name = String(body.name).trim();
  if (body.sku !== undefined) updates.sku = String(body.sku).trim().toUpperCase();
  if (body.category !== undefined) updates.category = String(body.category);
  if (body.description !== undefined)
    updates.description = String(body.description).trim();
  if (body.price !== undefined) updates.price = Number(body.price);
  if (body.stock !== undefined)
    updates.stock = Math.max(0, Math.floor(Number(body.stock)));
  if (body.fps !== undefined)
    updates.fps = body.fps === null || body.fps === "" ? null : Number(body.fps);
  if (body.caliber !== undefined)
    updates.caliber = body.caliber ? String(body.caliber).trim() : null;
  if (body.images !== undefined) {
    const imgs = sanitizeStringList(body.images, 10);
    updates.images = imgs;
    updates.image_url = imgs[0] ?? null;
  } else if (body.image_url !== undefined) {
    updates.image_url = body.image_url ? String(body.image_url).trim() : null;
  }
  if (body.youtube_url !== undefined)
    updates.youtube_url = body.youtube_url
      ? String(body.youtube_url).trim()
      : null;
  if (body.specs !== undefined) updates.specs = sanitizeStringList(body.specs);
  if (body.includes !== undefined)
    updates.includes = sanitizeStringList(body.includes);
  if (body.featured !== undefined) updates.featured = Boolean(body.featured);
  if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);
  if (body.arrival_date !== undefined && body.arrival_date)
    updates.arrival_date = String(body.arrival_date).slice(0, 10);

  if (auth.mode === "supabase") {
    const { data, error } = await auth.supabase
      .from("products")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      product: normalizeProduct(data as Record<string, unknown>),
    });
  }

  const entries = Object.entries(updates);
  if (entries.length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const jsonbCols = new Set(["images", "specs", "includes"]);
  const setClauses = entries
    .map(([col], idx) =>
      jsonbCols.has(col)
        ? `"${col}" = $${idx + 1}::jsonb`
        : `"${col}" = $${idx + 1}`
    )
    .join(", ");
  const values = [
    ...entries.map(([col, val]) =>
      jsonbCols.has(col) ? JSON.stringify(val) : val
    ),
    id,
  ];

  try {
    const { rows } = await auth.pool.query(
      `UPDATE public.products SET ${setClauses} WHERE id = $${values.length} RETURNING *`,
      values
    );

    if (!rows[0]) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({
      product: normalizeProduct(rows[0] as Record<string, unknown>),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getOwnerBackend();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;

  if (auth.mode === "supabase") {
    const { error } = await auth.supabase.from("products").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ deleted: true });
  }

  await auth.pool.query(`DELETE FROM public.products WHERE id = $1`, [id]);
  return NextResponse.json({ deleted: true });
}
