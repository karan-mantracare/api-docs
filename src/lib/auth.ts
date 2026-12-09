import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getPool } from "./db";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
}

export function verifyPassword(
  storedHash: string,
  password: string
): boolean {
  try {
    const parts = storedHash.split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") {
      return false;
    }
    const [, salt, expectedHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const pool = getPool();
  const res = await pool.query<AuthenticatedUser>(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [payload.sub]
  );
  if (!res.rows[0]) return null;
  return res.rows[0];
}

export async function requireAuthenticatedUser(
  currentPath: string
): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    const target =
      currentPath && currentPath !== "/"
        ? `/login?next=${encodeURIComponent(currentPath)}`
        : "/login";
    redirect(target);
  }
  return user;
}
