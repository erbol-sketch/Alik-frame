import "server-only";
import type { TokenType } from "@prisma/client";
import { db } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/security/crypto";

const TTL: Record<TokenType, number> = {
  EMAIL_VERIFY: 24 * 60 * 60 * 1000,
  PASSWORD_RESET: 60 * 60 * 1000,
};

/** Issues a one-time token (only its hash is stored). Previous unused tokens of the same type are invalidated. */
export async function issueAuthToken(userId: string, type: TokenType): Promise<string> {
  const token = randomToken(32);
  await db.$transaction([
    db.authToken.deleteMany({ where: { userId, type, usedAt: null } }),
    db.authToken.create({
      data: { userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + TTL[type]) },
    }),
  ]);
  return token;
}

/** Atomically consumes a token. Returns the userId or null when invalid/expired/used. */
export async function consumeAuthToken(token: string, type: TokenType): Promise<string | null> {
  if (!token || token.length > 200) return null;
  const tokenHash = sha256(token);
  const res = await db.authToken.updateMany({
    where: { tokenHash, type, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  if (res.count !== 1) return null;
  const row = await db.authToken.findUnique({ where: { tokenHash }, select: { userId: true } });
  return row?.userId ?? null;
}
