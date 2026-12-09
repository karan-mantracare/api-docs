import { NextRequest, NextResponse } from "next/server";
import {
  createAppSessionForUser,
  isValidUuid,
  parseUserInfoPayload,
} from "@/lib/auth";
import { recordLoginFailureAudit } from "@/lib/audit";

const MANTRACARE_USER_INFO_URL = "https://api.mantracare.com/user/user-info";

function sanitizePage(raw: unknown): string {
  if (typeof raw !== "string") return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.length > 200) return "/";
  return trimmed;
}

export async function POST(request: NextRequest) {
  let body: { token?: unknown; page?: unknown };
  try {
    body = await request.json();
  } catch {
    await recordLoginFailureAudit("/", null).catch(() => {});
    return NextResponse.json(
      { error: "Invalid authentication request." },
      { status: 400 }
    );
  }

  const page = sanitizePage(body.page);
  const rawToken = typeof body.token === "string" ? body.token.trim() : "";

  if (!rawToken || !isValidUuid(rawToken)) {
    await recordLoginFailureAudit(page, null).catch(() => {});
    return NextResponse.json(
      { error: "Invalid or missing authentication token." },
      { status: 401 }
    );
  }

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(MANTRACARE_USER_INFO_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ token: rawToken }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
  } catch {
    await recordLoginFailureAudit(page, null).catch(() => {});
    return NextResponse.json(
      { error: "Unable to verify session." },
      { status: 502 }
    );
  }

  if (!upstreamRes.ok) {
    await recordLoginFailureAudit(page, null).catch(() => {});
    return NextResponse.json(
      { error: "Authentication rejected." },
      { status: 401 }
    );
  }

  const rawText = await upstreamRes.text();
  const userInfo = parseUserInfoPayload(rawText);
  if (!userInfo) {
    await recordLoginFailureAudit(page, null).catch(() => {});
    return NextResponse.json(
      { error: "Invalid identity response." },
      { status: 401 }
    );
  }

  const session = await createAppSessionForUser({
    userId: userInfo.userId,
    name: userInfo.name,
    email: userInfo.email,
    page,
  });

  return NextResponse.json({
    user_id: userInfo.userId,
    name: userInfo.name,
    email: userInfo.email,
    session_token: session.sessionToken,
    expires_at: session.expiresAt,
  });
}
