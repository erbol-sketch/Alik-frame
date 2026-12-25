import "server-only";
import { db } from "@/lib/db";

export type RateLimitRule = {
  /** Number of hits allowed inside the window */
  limit: number;
  /** Window length in ms */
  windowMs: number;
  /** Lockout after exceeding the limit (defaults to windowMs) */
  blockMs?: number;
};

export type RateLimitResult = { allowed: boolean; remaining: number; retryAfterSec: number };

/** Is the key currently locked out? Does not count a hit. */
export async function peekRateLimit(key: string): Promise<RateLimitResult> {
  const row = await db.rateLimit.findUnique({ where: { key } });
  const now = Date.now();
  if (row?.blockedUntil && row.blockedUntil.getTime() > now) {
    return { allowed: false, remaining: 0, retryAfterSec: Math.ceil((row.blockedUntil.getTime() - now) / 1000) };
  }
  return { allowed: true, remaining: -1, retryAfterSec: 0 };
}

/** Counts a hit and returns whether the action is still allowed. */
export async function hitRateLimit(key: string, rule: RateLimitRule): Promise<RateLimitResult> {
  const now = new Date();
  const blockMs = rule.blockMs ?? rule.windowMs;

  return db.$transaction(async (tx) => {
    const row = await tx.rateLimit.findUnique({ where: { key } });

    if (row?.blockedUntil && row.blockedUntil > now) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: Math.ceil((row.blockedUntil.getTime() - now.getTime()) / 1000),
      };
    }

    const windowExpired = !row || now.getTime() - row.windowStart.getTime() > rule.windowMs;
    const count = windowExpired ? 1 : row.count + 1;
    const exceeded = count > rule.limit;
    const blockedUntil = exceeded ? new Date(now.getTime() + blockMs) : null;

    await tx.rateLimit.upsert({
      where: { key },
      create: { key, count, windowStart: now, blockedUntil },
      update: {
        count: exceeded ? 0 : count,
        windowStart: windowExpired || exceeded ? now : undefined,
        blockedUntil,
      },
    });

    return {
      allowed: !exceeded,
      remaining: Math.max(0, rule.limit - count),
      retryAfterSec: exceeded ? Math.ceil(blockMs / 1000) : 0,
    };
  });
}

export async function resetRateLimit(key: string): Promise<void> {
  await db.rateLimit.deleteMany({ where: { key } });
}

export function formatRetry(sec: number): string {
  if (sec < 60) return `${sec} сек.`;
  return `${Math.ceil(sec / 60)} мин.`;
}
