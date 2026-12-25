import { db } from "@/lib/db";
import { getAuth } from "@/lib/auth/session";
import { logActivity } from "@/lib/activity";
import { jsonError, jsonOk } from "@/lib/http";
import { getRequestMetaFrom, isSameOrigin } from "@/lib/security/request";
import { newKey, sniffMime, storage, VIDEO_TYPES } from "@/lib/video/storage";

const MAX_VIDEO_BYTES = 8 * 1024 * 1024 * 1024; // 8 GB

/**
 * Streams the request body straight to private storage (no buffering in memory).
 * Client sends the raw file: fetch(url, { method: "PUT", body: file, headers: { "Content-Type": file.type } }).
 */
export async function PUT(req: Request, ctx: { params: Promise<{ lessonId: string }> }) {
  if (!isSameOrigin(req)) return jsonError(403, "Forbidden");
  const auth = await getAuth();
  if (!auth) return jsonError(401, "Unauthorized");
  if (auth.user.role !== "ADMIN") return jsonError(403, "Forbidden");

  const { lessonId } = await ctx.params;
  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, select: { id: true, videoKey: true, courseId: true } });
  if (!lesson) return jsonError(404, "Урок не найден");

  const declared = (req.headers.get("content-type") ?? "").split(";")[0]!.trim();
  const ext = VIDEO_TYPES[declared];
  if (!ext) return jsonError(415, "Поддерживаются MP4, WebM и MOV");
  if (!req.body) return jsonError(400, "Пустой файл");

  // Peek at the first bytes to verify the real file type.
  const reader = req.body.getReader();
  const first = await reader.read();
  if (first.done || !first.value) return jsonError(400, "Пустой файл");
  const sniffed = sniffMime(first.value);
  if (!sniffed || !sniffed.startsWith("video/")) {
    await reader.cancel();
    return jsonError(415, "Файл не является видео");
  }
  const rest = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(first.value);
    },
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });

  const key = newKey("videos", ext);
  let size: number;
  try {
    ({ size } = await storage().write(key, rest, MAX_VIDEO_BYTES));
  } catch (e) {
    return jsonError(400, e instanceof Error ? e.message : "Ошибка загрузки");
  }

  await db.lesson.update({ where: { id: lessonId }, data: { videoKey: key, videoMime: declared, videoSize: BigInt(size) } });
  if (lesson.videoKey) await storage().remove(lesson.videoKey);

  await logActivity({
    type: "LESSON_VIDEO_UPLOADED",
    actorId: auth.user.id,
    email: auth.user.email,
    lessonId,
    courseId: lesson.courseId,
    message: `Загружено видео (${(size / 1024 / 1024).toFixed(1)} МБ)`,
    request: getRequestMetaFrom(req),
  });
  return jsonOk({ ok: true, size });
}
