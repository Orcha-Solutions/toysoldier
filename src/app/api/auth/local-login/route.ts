import { NextResponse } from "next/server";
import { isLocalPgConfigured } from "@/lib/db/local-pg";
import {
  getLocalAdminCredentials,
  LOCAL_SESSION_COOKIE,
  signLocalSessionToken,
} from "@/lib/auth/local-session";

export async function POST(request: Request) {
  if (!isLocalPgConfigured()) {
    return NextResponse.json(
      { error: "Local Postgres is not configured" },
      { status: 503 }
    );
  }

  try {
    const { email, password } = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const creds = getLocalAdminCredentials();
    if (
      (email ?? "").trim().toLowerCase() !== creds.email ||
      password !== creds.password
    ) {
      return NextResponse.json(
        { error: "Invalid owner email or password" },
        { status: 401 }
      );
    }

    const token = signLocalSessionToken(creds.email);
    const response = NextResponse.json({ ok: true, email: creds.email });
    response.cookies.set(LOCAL_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
