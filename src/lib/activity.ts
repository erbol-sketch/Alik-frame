import "server-only";
import type { ActivityType, LogLevel, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getRequestMeta, type RequestMeta } from "@/lib/security/request";

export type LogInput = {
  type: ActivityType;
  level?: LogLevel;
  actorId?: string | null;
  targetUserId?: string | null;
  email?: string | null;
  courseId?: string | null;
  lessonId?: string | null;
  message?: string;
  meta?: Prisma.InputJsonValue;
  request?: RequestMeta;
};

/** Writes an entry to the activity / security log. Never throws: a logging failure must not break the user's action. */
export async function logActivity(input: LogInput): Promise<void> {
  try {
    const req = input.request ?? (await getRequestMeta().catch(() => ({ ip: null, userAgent: null })));
    await db.activityLog.create({
      data: {
        type: input.type,
        level: input.level ?? "INFO",
        actorId: input.actorId ?? null,
        targetUserId: input.targetUserId ?? null,
        email: input.email ?? null,
        courseId: input.courseId ?? null,
        lessonId: input.lessonId ?? null,
        message: input.message?.slice(0, 500),
        meta: input.meta,
        ip: req.ip,
        userAgent: req.userAgent,
      },
    });
  } catch (error) {
    console.error("[activity-log] failed to write entry", input.type, error);
  }
}
