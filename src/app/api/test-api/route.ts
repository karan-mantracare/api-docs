import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function signRs256Jwt(
  payload: Record<string, unknown>,
  privateKeyPem: string
): string {
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${header}.${body}`;
  const signature = crypto.sign(
    "RSA-SHA256",
    Buffer.from(signingInput, "utf8"),
    privateKeyPem
  );
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { name?: unknown; email?: unknown; inviteCode?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const inviteCode =
    typeof body.inviteCode === "string" ? body.inviteCode.trim() : "";

  if (!name || !email || !inviteCode) {
    return NextResponse.json(
      { error: "Name, Email, and Invite Code are all required." },
      { status: 400 }
    );
  }

  const endpoint = "https://api.mantracare.org/partner/set-user";
  const privateKey = process.env.PARTNER_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const rawKeyId = process.env.PARTNER_KEY_ID;
  const keyId =
    rawKeyId && /^\d+$/.test(rawKeyId) ? Number(rawKeyId) : rawKeyId || 123;

  const jwtPayload = {
    key_id: keyId,
    user_email: email,
    user_name: name,
    invite_code: inviteCode,
  };

  if (!privateKey) {
    return NextResponse.json({
      live: false,
      endpoint,
      method: "POST",
      jwtPayload,
      requestBody: {
        token: "<signed_rs256_jwt_token>",
      },
      message:
        "Prepared the request payload. Configure PARTNER_PRIVATE_KEY and PARTNER_KEY_ID in the server environment to sign and send a live request to MantraCare.",
    });
  }

  try {
    const token = signRs256Jwt(
      {
        ...jwtPayload,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 300,
      },
      privateKey
    );

    const upstreamRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ token }),
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });

    const responseText = await upstreamRes.text();
    let responseData: unknown = responseText;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      // keep raw text if non-JSON
    }

    return NextResponse.json({
      live: true,
      endpoint,
      method: "POST",
      status: upstreamRes.status,
      location: upstreamRes.headers.get("location"),
      jwtPayload,
      response: responseData,
    });
  } catch (err) {
    return NextResponse.json(
      {
        live: true,
        endpoint,
        method: "POST",
        jwtPayload,
        error:
          err instanceof Error
            ? err.message
            : "Failed to reach MantraCare API endpoint.",
      },
      { status: 502 }
    );
  }
}
