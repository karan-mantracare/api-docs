interface AttemptRecord {
  timestamps: number[];
  blockedUntil?: number;
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_KEY = 5;
const MAX_ATTEMPTS_PER_IP = 20;
const BLOCK_DURATION_MS = 15 * 60 * 1000;

declare global {
  // eslint-disable-next-line no-var
  var __loginRateLimitStore: Map<string, AttemptRecord> | undefined;
}

function getStore(): Map<string, AttemptRecord> {
  if (!global.__loginRateLimitStore) {
    global.__loginRateLimitStore = new Map();
  }
  return global.__loginRateLimitStore;
}

function pruneAndCheck(
  key: string,
  maxAttempts: number,
  now: number
): number | null {
  const store = getStore();
  const record = store.get(key);
  if (!record) return null;

  if (record.blockedUntil && record.blockedUntil > now) {
    return Math.ceil((record.blockedUntil - now) / 1000);
  }

  record.timestamps = record.timestamps.filter((t) => now - t < WINDOW_MS);
  if (record.timestamps.length >= maxAttempts) {
    record.blockedUntil = now + BLOCK_DURATION_MS;
    store.set(key, record);
    return Math.ceil(BLOCK_DURATION_MS / 1000);
  }

  store.set(key, record);
  return null;
}

function recordFailureForKey(
  key: string,
  maxAttempts: number,
  now: number
): void {
  const store = getStore();
  const record = store.get(key) ?? { timestamps: [] };
  record.timestamps = record.timestamps.filter((t) => now - t < WINDOW_MS);
  record.timestamps.push(now);
  if (record.timestamps.length >= maxAttempts) {
    record.blockedUntil = now + BLOCK_DURATION_MS;
  }
  store.set(key, record);
}

export function checkLoginRateLimit(
  ip: string,
  email: string
): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const normalizedEmail = email.trim().toLowerCase();

  const ipRetry = pruneAndCheck(`ip:${ip}`, MAX_ATTEMPTS_PER_IP, now);
  if (ipRetry !== null) {
    return { allowed: false, retryAfterSeconds: ipRetry };
  }

  const pairRetry = pruneAndCheck(
    `pair:${ip}:${normalizedEmail}`,
    MAX_ATTEMPTS_PER_KEY,
    now
  );
  if (pairRetry !== null) {
    return { allowed: false, retryAfterSeconds: pairRetry };
  }

  return { allowed: true };
}

export function recordFailedLoginAttempt(ip: string, email: string): void {
  const now = Date.now();
  const normalizedEmail = email.trim().toLowerCase();
  recordFailureForKey(`ip:${ip}`, MAX_ATTEMPTS_PER_IP, now);
  recordFailureForKey(`pair:${ip}:${normalizedEmail}`, MAX_ATTEMPTS_PER_KEY, now);
}

export function clearLoginRateLimit(ip: string, email: string): void {
  const store = getStore();
  const normalizedEmail = email.trim().toLowerCase();
  store.delete(`pair:${ip}:${normalizedEmail}`);
}
