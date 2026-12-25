import { db } from "@/lib/db";
import { getAuth } from "@/lib/auth/session";
import { logActivity } from "@/lib/activity";
import { getRequestMetaFrom } from "@/lib/security/request";
import { readPlaybackToken } from "@/lib/video/playback-token";
import { parseRange } from "@/lib/video/token-core";
import { mimeForKey, storage } from "@/lib/video/storage";
import { getLessonAccess } from "@/services/access";

const CHUNK = 2 * 1024 * 1024; // max bytes per response — keeps the browser requesting in ranges

const deny = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Streams a private video. EVERY request (including each byte-range request) re-validates:
 * signature + expiry, the login session the link was issued to, account status and lesson access.
 */
export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const meta = getRequestMetaFrom(req);
  const verified = readPlaybackToken(token);
  if (!verified.ok) {
    if (verified.reason === "bad_signature") {
      await logActivity({ type: "SUSPICIOUS_ACTIVITY", level: "WARNING", message: "Подделанная ссылка на видео", request: meta });
    }
    return deny(verified.reason === "expired" ? 410 : 403);
  }
  const { claims } = verified;

  // Media elements send Sec-Fetch-Dest: video. A tab / "save as" sends "document", fetch() sends "empty".
  // Sec-Fetch-* headers cannot be forged from page JavaScript.
  const dest = req.headers.get("sec-fetch-dest");
  if (dest && dest !== "video") {
    await logActivity({
      type: "SUSPICIOUS_ACTIVITY",
      level: "WARNING",
      actorId: claims.u,
      lessonId: claims.l,
      message: `Попытка открыть видеопоток напрямую (sec-fetch-dest: ${dest})`,
      request: meta,
    });
    return deny(403);
  }

  const auth = await getAuth();
  if (!auth || auth.session.id !== claims.s || auth.user.id !== claims.u) {
    await logActivity({
      type: "SUSPICIOUS_ACTIVITY",
      level: "CRITICAL",
      actorId: auth?.user.id ?? null,
      targetUserId: claims.u,
      lessonId: claims.l,
      message: "Ссылка на видео использована вне сессии, для которой она выдана (возможная передача ссылки)",
      request: meta,
    });
    return deny(403);
  }

  const access = await getLessonAccess(auth.user, claims.l);
  if (access?.status !== "available") return deny(403);

  const lesson = await db.lesson.findUnique({ where: { id: claims.l }, select: { videoKey: true } });
  if (!lesson?.videoKey) return deny(404);

  const size = await storage().size(lesson.videoKey);
  if (size === null) return deny(404);

  const parsed = parseRange(req.headers.get("range"), size);
  if (parsed === "unsatisfiable") {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  const start = parsed?.start ?? 0;
  const end = Math.min(parsed?.end ?? size - 1, start + CHUNK - 1);

  return new Response(storage().read(lesson.videoKey, { start, end }), {
    status: 206,
    headers: {
      "Content-Type": mimeForKey(lesson.videoKey),
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store, max-age=0",
      "Content-Disposition": "inline",
      "X-Robots-Tag": "noindex, nofollow",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
