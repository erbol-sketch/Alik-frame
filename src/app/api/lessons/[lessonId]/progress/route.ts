import { z } from "zod";
import { db } from "@/lib/db";
import { getAuth } from "@/lib/auth/session";
import { jsonError, jsonOk } from "@/lib/http";
import { isSameOrigin } from "@/lib/security/request";
import { getLessonAccess } from "@/services/access";

const schema = z.object({
  positionSec: z.number().int().min(0).max(24 * 3600),
  completed: z.boolean().optional(),
});

export async function POST(req: Request, ctx: { params: Promise<{ lessonId: string }> }) {
  if (!isSameOrigin(req)) return jsonError(403, "Forbidden");
  const auth = await getAuth();
  if (!auth) return jsonError(401, "Unauthorized");
  const { lessonId } = await ctx.params;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "Bad request");

  const access = await getLessonAccess(auth.user, lessonId);
  if (access?.status !== "available") return jsonError(403, "Access denied");

  const { positionSec, completed } = parsed.data;
  await db.lessonProgress.upsert({
    where: { userId_lessonId: { userId: auth.user.id, lessonId } },
    create: { userId: auth.user.id, lessonId, positionSec, completed: completed ?? false },
    // "completed" never flips back to false once reached
    update: { positionSec, lastViewedAt: new Date(), ...(completed ? { completed: true } : {}) },
  });
  return jsonOk({ ok: true });
}
