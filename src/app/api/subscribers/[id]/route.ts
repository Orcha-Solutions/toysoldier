import { NextResponse } from "next/server";
import { getOwnerBackend } from "@/lib/auth/owner-guard";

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
    const { error } = await auth.supabase
      .from("email_subscribers")
      .delete()
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ deleted: true });
  }

  await auth.pool.query(
    `DELETE FROM public.email_subscribers WHERE id = $1`,
    [id]
  );
  return NextResponse.json({ deleted: true });
}
