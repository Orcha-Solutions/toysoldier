import { NextResponse } from "next/server";
import { getOwnerBackend } from "@/lib/auth/owner-guard";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getOwnerBackend();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const { status } = await request.json();

  if (auth.mode === "supabase") {
    const { data, error } = await auth.supabase
      .from("orders")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ order: data });
  }

  try {
    const { rows } = await auth.pool.query(
      `UPDATE public.orders SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );
    return NextResponse.json({ order: rows[0] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update order" },
      { status: 400 }
    );
  }
}
