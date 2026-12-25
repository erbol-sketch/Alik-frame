import { z } from "zod";
import { getAuth } from "@/lib/auth/session";
import { logActivity } from "@/lib/activity";
import { jsonError, jsonOk } from "@/lib/http";
import { getRequestMetaFrom, isSameOrigin } from "@/lib/security/request";
import { hitRateLimit } from "@/lib/security/rate-limit";

const REASONS = {
  watermark_tampered: "Водяной знак удалён или скрыт через инструменты разработчика",
  screen_capture: "Обнаружен запуск захвата экрана",
  devtools_open: "Открыты инструменты разработчика во время просмотра",
} as const;

const schema = z.object({
  reason: z.enum(Object.keys(REASONS) as [keyof typeof REASONS, ...(keyof typeof REASONS)[]]),
  lessonId: z.string().max(40).optional(),
});

/** Client-side player reports suspicious behaviour here. Informational only — not a security boundary. */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError(403, "Forbidden");
  const auth = await getAuth();
  if (!auth) return jsonError(401, "Unauthorized");

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Bad request");

  const rl = await hitRateLimit(`sec-report:${auth.user.id}`, { limit: 10, windowMs: 10 * 60 * 1000 });
  if (rl.allowed) {
    await logActivity({
      type: "SUSPICIOUS_ACTIVITY",
      level: "WARNING",
      actorId: auth.user.id,
      email: auth.user.email,
      lessonId: parsed.data.lessonId,
      message: REASONS[parsed.data.reason],
      request: getRequestMetaFrom(req),
    });
  }
  return jsonOk({ ok: true });
}
