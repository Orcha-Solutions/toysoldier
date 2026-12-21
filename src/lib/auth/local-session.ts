import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const LOCAL_SESSION_COOKIE = "ts_local_owner";

function getSecret(): string {
  return (
    process.env.LOCAL_AUTH_SECRET ||
    `${process.env.DATABASE_URL ?? ""}:${process.env.LOCAL_ADMIN_PASSWORD ?? "toysoldier_owner_dev"}`
  );
}

export function getLocalAdminCredentials() {
  return {
    email: (process.env.LOCAL_ADMIN_EMAIL || "owner@toysoldier.shop").trim().toLowerCase(),
    password: process.env.LOCAL_ADMIN_PASSWORD || "toysoldier_owner_dev",
  };
}

export function signLocalSessionToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })
  ).toString("base64url");
  const sig = createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyLocalSessionToken(token: string | undefined): { email: string } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expected = createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { email?: string; exp?: number };
    if (!parsed.email || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function getLocalOwnerSession(): Promise<{ email: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
  return verifyLocalSessionToken(token);
}
