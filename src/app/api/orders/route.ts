import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getLocalPgPool, isLocalPgConfigured } from "@/lib/db/local-pg";

interface OrderRequestBody {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  shippingAddress: string;
  items: Array<{ productId: string; quantity: number }>;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OrderRequestBody;

    if (
      !body.customerName?.trim() ||
      !body.customerEmail?.trim() ||
      !body.shippingAddress?.trim() ||
      !Array.isArray(body.items) ||
      body.items.length === 0
    ) {
      return NextResponse.json(
        { error: "Missing required customer or cart details." },
        { status: 400 }
      );
    }

    const itemsPayload = body.items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    }));

    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const { data, error } = await supabase.rpc("place_order", {
        p_customer_name: body.customerName.trim(),
        p_customer_email: body.customerEmail.trim(),
        p_customer_phone: body.customerPhone?.trim() || null,
        p_shipping_address: body.shippingAddress.trim(),
        p_items: itemsPayload,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({ orderId: data, demo: false });
    }

    if (isLocalPgConfigured()) {
      const pool = getLocalPgPool();
      const { rows } = await pool.query(
        `SELECT public.place_order($1, $2, $3, $4, $5::jsonb) AS order_id`,
        [
          body.customerName.trim(),
          body.customerEmail.trim(),
          body.customerPhone?.trim() || null,
          body.shippingAddress.trim(),
          JSON.stringify(itemsPayload),
        ]
      );

      return NextResponse.json({
        orderId: rows[0]?.order_id,
        demo: false,
      });
    }

    return NextResponse.json({
      orderId: `DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      demo: true,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to place order";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
