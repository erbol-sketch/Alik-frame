import "server-only";
import { env } from "@/lib/env";
import { signPlaybackToken, verifyPlaybackToken, type PlaybackClaims } from "./token-core";

export function createPlaybackToken(input: { lessonId: string; userId: string; sessionId: string }) {
  const ttl = env().PLAYBACK_TOKEN_TTL;
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const claims: PlaybackClaims = { l: input.lessonId, u: input.userId, s: input.sessionId, e: exp };
  return { token: signPlaybackToken(claims, env().VIDEO_SIGNING_SECRET), expiresAt: exp * 1000 };
}

export function readPlaybackToken(token: string) {
  return verifyPlaybackToken(token, env().VIDEO_SIGNING_SECRET);
}
