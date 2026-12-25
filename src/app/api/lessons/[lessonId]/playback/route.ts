import { db } from "@/lib/db";
import { getAuth } from "@/lib/auth/session";
import { logActivity } from "@/lib/activity";
import { jsonError, jsonOk } from "@/lib/http";
import { getRequestMetaFrom, isSameOrigin } from "@/lib/security/request";
import { hitRateLimit } from "@/lib/security/rate-limit";
import { createPlaybackToken } from "@/lib/video/playback-token";
import { getLessonAccess } from "@/services/access";

/**
 * Issues a short-lived signed playback link after a fresh server-side permission check.
 * The real storage key never leaves the server.
 */
export async function POST(req: Request, ctx: { params: Promise<{ lessonId: string }> }) {
  if (!isSameOrigin(req)) return jsonError(403, "Forbidden");
  const auth = await getAuth();
  if (!auth) return jsonError(401, "Unauthorized");

  const { lessonId } = await ctx.params;
  const meta = getRequestMetaFrom(req);

  const rl = await hitRateLimit(`playback:${auth.user.id}`, { limit: 60, windowMs: 10 * 60 * 1000 });
  if (!rl.allowed) {
    await logActivity({
      type: "SUSPICIOUS_ACTIVITY",
      level: "WARNING",
      actorId: auth.user.id,
      email: auth.user.email,
      lessonId,
      message: "Слишком частые запросы ссылок на видео",
      request: meta,
    });
    return jsonError(429, "Too many requests");
  }

  const access = await getLessonAccess(auth.user, lessonId);
  if (!access) return jsonError(404, "Not found");
  if (access.status !== "available") return jsonError(403, "Access denied");

  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, select: { videoKey: true, courseId: true } });
  if (!lesson?.videoKey) return jsonError(409, "Видео ещё не загружено");

  const body = (await req.json().catch(() => ({}))) as { refresh?: boolean };
  if (!body.refresh) {
    await logActivity({
      type: "LESSON_OPENED",
      actorId: auth.user.id,
      email: auth.user.email,
      lessonId,
      courseId: lesson.courseId,
      request: meta,
    });
  }

  const { token, expiresAt } = createPlaybackToken({ lessonId, userId: auth.user.id, sessionId: auth.session.id });
  return jsonOk({ src: `/api/stream/${token}`, expiresAt });
}
