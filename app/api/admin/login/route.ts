import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  isAdminConfigured,
  verifyAdminPassword,
} from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const loginBuckets = new Map<string, { count: number; resetAt: number }>();

function allowLogin(ip: string): boolean {
  const now = Date.now();
  if (loginBuckets.size >= 5000) {
    for (const [key, bucket] of loginBuckets) {
      if (bucket.resetAt <= now) loginBuckets.delete(key);
    }
    if (loginBuckets.size >= 5000) return false;
  }
  const bucket = loginBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    loginBuckets.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= LOGIN_LIMIT;
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin login not configured" },
      { status: 503 },
    );
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowLogin(ip)) {
    return NextResponse.json({ error: "Too many login attempts" }, { status: 429 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const password =
    typeof payload === "object" && payload !== null && "password" in payload
      ? payload.password
      : undefined;
  if (typeof password !== "string" || password.length > 200) {
    return NextResponse.json({ error: "Password is required" }, { status: 400 });
  }
  if (!verifyAdminPassword(password)) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: createAdminToken(),
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 14 * 86400,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
