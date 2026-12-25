import { getAuth } from "@/lib/auth/session";
import { jsonError, jsonOk } from "@/lib/http";
import { isSameOrigin } from "@/lib/security/request";
import { hitRateLimit } from "@/lib/security/rate-limit";
import { getLessonAccess } from "@/services/access";

/**
 * Lightweight access heartbeat for an open player (called every 15–20 s).
 * Re-runs the same server-side checks as the playback endpoint — session, account status
 * and lesson access — without issuing a new link. Any non-200 answer makes the player
 * stop and drop the media it has already buffered.
 */
export async function POST(req: Request, ctx: { params: Promise<{ lessonId: string }> }) {
  if (!isSameOrigin(req)) return jsonError(403, "Forbidden");
  const auth = await getAuth();
  if (!auth) return jsonError(401, "Unauthorized");

  const { lessonId } = await ctx.params;

  // ~40 checks per 10 min per open player; the limit leaves room for two sessions and reloads.
  // A failure of the limiter itself (e.g. a DB transaction timeout under load) must not cut off
  // a legitimate viewer: the access check below is the part that matters and always runs.
  const rl = await hitRateLimit(`access-check:${auth.user.id}`, { limit: 200, windowMs: 10 * 60 * 1000 }).catch(() => null);
  if (rl && !rl.allowed) return jsonError(429, "Too many requests");

  const access = await getLessonAccess(auth.user, lessonId);
  if (!access) return jsonError(404, "Not found");
  if (access.status !== "available") return jsonError(403, "Access denied");

  return jsonOk({ ok: true });
}
