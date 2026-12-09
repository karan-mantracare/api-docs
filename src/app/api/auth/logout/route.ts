import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerRequest, revokeSession } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const session = await authenticateBearerRequest(request);
  if (session) {
    await revokeSession(session.userId, session.tokenHash);
  }
  return NextResponse.json({ ok: true });
}
