import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLoginAttempt,
} from "@/lib/rate-limit";
import { createSessionToken, getSessionCookieOptions } from "@/lib/session";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 400 }
    );
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  const ip = getClientIp(request);
  const rateLimit = checkLoginRateLimit(ip, email);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many sign-in attempts. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: rateLimit.retryAfterSeconds
          ? { "Retry-After": String(rateLimit.retryAfterSeconds) }
          : undefined,
      }
    );
  }

  const pool = getPool();
  const userRes = await pool.query<{
    id: string;
    name: string;
    email: string;
    password_hash: string;
  }>(
    `SELECT id, name, email, password_hash
     FROM users
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [email]
  );

  const user = userRes.rows[0] ?? null;
  const passwordValid = user
    ? verifyPassword(user.password_hash, password)
    : false;

  if (!user || !passwordValid) {
    recordFailedLoginAttempt(ip, email);
    await recordAuditLog({
      userId: user ? user.id : null,
      page: "/login",
      action: "login_failed",
    }).catch(() => {});
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  clearLoginRateLimit(ip, email);

  const token = await createSessionToken({
    id: user.id,
    email: user.email,
    name: user.name,
  });

  await recordAuditLog({
    userId: user.id,
    page: "/login",
    action: "login_success",
  }).catch(() => {});

  const isHttps =
    request.headers.get("x-forwarded-proto") === "https" ||
    request.nextUrl.protocol === "https:";
  const cookieOpts = getSessionCookieOptions(isHttps);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(cookieOpts.name, token, cookieOpts);
  return response;
}
