import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerRequest } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const session = await authenticateBearerRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    user_id: session.userId,
    name: session.name,
    email: session.email,
  });
}
