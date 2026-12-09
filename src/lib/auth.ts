import crypto from "crypto";
import { NextRequest } from "next/server";
import { withAppRuntime, withUserContext } from "./db";
import { recordUserAuditLog } from "./audit";

export interface AuthenticatedSession {
  userId: string;
  name: string;
  email: string;
  tokenHash: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Parses a JSON response body while preserving BIGINT precision for `user_id`.
 */
export function parseUserInfoPayload(rawJson: string): {
  userId: string;
  name: string;
  email: string;
} | null {
  try {
    // Quote unquoted integer user_id before JSON.parse so >53-bit BIGINTs never lose precision
    const normalized = rawJson.replace(
      /("user_id"\s*:\s*)(\d+)(\s*[,}])/g,
      '$1"$2"$3'
    );
    const parsed = JSON.parse(normalized) as Record<string, unknown>;
    const rawId = parsed.user_id;
    const userId =
      typeof rawId === "string"
        ? rawId.trim()
        : typeof rawId === "number" && Number.isSafeInteger(rawId)
          ? String(rawId)
          : "";

    if (!/^\d+$/.test(userId)) {
      return null;
    }

    const name =
      typeof parsed.name === "string"
        ? parsed.name.trim()
        : typeof parsed.full_name === "string"
          ? parsed.full_name.trim()
          : "";

    const email =
      typeof parsed.email === "string" ? parsed.email.trim() : "";

    return { userId, name, email };
  } catch {
    return null;
  }
}

export async function createAppSessionForUser(params: {
  userId: string;
  name: string;
  email: string;
  page: string;
}): Promise<{ sessionToken: string; expiresAt: string }> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAtDate = new Date(Date.now() + 8 * 60 * 60 * 1000); // 8 hours

  await withUserContext(params.userId, async (client) => {
    await client.query(
      `INSERT INTO users (id, user_id, name, email)
       VALUES ($1::BIGINT, $1::BIGINT, $2, $3)
       ON CONFLICT (id) DO UPDATE SET
         name = CASE WHEN EXCLUDED.name <> '' THEN EXCLUDED.name ELSE users.name END,
         email = CASE WHEN EXCLUDED.email <> '' THEN EXCLUDED.email ELSE users.email END`,
      [params.userId, params.name, params.email]
    );

    await client.query(
      `INSERT INTO sessions (user_id, token_hash, expires_at)
       VALUES ($1::BIGINT, $2, $3)`,
      [params.userId, tokenHash, expiresAtDate.toISOString()]
    );

    await recordUserAuditLog(client, {
      userId: params.userId,
      page: params.page,
      action: "login_success",
    });
  });

  return {
    sessionToken: rawToken,
    expiresAt: expiresAtDate.toISOString(),
  };
}

export async function authenticateBearerRequest(
  request: NextRequest
): Promise<AuthenticatedSession | null> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const rawToken = authHeader.slice("Bearer ".length).trim();
  if (!rawToken || rawToken.length < 32) {
    return null;
  }

  const tokenHash = hashSessionToken(rawToken);

  return withAppRuntime(async (client) => {
    const res = await client.query<{
      user_id: string;
      name: string;
      email: string;
      expires_at: Date;
    }>(
      `SELECT user_id::text AS user_id, name, email, expires_at
       FROM auth_resolve_session($1)`,
      [tokenHash]
    );

    const row = res.rows[0];
    if (!row) {
      return null;
    }

    return {
      userId: row.user_id,
      name: row.name,
      email: row.email,
      tokenHash,
    };
  });
}

export async function revokeSession(
  userId: string,
  tokenHash: string
): Promise<void> {
  await withUserContext(userId, async (client) => {
    await client.query(
      `DELETE FROM sessions
       WHERE token_hash = $1 AND user_id = $2::BIGINT`,
      [tokenHash, userId]
    );
  });
}
