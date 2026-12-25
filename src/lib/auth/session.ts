import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import type { Session, User } from "@prisma/client";
import { db } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/security/crypto";
import type { RequestMeta } from "@/lib/security/request";
import { logActivity } from "@/lib/activity";
import { getSettings } from "@/services/settings";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-af_session" : "af_session";

export type SessionUser = Pick<
  User,
  "id" | "firstName" | "lastName" | "email" | "role" | "status" | "emailVerifiedAt" | "createdAt"
>;
export type AuthContext = { session: Pick<Session, "id" | "createdAt">; user: SessionUser };

/** Creates a DB session, sets the HTTP-only cookie and enforces the concurrent-session limit. */
export async function createSession(userId: string, meta: RequestMeta): Promise<void> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  const session = await db.session.create({
    data: { tokenHash: sha256(token), userId, ip: meta.ip, userAgent: meta.userAgent, expiresAt },
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  await enforceSessionLimit(userId, session.id, meta);
}

async function enforceSessionLimit(userId: string, keepId: string, meta: RequestMeta) {
  const [settings, user] = await Promise.all([
    getSettings(),
    db.user.findUnique({ where: { id: userId }, select: { maxSessions: true, email: true } }),
  ]);
  const limit = Math.max(1, user?.maxSessions ?? settings.maxSessionsPerUser);

  const active = await db.session.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() }, id: { not: keepId } },
    orderBy: { lastSeenAt: "desc" },
    select: { id: true },
  });

  const overflow = active.slice(Math.max(0, limit - 1));
  if (overflow.length === 0) return;

  await db.session.updateMany({
    where: { id: { in: overflow.map((s) => s.id) } },
    data: { revokedAt: new Date() },
  });
  await logActivity({
    type: "SESSION_LIMIT_EVICTED",
    level: "WARNING",
    actorId: userId,
    email: user?.email,
    message: `Превышен лимит сессий (${limit}). Завершено старых сессий: ${overflow.length}`,
    request: meta,
  });
}

/** Current session + user, or null. Memoised per request. Blocked users never get a session. */
export const getAuth = cache(async (): Promise<AuthContext | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 200) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    select: {
      id: true,
      createdAt: true,
      lastSeenAt: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
          createdAt: true,
        },
      },
    },
  });

  if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) return null;
  if (session.user.status !== "ACTIVE") return null;

  if (Date.now() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
    const now = new Date();
    await db.$transaction([
      db.session.update({ where: { id: session.id }, data: { lastSeenAt: now } }),
      db.user.update({ where: { id: session.user.id }, data: { lastActiveAt: now } }),
    ]).catch(() => undefined);
  }

  return { session: { id: session.id, createdAt: session.createdAt }, user: session.user };
});

/** Revokes the current session and deletes the cookie. */
export async function destroyCurrentSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.session.updateMany({
      where: { tokenHash: sha256(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  jar.delete(SESSION_COOKIE);
}

export async function revokeUserSessions(userId: string, exceptSessionId?: string): Promise<number> {
  const res = await db.session.updateMany({
    where: { userId, revokedAt: null, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) },
    data: { revokedAt: new Date() },
  });
  return res.count;
}
