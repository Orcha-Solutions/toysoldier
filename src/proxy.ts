import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isLocalPgConfigured } from "@/lib/db/local-pg";
import { LOCAL_SESSION_COOKIE } from "@/lib/auth/local-session";

export async function proxy(request: NextRequest) {
  const isInventoryRoute = request.nextUrl.pathname.startsWith("/admin/inventory");
  const isLoginRoute = request.nextUrl.pathname === "/admin/login";

  if (!isSupabaseConfigured()) {
    if (isLocalPgConfigured()) {
      const hasLocalCookie = Boolean(
        request.cookies.get(LOCAL_SESSION_COOKIE)?.value
      );
      if (isInventoryRoute && !hasLocalCookie) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = "/admin/login";
        return NextResponse.redirect(loginUrl);
      }
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isInventoryRoute && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    return NextResponse.redirect(loginUrl);
  }

  if (isLoginRoute && user) {
    const inventoryUrl = request.nextUrl.clone();
    inventoryUrl.pathname = "/admin/inventory";
    return NextResponse.redirect(inventoryUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/admin/:path*"],
};
